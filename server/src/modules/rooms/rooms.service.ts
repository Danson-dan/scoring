/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 房间服务，负责创建/加入房间、开局、加减分、撤销、结束本局、离房结算、二维码
 *               说明：所有计分均为独立加减分（非零和），不涉及任何真实资产操作
 */
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs';
import * as path from 'path';
import * as QRCode from 'qrcode';
import { DataSource, In, Repository } from 'typeorm';
import { MEMBER_STATUS, RECORD_RESULT, ROOM_STATUS, ROUND_STATUS } from '../../common/constants/status.constants';
import { GameRecordDetail } from '../../entities/game-record-detail.entity';
import { GameRecord } from '../../entities/game-record.entity';
import { RoomMember } from '../../entities/room-member.entity';
import { Room } from '../../entities/room.entity';
import { RoundMember } from '../../entities/round-member.entity';
import { Round } from '../../entities/round.entity';
import { ScoreLog } from '../../entities/score-log.entity';
import { User } from '../../entities/user.entity';
import { WechatService } from '../wechat/wechat.service';
import { CreateRoomDto, JoinRoomDto, ScoreDto } from './dto/rooms.dto';

@Injectable()
export class RoomsService {
  private readonly logger = new Logger('房间模块');
  /** 微信小程序码失败后的重试冷静期截止时间（毫秒），避免短时间内反复请求微信接口 */
  private wxQrRetryAfter = 0;

  constructor(
    @InjectRepository(Room) private readonly roomRepository: Repository<Room>,
    @InjectRepository(RoomMember) private readonly memberRepository: Repository<RoomMember>,
    @InjectRepository(Round) private readonly roundRepository: Repository<Round>,
    @InjectRepository(RoundMember) private readonly roundMemberRepository: Repository<RoundMember>,
    @InjectRepository(ScoreLog) private readonly logRepository: Repository<ScoreLog>,
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private readonly wechatService: WechatService,
  ) {}

  /** 创建房间：生成唯一房间码，房主自动入房 */
  async createRoom(userId: number, dto: CreateRoomDto) {
    // 同一用户同时只能处于一个未结束的房间，避免首页「继续进入」产生歧义
    const activeMember = await this.findOtherActiveRoom(userId);
    if (activeMember) {
      throw new BadRequestException('你已在其他房间中，请先结算离开或结束该房间');
    }

    const roomCode = await this.generateRoomCode();
    const room = await this.dataSource.transaction(async (manager) => {
      const created = await manager.save(
        manager.create(Room, {
          roomCode,
          ownerId: userId,
          name: dto.name?.trim() || '计分房间',
          status: ROOM_STATUS.WAITING,
          currentRoundNo: 0,
        }),
      );
      await manager.save(
        manager.create(RoomMember, {
          roomId: created.id,
          userId,
          roomTotal: 0,
          status: MEMBER_STATUS.IN,
          joinedAt: new Date(),
        }),
      );
      return created;
    });

    this.logger.log(`[创建房间] userId=${userId} roomId=${room.id} roomCode=${roomCode} 创建成功`);
    return {
      roomId: room.id,
      roomCode: room.roomCode,
      name: room.name,
      status: room.status,
      isOwner: true,
    };
  }

