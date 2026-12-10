/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 后台管理服务，提供管理员登录、数据概览、用户/房间/记录治理、配置与操作日志
 */
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DataSource, IsNull, Repository } from 'typeorm';
import { MEMBER_STATUS, FEEDBACK_STATUS, ROOM_STATUS, ROUND_STATUS } from '../../common/constants/status.constants';
import { CONFIG_KEYS } from '../../common/constants/config-keys';
import { AdminLog } from '../../entities/admin-log.entity';
import { AdminUser } from '../../entities/admin-user.entity';
import { AppConfig } from '../../entities/app-config.entity';
import { Feedback } from '../../entities/feedback.entity';
import { GameRecord } from '../../entities/game-record.entity';
import { RoomMember } from '../../entities/room-member.entity';
import { Room } from '../../entities/room.entity';
import { Round } from '../../entities/round.entity';
import { User } from '../../entities/user.entity';
import { AdminListQueryDto, AdminLoginDto, ReplyFeedbackDto, UpdateConfigDto } from './dto/admin.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger('后台管理');

  constructor(
    @InjectRepository(AdminUser) private readonly adminRepository: Repository<AdminUser>,
    @InjectRepository(AdminLog) private readonly logRepository: Repository<AdminLog>,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(Room) private readonly roomRepository: Repository<Room>,
    @InjectRepository(AppConfig) private readonly configRepository: Repository<AppConfig>,
    @InjectRepository(GameRecord) private readonly recordRepository: Repository<GameRecord>,
    @InjectRepository(Feedback) private readonly feedbackRepository: Repository<Feedback>,
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
  ) {}

  /** 管理员登录，签发后台身份 Token */
  async login(dto: AdminLoginDto, ip: string) {
    const admin = await this.adminRepository.findOne({ where: { username: dto.username.trim() } });
    if (!admin) {
      this.logger.warn(`[管理员登录] 账号不存在 username=${dto.username} ip=${ip}`);
      throw new UnauthorizedException('账号或密码错误');
    }
    if (admin.status !== 1) {
      throw new ForbiddenException('账号已被禁用，请联系超级管理员');
    }

    const matched = await bcrypt.compare(dto.password, admin.passwordHash);
    if (!matched) {
      this.logger.warn(`[管理员登录] 密码错误 username=${dto.username} ip=${ip}`);
      throw new UnauthorizedException('账号或密码错误');
    }

    const token = this.jwtService.sign({ sub: admin.id, type: 'admin' });

    await this.writeLog(admin.id, '登录', `管理员 ${admin.username} 登录后台`, ip);
    this.logger.log(`[管理员登录] adminId=${admin.id} username=${admin.username} ip=${ip} 登录成功`);
    return {
      token,
      admin: { id: admin.id, username: admin.username, nickname: admin.nickname },
    };
  }

  /** 数据概览 */
  async getOverview() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [userCount, roomCount, playingRoomCount, recordCount, todayUsers, todayRecords] = await Promise.all([
      this.userRepository.count(),
      this.roomRepository.count(),
      this.roomRepository.count({ where: { status: ROOM_STATUS.PLAYING } }),
      this.recordRepository.count({ where: { deletedAt: IsNull() } }),
      this.userRepository
        .createQueryBuilder('u')
        .where('u.created_at >= :start', { start: startOfToday })
        .getCount(),
      this.recordRepository
        .createQueryBuilder('r')
        .where('r.created_at >= :start', { start: startOfToday })
        .andWhere('r.deleted_at IS NULL')
        .getCount(),
    ]);

    return { userCount, roomCount, playingRoomCount, recordCount, todayUsers, todayRecords };
  }

  /** 用户列表 */
  async getUsers(query: AdminListQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const qb = this.userRepository.createQueryBuilder('u');
    if (query.keyword) {
      qb.andWhere('u.nickname LIKE :keyword', { keyword: `%${query.keyword}%` });
    }
    if (query.status === '0' || query.status === '1') {
      qb.andWhere('u.status = :status', { status: Number(query.status) });
    }

    const [rows, total] = await qb
      .orderBy('u.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return {
      page,
      pageSize,
      total,
      list: rows.map((item) => ({
        id: item.id,
        nickname: item.nickname,
        avatar: item.avatar,
        status: item.status,
        deviceBrand: item.deviceBrand,
        deviceModel: item.deviceModel,
        devicePlatform: item.devicePlatform,
        osVersion: item.osVersion,
        wxVersion: item.wxVersion,
        sdkVersion: item.sdkVersion,
        deviceId: item.deviceId,
        screenInfo: item.screenInfo,
        networkType: item.networkType,
        language: item.language,
        lastLoginIp: item.lastLoginIp,
        lastIpRegion: item.lastIpRegion,
        lastLoginAt: item.lastLoginAt,
        loginCount: item.loginCount,
        createdAt: item.createdAt,
      })),
    };
  }

  /** 启用/禁用用户 */
  async updateUserStatus(userId: number, status: number, adminId: number, ip: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    user.status = status;
    await this.userRepository.save(user);

    await this.writeLog(adminId, '更新用户状态', `用户 ${userId} 状态改为 ${status}`, ip);
    this.logger.log(`[后台用户管理] adminId=${adminId} userId=${userId} 状态更新为 ${status}`);
    return { userId, status };
  }

  /** 房间列表 */
  async getRooms(query: AdminListQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const qb = this.roomRepository.createQueryBuilder('r');
    if (query.status) {
      qb.andWhere('r.status = :status', { status: query.status });
    }
    if (query.keyword) {
      qb.andWhere('(r.room_code LIKE :keyword OR r.name LIKE :keyword)', { keyword: `%${query.keyword}%` });
    }

    const total = await qb.getCount();
    const rows = await qb
      .leftJoin(User, 'u', 'u.id = r.owner_id')
      .select('r.id', 'id')
      .addSelect('r.room_code', 'roomCode')
      .addSelect('r.name', 'name')
      .addSelect('r.status', 'status')
      .addSelect('r.current_round_no', 'currentRoundNo')
      .addSelect('r.created_at', 'createdAt')
      .addSelect('r.closed_at', 'closedAt')
      .addSelect('u.nickname', 'ownerNickname')
      .addSelect(
        '(SELECT COUNT(*) FROM room_members m WHERE m.room_id = r.id AND m.status = :inStatus)',
        'memberCount',
      )
      .setParameter('inStatus', MEMBER_STATUS.IN)
      .orderBy('r.id', 'DESC')
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .getRawMany<{
        id: number;
        roomCode: string;
        name: string;
        status: string;
        currentRoundNo: number;
        createdAt: Date;
        closedAt: Date | null;
        ownerNickname: string;
        memberCount: string;
      }>();

    return {
      page,
      pageSize,
      total,
      list: rows.map((row) => ({
        id: Number(row.id),
        roomCode: row.roomCode,
        name: row.name,
        status: row.status,
        currentRoundNo: Number(row.currentRoundNo),
        ownerNickname: row.ownerNickname ?? '',
        memberCount: Number(row.memberCount),
        createdAt: row.createdAt,
        closedAt: row.closedAt,
      })),
    };
  }

  /** 强制关闭房间：有进行中的对局时不允许操作 */
  async closeRoom(roomId: number, adminId: number, ip: string) {
    const result = await this.dataSource.transaction(async (manager) => {
      const room = await manager.findOne(Room, { where: { id: roomId }, lock: { mode: 'pessimistic_write' } });
      if (!room) {
        throw new NotFoundException('房间不存在');
      }
      if (room.status === ROOM_STATUS.CLOSED) {
        throw new BadRequestException('房间已结束');
      }

      const playingRound = await manager.findOne(Round, {
        where: { roomId, status: ROUND_STATUS.PLAYING },
      });
      if (playingRound) {
        throw new BadRequestException('该房间存在进行中的对局，请先在后台归档对局后再关闭');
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

    await this.writeLog(adminId, '关闭房间', `房间 ${roomId} 被强制关闭，结算 ${result.settleCount} 人`, ip);
    this.logger.log(`[后台房间管理] adminId=${adminId} roomId=${roomId} 强制关闭成功`);
    return { roomId, closed: true, settleCount: result.settleCount };
  }

  /** 对局记录列表（包含已删除记录，便于审计） */
  async getRecords(query: AdminListQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const qb = this.recordRepository.createQueryBuilder('r');
    if (query.keyword) {
      qb.andWhere('(r.room_code LIKE :keyword OR r.room_name LIKE :keyword)', { keyword: `%${query.keyword}%` });
    }

    const total = await qb.getCount();
    const rows = await qb
      .leftJoin(User, 'u', 'u.id = r.owner_id')
      .select('r.id', 'id')
      .addSelect('r.room_id', 'roomId')
      .addSelect('r.room_code', 'roomCode')
      .addSelect('r.room_name', 'roomName')
      .addSelect('r.member_count', 'memberCount')
      .addSelect('r.started_at', 'startedAt')
      .addSelect('r.ended_at', 'endedAt')
      .addSelect('r.deleted_at', 'deletedAt')
      .addSelect('u.nickname', 'ownerNickname')
      .orderBy('r.id', 'DESC')
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .getRawMany<{
        id: number;
        roomId: number;
        roomCode: string;
        roomName: string;
        memberCount: number;
        startedAt: Date;
        endedAt: Date;
        deletedAt: Date | null;
        ownerNickname: string;
      }>();

    return {
      page,
      pageSize,
      total,
      list: rows.map((row) => ({
        id: Number(row.id),
        roomId: Number(row.roomId),
        roomCode: row.roomCode,
        roomName: row.roomName,
        memberCount: Number(row.memberCount),
        ownerNickname: row.ownerNickname ?? '',
        startedAt: row.startedAt,
        endedAt: row.endedAt,
        deleted: Boolean(row.deletedAt),
        deletedAt: row.deletedAt,
      })),
    };
  }

  /** 后台删除对局记录（软删除） */
  async deleteRecord(recordId: number, adminId: number, ip: string) {
    const record = await this.recordRepository.findOne({ where: { id: recordId } });
    if (!record || record.deletedAt) {
      throw new NotFoundException('对局记录不存在');
    }

    record.deletedAt = new Date();
    record.deletedBy = adminId;
    await this.recordRepository.save(record);

    await this.writeLog(adminId, '删除对局记录', `对局记录 ${recordId} 被后台删除`, ip);
    this.logger.log(`[后台记录管理] adminId=${adminId} recordId=${recordId} 删除成功`);
    return { recordId, deleted: true };
  }

  /** 应用配置列表（AppSecret 只返回是否已配置，不回显明文） */
  async getConfigs() {
    const configs = await this.configRepository.find({ order: { id: 'ASC' } });
    const configMap = new Map(configs.map((item) => [item.configKey, item]));

    const list: Array<{
      id: number;
      configKey: string;
      configValue: string;
      remark: string;
      updatedAt: Date | null;
    }> = configs.map((item) => ({
      id: item.id,
      configKey: item.configKey,
      configValue: item.configValue,
      remark: item.remark,
      updatedAt: item.updatedAt,
    }));

    // 兼容历史数据：后台始终展示微信配置项
    if (!configMap.has(CONFIG_KEYS.WX_APPID)) {
      list.push({
        id: 0,
        configKey: CONFIG_KEYS.WX_APPID,
        configValue: process.env.WX_APPID ?? '',
        remark: '小程序 AppID，用于微信登录与房间二维码',
        updatedAt: null,
      });
    }
    if (!configMap.has(CONFIG_KEYS.WX_APP_SECRET)) {
      list.push({
        id: 0,
        configKey: CONFIG_KEYS.WX_APP_SECRET,
        configValue: '',
        remark: '小程序 AppSecret，保存后不会回显',
        updatedAt: null,
      });
    }

    return list.map((item) => {
      if (item.configKey === CONFIG_KEYS.WX_APPID) {
        // 数据库未配置时展示环境变量中的当前值，便于迁移
        return { ...item, configValue: item.configValue || process.env.WX_APPID || '' };
      }
      if (item.configKey === CONFIG_KEYS.WX_APP_SECRET) {
        return {
          ...item,
          configValue: '',
          secretConfigured: Boolean(item.configValue || process.env.WX_SECRET),
        };
      }
      return item;
    });
  }

  /** 按配置键更新或创建配置 */
  async updateConfig(configKey: string, dto: UpdateConfigDto, adminId: number, ip: string) {
    const isWechatKey = configKey === CONFIG_KEYS.WX_APPID || configKey === CONFIG_KEYS.WX_APP_SECRET;
    const value = isWechatKey ? dto.value.trim() : dto.value;

    if (configKey === CONFIG_KEYS.WX_APPID && !value) {
      throw new BadRequestException('AppID 不能为空');
    }
    if (configKey === CONFIG_KEYS.WX_APP_SECRET && !value) {
      throw new BadRequestException('AppSecret 不能为空');
    }

    let config = await this.configRepository.findOne({ where: { configKey } });
    if (config) {
      config.configValue = value;
      if (dto.remark !== undefined) {
        config.remark = dto.remark;
      }
    } else {
      config = this.configRepository.create({
        configKey,
        configValue: value,
        remark: dto.remark ?? '',
      });
    }
    await this.configRepository.save(config);

    await this.writeLog(adminId, '更新配置', `配置键 ${configKey} 更新成功`, ip);
    this.logger.log(`[后台配置管理] adminId=${adminId} configKey=${configKey} 更新成功`);
    return {
      configKey,
      configValue: configKey === CONFIG_KEYS.WX_APP_SECRET ? '' : config.configValue,
      ...(configKey === CONFIG_KEYS.WX_APP_SECRET
        ? { secretConfigured: Boolean(config.configValue) }
        : {}),
    };
  }

  /** 意见反馈列表（包含提交用户昵称与头像快照） */
  async getFeedbacks(query: AdminListQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const qb = this.feedbackRepository.createQueryBuilder('f');
    qb.leftJoin(User, 'u', 'u.id = f.user_id');
    if (query.status === FEEDBACK_STATUS.PENDING || query.status === FEEDBACK_STATUS.REPLIED) {
      qb.andWhere('f.status = :status', { status: query.status });
    }
    if (query.keyword) {
      qb.andWhere('(f.content LIKE :keyword OR u.nickname LIKE :keyword)', { keyword: `%${query.keyword}%` });
    }

    const total = await qb.getCount();
    const rows = await qb
      .select('f.id', 'id')
      .addSelect('f.user_id', 'userId')
      .addSelect('f.content', 'content')
      .addSelect('f.status', 'status')
      .addSelect('f.reply', 'reply')
      .addSelect('f.replied_at', 'repliedAt')
      .addSelect('f.created_at', 'createdAt')
      .addSelect('u.nickname', 'nickname')
      .addSelect('u.avatar', 'avatar')
      .orderBy('f.id', 'DESC')
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .getRawMany<{
        id: number;
        userId: number;
        content: string;
        status: string;
        reply: string;
        repliedAt: Date | null;
        createdAt: Date;
        nickname: string | null;
        avatar: string | null;
      }>();

    return {
      page,
      pageSize,
      total,
      list: rows.map((row) => ({
        id: Number(row.id),
        userId: Number(row.userId),
        nickname: row.nickname ?? '微信用户',
        avatar: row.avatar ?? '',
        content: row.content,
        status: row.status,
        reply: row.reply ?? '',
        repliedAt: row.repliedAt,
        createdAt: row.createdAt,
      })),
    };
  }

  /** 回复意见反馈：保存回复内容并将状态置为已回复 */
  async replyFeedback(feedbackId: number, dto: ReplyFeedbackDto, adminId: number, ip: string) {
    const feedback = await this.feedbackRepository.findOne({ where: { id: feedbackId } });
    if (!feedback) {
      throw new NotFoundException('反馈不存在');
    }

    const reply = dto.reply.trim();
    if (!reply) {
      throw new BadRequestException('回复内容不能为空');
    }

    feedback.reply = reply;
    feedback.status = FEEDBACK_STATUS.REPLIED;
    feedback.repliedBy = adminId;
    feedback.repliedAt = new Date();
    await this.feedbackRepository.save(feedback);

    await this.writeLog(adminId, '回复意见反馈', `反馈 ${feedbackId} 已回复`, ip);
    this.logger.log(`[后台意见反馈] adminId=${adminId} feedbackId=${feedbackId} 回复成功`);
    return {
      id: feedback.id,
      status: feedback.status,
      reply: feedback.reply,
      repliedAt: feedback.repliedAt,
    };
  }

  /** 操作日志列表 */
  async getLogs(query: AdminListQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const qb = this.logRepository.createQueryBuilder('l');
    if (query.keyword) {
      qb.andWhere('(l.action LIKE :keyword OR l.detail LIKE :keyword)', { keyword: `%${query.keyword}%` });
    }

    const [rows, total] = await qb
      .orderBy('l.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return {
      page,
      pageSize,
      total,
      list: rows.map((item) => ({
        id: item.id,
        adminId: item.adminId,
        action: item.action,
        detail: item.detail,
        ip: item.ip,
        createdAt: item.createdAt,
      })),
    };
  }

  /** 写入后台操作日志，失败不阻断主流程 */
  private async writeLog(adminId: number, action: string, detail: string, ip: string): Promise<void> {
    try {
      await this.logRepository.save(
        this.logRepository.create({
          adminId,
          action,
          detail: detail.slice(0, 512),
          ip: ip ?? '',
        }),
      );
    } catch (error) {
      this.logger.error(`[后台操作日志] 写入失败 action=${action}`, error instanceof Error ? error.stack : String(error));
    }
  }
}
