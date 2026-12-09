/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 用户服务，提供个人资料、首页统计、当前房间查询
 */
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GameRecordDetail } from '../../entities/game-record-detail.entity';
import { GameRecord } from '../../entities/game-record.entity';
import { RoomMember } from '../../entities/room-member.entity';
import { Room } from '../../entities/room.entity';
import { User } from '../../entities/user.entity';
import { MEMBER_STATUS, ROOM_STATUS } from '../../common/constants/status.constants';
import { pickDefaultAvatar } from '../../common/constants/default-avatars';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger('用户模块');

  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(Room) private readonly roomRepository: Repository<Room>,
    @InjectRepository(RoomMember) private readonly memberRepository: Repository<RoomMember>,
    @InjectRepository(GameRecord) private readonly recordRepository: Repository<GameRecord>,
    @InjectRepository(GameRecordDetail) private readonly detailRepository: Repository<GameRecordDetail>,
  ) {}

  /** 获取个人资料 */
  async getProfile(userId: number) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    // 历史用户头像为空时补发随机内置头像
    if (!user.avatar) {
      user.avatar = pickDefaultAvatar();
      await this.userRepository.save(user);
      this.logger.log(`[资料查询] userId=${userId} 补发默认头像 ${user.avatar}`);
    }
    return {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
      createdAt: user.createdAt,
    };
  }

  /** 更新昵称与头像 */
  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    if (dto.nickname !== undefined) {
      user.nickname = dto.nickname.trim();
    }
    if (dto.avatar !== undefined) {
      user.avatar = dto.avatar;
    }
    await this.userRepository.save(user);
    this.logger.log(`[资料更新] userId=${userId} 更新个人资料成功`);
    return this.getProfile(userId);
  }

  /**
   * 首页统计：总场数、胜场、平局、负场、胜率、累计分
   * 统计口径：仅统计未隐藏明细且对局记录未被删除的已归档局
   */
  async getStats(userId: number) {
    const raw = await this.detailRepository
      .createQueryBuilder('d')
      .innerJoin(GameRecord, 'r', 'r.id = d.record_id')
      .where('d.user_id = :userId', { userId })
      .andWhere('d.hidden_at IS NULL')
      .andWhere('r.deleted_at IS NULL')
      .select('COUNT(d.id)', 'totalGames')
      .addSelect('COALESCE(SUM(CASE WHEN d.result = 1 THEN 1 ELSE 0 END), 0)', 'wins')
      .addSelect('COALESCE(SUM(CASE WHEN d.result = 0 THEN 1 ELSE 0 END), 0)', 'draws')
      .addSelect('COALESCE(SUM(CASE WHEN d.result = -1 THEN 1 ELSE 0 END), 0)', 'losses')
      .addSelect('COALESCE(SUM(d.score), 0)', 'totalScore')
      .getRawOne<{
        totalGames: string;
        wins: string;
        draws: string;
        losses: string;
        totalScore: string;
      }>();

    const totalGames = Number(raw?.totalGames ?? 0);
    const wins = Number(raw?.wins ?? 0);
    const draws = Number(raw?.draws ?? 0);
    const losses = Number(raw?.losses ?? 0);
    const totalScore = Number(raw?.totalScore ?? 0);
    const winRate = totalGames > 0 ? Number(((wins / totalGames) * 100).toFixed(1)) : 0;

    return { totalGames, wins, draws, losses, totalScore, winRate };
  }

  /** 查询用户当前所在房间（用于首页继续进入房间） */
  async getActiveRoom(userId: number) {
    const member = await this.memberRepository.findOne({
      where: { userId, status: MEMBER_STATUS.IN },
      order: { id: 'DESC' },
    });
    if (!member) {
      return null;
    }

    const room = await this.roomRepository.findOne({ where: { id: member.roomId } });
    if (!room || room.status === ROOM_STATUS.CLOSED) {
      return null;
    }

    return {
      roomId: room.id,
      roomCode: room.roomCode,
      name: room.name,
      status: room.status,
      isOwner: room.ownerId === userId,
    };
  }
}