  /** 通过房间码加入房间，已在房则幂等返回 */
  async joinRoom(userId: number, dto: JoinRoomDto) {
    const room = await this.roomRepository.findOne({ where: { roomCode: dto.roomCode } });
    if (!room) {
      throw new NotFoundException('房间不存在，请确认房间码是否正确');
    }
    if (room.status === ROOM_STATUS.CLOSED) {
      throw new BadRequestException('该房间已结束，无法加入');
    }

    // 已在本房间时保持幂等；若在其它未结束房间中则不允许重复加入
    const otherRoom = await this.findOtherActiveRoom(userId, room.id);
    if (otherRoom) {
      throw new BadRequestException('你已在其他房间中，请先结算离开或结束该房间');
    }

    const result = await this.dataSource.transaction(async (manager) => {
      const existing = await manager.findOne(RoomMember, {
        where: { roomId: room.id, userId },
      });
      if (existing) {
        if (existing.status === MEMBER_STATUS.LEFT) {
          throw new BadRequestException('你已结算离开该房间，无法再次加入');
        }
        return { joined: false, roomTotal: existing.roomTotal };
      }

      const member = await manager.save(
        manager.create(RoomMember, {
          roomId: room.id,
          userId,
          roomTotal: 0,
          status: MEMBER_STATUS.IN,
          joinedAt: new Date(),
        }),
      );

      // 房间对局进行中加入时，同步补建本局成员，分数从 0 开始
      if (room.status === ROOM_STATUS.PLAYING) {
        const currentRound = await manager.findOne(Round, {
          where: { roomId: room.id, status: ROUND_STATUS.PLAYING },
        });
        if (currentRound) {
          await manager
            .createQueryBuilder()
            .insert()
            .into(RoundMember)
            .values({ roundId: currentRound.id, roomId: room.id, userId, roundScore: 0 })
            .orIgnore()
            .execute();
        }
      }

      return { joined: true, roomTotal: member.roomTotal };
    });

    this.logger.log(`[加入房间] userId=${userId} roomId=${room.id} joined=${result.joined} 操作完成`);
    return {
      roomId: room.id,
      roomCode: room.roomCode,
      name: room.name,
      status: room.status,
      isOwner: room.ownerId === userId,
      joined: result.joined,
      roomTotal: result.roomTotal,
    };
  }

  /** 按房间码查询房间预览信息（加入前展示） */
  async previewRoom(roomCode: string, userId: number) {
    const room = await this.roomRepository.findOne({ where: { roomCode } });
    if (!room) {
      throw new NotFoundException('房间不存在，请确认房间码是否正确');
    }

    const [owner, memberCount, member] = await Promise.all([
      this.dataSource.getRepository(User).findOne({ where: { id: room.ownerId } }),
      this.memberRepository.count({ where: { roomId: room.id, status: MEMBER_STATUS.IN } }),
      this.memberRepository.findOne({ where: { roomId: room.id, userId } }),
    ]);

    return {
      roomId: room.id,
      roomCode: room.roomCode,
      name: room.name,
      status: room.status,
      ownerNickname: owner?.nickname ?? '',
      memberCount,
      joined: member?.status === MEMBER_STATUS.IN,
      left: member?.status === MEMBER_STATUS.LEFT,
    };
  }

  /** 房间详情：成员列表（本局分 + 房间累计分）与当前局信息 */
  async getRoomDetail(roomId: number, userId: number) {
    const room = await this.roomRepository.findOne({ where: { id: roomId } });
    if (!room) {
      throw new NotFoundException('房间不存在');
    }

    const me = await this.memberRepository.findOne({ where: { roomId, userId } });
    if (!me || me.status !== MEMBER_STATUS.IN) {
      throw new ForbiddenException('你不在该房间中');
    }

    const memberRows = await this.memberRepository
      .createQueryBuilder('m')
      .innerJoin(User, 'u', 'u.id = m.user_id')
      .select('m.user_id', 'userId')
      .addSelect('u.nickname', 'nickname')
      .addSelect('u.avatar', 'avatar')
      .addSelect('m.room_total', 'roomTotal')
      .where('m.room_id = :roomId', { roomId })
      .andWhere('m.status = :status', { status: MEMBER_STATUS.IN })
      .orderBy('m.id', 'ASC')
      .getRawMany<{ userId: number; nickname: string; avatar: string; roomTotal: number }>();

    const currentRound =
      room.status === ROOM_STATUS.PLAYING
        ? await this.roundRepository.findOne({ where: { roomId, status: ROUND_STATUS.PLAYING } })
        : null;

    const roundScoreMap = new Map<number, number>();
    if (currentRound) {
      const roundMembers = await this.roundMemberRepository.find({ where: { roundId: currentRound.id } });
      roundMembers.forEach((item) => roundScoreMap.set(item.userId, item.roundScore));
    }

    return {
      room: {
        id: room.id,
        roomCode: room.roomCode,
        name: room.name,
        status: room.status,
        ownerId: room.ownerId,
        currentRoundNo: room.currentRoundNo,
      },
      me: {
        userId,
        isOwner: room.ownerId === userId,
        roomTotal: me.roomTotal,
        roundScore: currentRound ? roundScoreMap.get(userId) ?? 0 : 0,
      },
      currentRound: currentRound
        ? { roundId: currentRound.id, roundNo: currentRound.roundNo, startedAt: currentRound.startedAt }
        : null,
      members: memberRows.map((row) => ({
        userId: Number(row.userId),
        nickname: row.nickname,
        avatar: row.avatar,
        roomTotal: Number(row.roomTotal),
        roundScore: currentRound ? roundScoreMap.get(Number(row.userId)) ?? 0 : 0,
        isOwner: Number(row.userId) === room.ownerId,
      })),
    };
  }

  /** 查询计分流水：默认当前/最新一局，倒序最多 100 条 */
  async getRoomLogs(roomId: number, userId: number, roundId?: number) {
    await this.assertMember(roomId, userId);

    let round: Round | null = null;
    if (roundId && !Number.isNaN(roundId)) {
      round = await this.roundRepository.findOne({ where: { id: roundId, roomId } });
      if (!round) {
        throw new NotFoundException('对局不存在');
      }
    } else {
      round = await this.roundRepository.findOne({ where: { roomId }, order: { id: 'DESC' } });
    }

    if (!round) {
      return { roundId: null, roundNo: null, logs: [] };
    }

    const logs = await this.logRepository
      .createQueryBuilder('l')
      .leftJoin(User, 'op', 'op.id = l.operator_id')
      .leftJoin(User, 'tg', 'tg.id = l.target_id')
      .select('l.id', 'id')
      .addSelect('l.operator_id', 'operatorId')
      .addSelect('op.nickname', 'operatorNickname')
      .addSelect('l.target_id', 'targetId')
      .addSelect('tg.nickname', 'targetNickname')
      .addSelect('l.delta', 'delta')
      .addSelect('l.remark', 'remark')
      .addSelect('l.revoked_at', 'revokedAt')
      .addSelect('l.created_at', 'createdAt')
      .where('l.round_id = :roundId', { roundId: round.id })
      .orderBy('l.id', 'DESC')
      .limit(100)
      .getRawMany<{
        id: number;
        operatorId: number;
        operatorNickname: string;
        targetId: number;
        targetNickname: string;
        delta: number;
        remark: string;
        revokedAt: Date | null;
        createdAt: Date;
      }>();

    return {
      roundId: round.id,
      roundNo: round.roundNo,
      logs: logs.map((row) => ({
        id: Number(row.id),
        operatorId: Number(row.operatorId),
        operatorNickname: row.operatorNickname ?? '',
        targetId: Number(row.targetId),
        targetNickname: row.targetNickname ?? '',
        delta: Number(row.delta),
        remark: row.remark ?? '',
        revoked: Boolean(row.revokedAt),
        createdAt: row.createdAt,
      })),
    };
  }

  /** 判断文件是否已存在 */
  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.promises.access(filePath, fs.constants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  /** 获取房间二维码：优先微信小程序码，失败时自动降级为本地普通二维码 */
  async getRoomQrCode(roomId: number, userId: number) {
    const room = await this.roomRepository.findOne({ where: { id: roomId } });
    if (!room) {
      throw new NotFoundException('房间不存在');
    }
    await this.assertMember(roomId, userId);

    const storageDir = this.configService.get<string>('storageDir') ?? 'storage';
    const storageRoot = path.isAbsolute(storageDir) ? storageDir : path.join(process.cwd(), storageDir);
    const qrDir = path.join(storageRoot, 'qrcode');
    await fs.promises.mkdir(qrDir, { recursive: true });

    // 优先命中微信小程序码缓存，支持微信扫一扫直接进入房间
    const wxFilePath = path.join(qrDir, `${room.roomCode}-wx.png`);
    if (await this.fileExists(wxFilePath)) {
      this.logger.log(`[房间二维码] roomCode=${room.roomCode} 命中微信小程序码缓存`);
      return { roomCode: room.roomCode, url: `/static/qrcode/${room.roomCode}-wx.png`, mode: 'wx' };
    }

    // 尝试微信小程序码；失败后进入冷静期，期间直接使用普通二维码，避免频繁调用微信接口
    if (Date.now() >= this.wxQrRetryAfter) {
      try {
        const page = this.configService.get<string>('wechat.qrPage') ?? 'pages/join/join';
        const buffer = await this.wechatService.getUnlimitedQrCode(room.roomCode, page);
        await fs.promises.writeFile(wxFilePath, buffer);
        this.logger.log(`[房间二维码] roomCode=${room.roomCode} 微信小程序码生成并缓存成功`);
        return { roomCode: room.roomCode, url: `/static/qrcode/${room.roomCode}-wx.png`, mode: 'wx' };
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        this.wxQrRetryAfter = Date.now() + 10 * 60 * 1000;
        this.logger.warn(`[房间二维码] 微信小程序码不可用，降级为本地普通二维码：${reason}`);
      }
    }

    // 降级方案：本地生成普通二维码，内容为房间码，由小程序内「扫码加入」识别
    const plainFilePath = path.join(qrDir, `${room.roomCode}-plain.png`);
    if (await this.fileExists(plainFilePath)) {
      this.logger.log(`[房间二维码] roomCode=${room.roomCode} 命中本地普通二维码缓存`);
    } else {
      try {
        const buffer = await QRCode.toBuffer(room.roomCode, {
          type: 'png',
          width: 430,
          margin: 2,
          errorCorrectionLevel: 'M',
        });
        await fs.promises.writeFile(plainFilePath, buffer);
        this.logger.log(`[房间二维码] roomCode=${room.roomCode} 本地普通二维码生成并缓存成功`);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        this.logger.error(`[房间二维码] roomCode=${room.roomCode} 本地普通二维码生成失败：${reason}`);
        throw new InternalServerErrorException('二维码生成失败，请稍后重试');
      }
    }

    return { roomCode: room.roomCode, url: `/static/qrcode/${room.roomCode}-plain.png`, mode: 'plain' };
  }

  /** 开始新一局：房主操作，在房成员全部参与，分数从 0 开始 */
  async startRound(roomId: number, userId: number) {
    const result = await this.dataSource.transaction(async (manager) => {
      const room = await manager.findOne(Room, { where: { id: roomId }, lock: { mode: 'pessimistic_write' } });
      if (!room) {
        throw new NotFoundException('房间不存在');
      }
      if (room.ownerId !== userId) {
        throw new ForbiddenException('只有房主可以开始对局');
      }
      if (room.status === ROOM_STATUS.CLOSED) {
        throw new BadRequestException('房间已结束');
      }

      const playingRound = await manager.findOne(Round, {
        where: { roomId, status: ROUND_STATUS.PLAYING },
      });
      if (playingRound) {
        throw new BadRequestException('当前已有进行中的对局');
      }

      const members = await manager.find(RoomMember, {
        where: { roomId, status: MEMBER_STATUS.IN },
        order: { id: 'ASC' },
      });
      if (members.length < 2) {
        throw new BadRequestException('至少需要 2 名在房成员才能开始对局');
      }

      const round = await manager.save(
        manager.create(Round, {
          roomId,
          roundNo: room.currentRoundNo + 1,
          status: ROUND_STATUS.PLAYING,
          startedAt: new Date(),
        }),
      );

      room.currentRoundNo = round.roundNo;
      room.status = ROOM_STATUS.PLAYING;
      await manager.save(room);

      await manager.save(
        members.map((member) =>
          manager.create(RoundMember, {
            roundId: round.id,
            roomId,
            userId: member.userId,
            roundScore: 0,
          }),
        ),
      );

      return {
        roundId: round.id,
        roundNo: round.roundNo,
        startedAt: round.startedAt,
        memberCount: members.length,
      };
    });

    this.logger.log(`[开始对局] roomId=${roomId} roundId=${result.roundId} 第 ${result.roundNo} 局开始`);
    return result;
  }

  /** 加减分：房内任意成员均可操作，独立加减，非零和 */
  async addScore(roomId: number, operatorId: number, dto: ScoreDto) {
    const result = await this.dataSource.transaction(async (manager) => {
      const room = await manager.findOne(Room, { where: { id: roomId }, lock: { mode: 'pessimistic_write' } });
      if (!room) {
        throw new NotFoundException('房间不存在');
      }
      if (room.status === ROOM_STATUS.CLOSED) {
        throw new BadRequestException('房间已结束');
      }

      const operator = await manager.findOne(RoomMember, { where: { roomId, userId: operatorId } });
      if (!operator || operator.status !== MEMBER_STATUS.IN) {
        throw new ForbiddenException('你不在该房间中');
      }

      const target = await manager.findOne(RoomMember, { where: { roomId, userId: dto.targetId } });
      if (!target || target.status !== MEMBER_STATUS.IN) {
        throw new BadRequestException('目标用户不在该房间中');
      }

      const round = await manager.findOne(Round, {
        where: { roomId, status: ROUND_STATUS.PLAYING },
      });
      if (!round) {
        throw new BadRequestException('当前没有进行中的对局，请先开始对局');
      }

      let roundMember = await manager.findOne(RoundMember, {
        where: { roundId: round.id, userId: dto.targetId },
      });
      if (!roundMember) {
        roundMember = manager.create(RoundMember, {
          roundId: round.id,
          roomId,
          userId: dto.targetId,
          roundScore: 0,
        });
      }
      roundMember.roundScore += dto.delta;
      await manager.save(roundMember);

      target.roomTotal += dto.delta;
      await manager.save(target);

      const log = await manager.save(
        manager.create(ScoreLog, {
          roomId,
          roundId: round.id,
          operatorId,
          targetId: dto.targetId,
          delta: dto.delta,
          remark: dto.remark?.trim() ?? '',
        }),
      );

      return {
        logId: log.id,
        targetId: dto.targetId,
        roundScore: roundMember.roundScore,
        roomTotal: target.roomTotal,
      };
    });

    this.logger.log(
      `[计分] roomId=${roomId} operatorId=${operatorId} targetId=${dto.targetId} delta=${dto.delta} 计分成功`,
    );
    return result;
  }

  /** 撤销计分：仅房主可撤销当前局内的流水，同时回滚本局分与房间累计分 */
  async revokeScore(roomId: number, operatorId: number, logId: number) {
    const result = await this.dataSource.transaction(async (manager) => {
      const room = await manager.findOne(Room, { where: { id: roomId }, lock: { mode: 'pessimistic_write' } });
      if (!room) {
        throw new NotFoundException('房间不存在');
      }
      if (room.ownerId !== operatorId) {
        throw new ForbiddenException('只有房主可以撤销计分');
      }

      const currentRound = await manager.findOne(Round, {
        where: { roomId, status: ROUND_STATUS.PLAYING },
      });
      if (!currentRound) {
        throw new BadRequestException('当前没有进行中的对局');
      }

      const log = await manager.findOne(ScoreLog, { where: { id: logId, roomId } });
      if (!log) {
        throw new NotFoundException('计分记录不存在');
      }
      if (log.roundId !== currentRound.id) {
        throw new BadRequestException('仅可撤销当前局内的计分');
      }
      if (log.revokedAt) {
        throw new BadRequestException('该计分记录已撤销');
      }

      log.revokedAt = new Date();
      log.revokedBy = operatorId;
      await manager.save(log);

      const roundMember = await manager.findOne(RoundMember, {
        where: { roundId: log.roundId, userId: log.targetId },
      });
      if (roundMember) {
        roundMember.roundScore -= log.delta;
        await manager.save(roundMember);
      }

      const member = await manager.findOne(RoomMember, {
        where: { roomId, userId: log.targetId },
      });
      if (member) {
        member.roomTotal -= log.delta;
        await manager.save(member);
      }

      return {
        logId: log.id,
        targetId: log.targetId,
        roundScore: roundMember?.roundScore ?? 0,
        roomTotal: member?.roomTotal ?? 0,
      };
    });

    this.logger.log(`[撤销计分] roomId=${roomId} logId=${logId} operatorId=${operatorId} 撤销成功`);
    return result;
  }

  /** 结束本局：归档一条对局记录与每人明细，房间回到待开局状态 */
  async endRound(roomId: number, operatorId: number) {
    const result = await this.dataSource.transaction(async (manager) => {
      const room = await manager.findOne(Room, { where: { id: roomId }, lock: { mode: 'pessimistic_write' } });
      if (!room) {
        throw new NotFoundException('房间不存在');
      }
      if (room.ownerId !== operatorId) {
        throw new ForbiddenException('只有房主可以结束本局');
      }

      const round = await manager.findOne(Round, {
        where: { roomId, status: ROUND_STATUS.PLAYING },
      });
      if (!round) {
        throw new BadRequestException('当前没有进行中的对局');
      }

      const roundMembers = await manager.find(RoundMember, { where: { roundId: round.id } });
      if (roundMembers.length === 0) {
        throw new BadRequestException('本局没有参与成员');
      }

      const users = await manager.find(User, {
        where: { id: In(roundMembers.map((item) => item.userId)) },
      });
      const userMap = new Map(users.map((user) => [user.id, user]));

      const endedAt = new Date();
      const record = await manager.save(
        manager.create(GameRecord, {
          roomId,
          roundId: round.id,
          ownerId: room.ownerId,
          roomCode: room.roomCode,
          roomName: room.name,
          memberCount: roundMembers.length,
          startedAt: round.startedAt,
          endedAt,
        }),
      );

      const scores = roundMembers.map((item) => item.roundScore);
      const maxScore = Math.max(...scores);
      const minScore = Math.min(...scores);
      const allEqual = maxScore === minScore;

      // 结果判定：全平则都为平；否则最高分为胜、最低分为负，中间名次记为平
      const details = roundMembers.map((item) => {
        const user = userMap.get(item.userId);
        let resultValue: number = RECORD_RESULT.DRAW;
        if (!allEqual) {
          if (item.roundScore === maxScore) {
            resultValue = RECORD_RESULT.WIN;
          } else if (item.roundScore === minScore) {
            resultValue = RECORD_RESULT.LOSE;
          }
        }
        return manager.create(GameRecordDetail, {
          recordId: record.id,
          userId: item.userId,
          nickname: user?.nickname ?? '',
          avatar: user?.avatar ?? '',
          score: item.roundScore,
          result: resultValue,
        });
      });
      await manager.save(details);

      round.status = ROUND_STATUS.ARCHIVED;
      round.endedAt = endedAt;
      await manager.save(round);

      room.status = ROOM_STATUS.WAITING;
      await manager.save(room);

      return {
        recordId: record.id,
        roundId: round.id,
        roundNo: round.roundNo,
        memberCount: roundMembers.length,
      };
    });

    this.logger.log(
      `[结束本局] roomId=${roomId} roundId=${result.roundId} recordId=${result.recordId} 已归档`,
    );
    return result;
  }

  /** 离开房间：需先结算，记录结算分快照；房主不可离开 */
  async leaveRoom(roomId: number, userId: number) {
    const result = await this.dataSource.transaction(async (manager) => {
      const room = await manager.findOne(Room, { where: { id: roomId }, lock: { mode: 'pessimistic_write' } });
      if (!room) {
        throw new NotFoundException('房间不存在');
      }
      if (room.ownerId === userId) {
        throw new BadRequestException('房主不能离开房间，可直接结束房间');
      }

      const member = await manager.findOne(RoomMember, { where: { roomId, userId } });
      if (!member || member.status !== MEMBER_STATUS.IN) {
        throw new ForbiddenException('你不在该房间中');
      }

      const playingRound = await manager.findOne(Round, {
        where: { roomId, status: ROUND_STATUS.PLAYING },
      });
      if (playingRound) {
        throw new BadRequestException('对局进行中，请先结束本局再结算离开');
      }

      member.status = MEMBER_STATUS.LEFT;
      member.settledAt = new Date();
      member.settleScore = member.roomTotal;
      await manager.save(member);

      return { settleScore: member.roomTotal };
    });

    this.logger.log(`[离开房间] roomId=${roomId} userId=${userId} 结算分=${result.settleScore} 已离开`);
    return result;
  }

  /** 结束房间：房主操作，所有在房成员统一结算离开 */
  async closeRoom(roomId: number, userId: number) {
    const result = await this.dataSource.transaction(async (manager) => {
      const room = await manager.findOne(Room, { where: { id: roomId }, lock: { mode: 'pessimistic_write' } });
      if (!room) {
        throw new NotFoundException('房间不存在');
      }
      if (room.ownerId !== userId) {
        throw new ForbiddenException('只有房主可以结束房间');
      }
      if (room.status === ROOM_STATUS.CLOSED) {
        throw new BadRequestException('房间已结束');
      }

      const playingRound = await manager.findOne(Round, {
        where: { roomId, status: ROUND_STATUS.PLAYING },
      });
      if (playingRound) {
        throw new BadRequestException('请先结束当前对局再结束房间');
      }

      const settledAt = new Date();
      const updateResult = await manager
        .createQueryBuilder()
        .update(RoomMember)
        .set({
          status: MEMBER_STATUS.LEFT,
          settledAt,
          settleScore: () => 'room_total',
        })
        .where('room_id = :roomId', { roomId })
        .andWhere('status = :status', { status: MEMBER_STATUS.IN })
        .execute();

      room.status = ROOM_STATUS.CLOSED;
      room.closedAt = settledAt;
      await manager.save(room);

      return { settleCount: updateResult.affected ?? 0 };
    });

    this.logger.log(`[结束房间] roomId=${roomId} userId=${userId} 结算人数=${result.settleCount} 房间已结束`);
    return result;
  }

  /** 查询用户是否处于其它未结束房间（可排除指定房间） */
  private async findOtherActiveRoom(userId: number, excludeRoomId?: number): Promise<RoomMember | null> {
    const qb = this.memberRepository
      .createQueryBuilder('m')
      .innerJoin(Room, 'r', 'r.id = m.room_id')
      .where('m.user_id = :userId', { userId })
      .andWhere('m.status = :status', { status: MEMBER_STATUS.IN })
      .andWhere('r.status != :closed', { closed: ROOM_STATUS.CLOSED });

    if (excludeRoomId) {
      qb.andWhere('m.room_id != :excludeRoomId', { excludeRoomId });
    }
    return qb.getOne();
  }

  /** 生成唯一 6 位数字房间码，最多重试 10 次 */
  private async generateRoomCode(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const exists = await this.roomRepository.count({ where: { roomCode: code } });
      if (exists === 0) {
        return code;
      }
      this.logger.warn(`[创建房间] 房间码 ${code} 已存在，重试第 ${attempt + 1} 次`);
    }
    throw new InternalServerErrorException('房间码生成失败，请稍后重试');
  }

  /** 校验用户是否为在房成员 */
  private async assertMember(roomId: number, userId: number): Promise<RoomMember> {
    const room = await this.roomRepository.findOne({ where: { id: roomId } });
    if (!room) {
      throw new NotFoundException('房间不存在');
    }
    const member = await this.memberRepository.findOne({ where: { roomId, userId } });
    if (!member || member.status !== MEMBER_STATUS.IN) {
      throw new ForbiddenException('你不在该房间中');
    }
    return member;
  }
}
