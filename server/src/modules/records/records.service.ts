/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 对局记录服务，提供个人记录列表、记录详情、个人隐藏与房主全局删除
 */
import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RECORD_RESULT } from '../../common/constants/status.constants';
import { GameRecordDetail } from '../../entities/game-record-detail.entity';
import { GameRecord } from '../../entities/game-record.entity';
import { ScoreLog } from '../../entities/score-log.entity';
import { User } from '../../entities/user.entity';

@Injectable()
export class RecordsService {
  private readonly logger = new Logger('对局记录');

  constructor(
    @InjectRepository(GameRecord) private readonly recordRepository: Repository<GameRecord>,
    @InjectRepository(GameRecordDetail) private readonly detailRepository: Repository<GameRecordDetail>,
    @InjectRepository(ScoreLog) private readonly logRepository: Repository<ScoreLog>,
  ) {}

  /** 我的对局记录列表：仅返回未个人隐藏且记录未被全局删除的数据 */
  async getMyRecords(userId: number, page = 1, pageSize = 20) {
    const baseQuery = this.detailRepository
      .createQueryBuilder('d')
      .innerJoin(GameRecord, 'r', 'r.id = d.record_id')
      .where('d.user_id = :userId', { userId })
      .andWhere('d.hidden_at IS NULL')
      .andWhere('r.deleted_at IS NULL');

    const total = await baseQuery.getCount();

    const rows = await baseQuery
      .select('r.id', 'recordId')
      .addSelect('r.room_id', 'roomId')
      .addSelect('r.room_code', 'roomCode')
      .addSelect('r.room_name', 'roomName')
      .addSelect('r.member_count', 'memberCount')
      .addSelect('r.started_at', 'startedAt')
      .addSelect('r.ended_at', 'endedAt')
      .addSelect('d.score', 'score')
      .addSelect('d.result', 'result')
      .orderBy('r.ended_at', 'DESC')
      .addOrderBy('d.id', 'DESC')
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .getRawMany<{
        recordId: number;
        roomId: number;
        roomCode: string;
        roomName: string;
        memberCount: number;
        startedAt: Date;
        endedAt: Date;
        score: number;
        result: number;
      }>();

    return {
      page,
      pageSize,
      total,
      list: rows.map((row) => ({
        recordId: Number(row.recordId),
        roomId: Number(row.roomId),
        roomCode: row.roomCode,
        roomName: row.roomName,
        memberCount: Number(row.memberCount),
        startedAt: row.startedAt,
        endedAt: row.endedAt,
        score: Number(row.score),
        result: Number(row.result),
        resultText: this.getResultText(Number(row.result)),
      })),
    };
  }

  /** 对局记录详情：仅参与者可查看，返回全部明细与计分流水 */
  async getRecordDetail(recordId: number, userId: number) {
    const record = await this.recordRepository.findOne({ where: { id: recordId } });
    if (!record || record.deletedAt) {
      throw new NotFoundException('对局记录不存在');
    }

    const myDetail = await this.detailRepository.findOne({ where: { recordId, userId } });
    if (!myDetail) {
      throw new ForbiddenException('你无权查看该对局记录');
    }

    const [details, logs] = await Promise.all([
      this.detailRepository.find({ where: { recordId }, order: { score: 'DESC', id: 'ASC' } }),
      this.logRepository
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
        .where('l.round_id = :roundId', { roundId: record.roundId })
        .orderBy('l.id', 'ASC')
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
        }>(),
    ]);

    return {
      record: {
        id: record.id,
        roomId: record.roomId,
        roomCode: record.roomCode,
        roomName: record.roomName,
        memberCount: record.memberCount,
        startedAt: record.startedAt,
        endedAt: record.endedAt,
        isOwner: record.ownerId === userId,
      },
      myDetail: {
        score: myDetail.score,
        result: myDetail.result,
        resultText: this.getResultText(myDetail.result),
      },
      details: details.map((item) => ({
        userId: item.userId,
        nickname: item.nickname,
        avatar: item.avatar,
        score: item.score,
        result: item.result,
        resultText: this.getResultText(item.result),
      })),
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

  /** 删除（个人隐藏）对局记录，不影响其他参与者 */
  async hideRecord(recordId: number, userId: number) {
    const record = await this.recordRepository.findOne({ where: { id: recordId } });
    if (!record || record.deletedAt) {
      throw new NotFoundException('对局记录不存在');
    }

    const detail = await this.detailRepository.findOne({ where: { recordId, userId } });
    if (!detail || detail.hiddenAt) {
      throw new NotFoundException('对局记录不存在');
    }

    detail.hiddenAt = new Date();
    await this.detailRepository.save(detail);

    this.logger.log(`[删除对局记录] recordId=${recordId} userId=${userId} 个人隐藏成功`);
    return { recordId, hidden: true };
  }

  /** 全局删除对局记录：仅房主可操作，软删除后所有参与者均不可见 */
  async deleteRecordGlobally(recordId: number, userId: number) {
    const record = await this.recordRepository.findOne({ where: { id: recordId } });
    if (!record || record.deletedAt) {
      throw new NotFoundException('对局记录不存在');
    }
    if (record.ownerId !== userId) {
      throw new ForbiddenException('只有房主可以删除该对局记录');
    }

    record.deletedAt = new Date();
    record.deletedBy = userId;
    await this.recordRepository.save(record);

    this.logger.log(`[删除对局记录] recordId=${recordId} userId=${userId} 全局删除成功`);
    return { recordId, deleted: true };
  }

  /** 结果文案转换 */
  private getResultText(result: number): string {
    if (result === RECORD_RESULT.WIN) {
      return '胜';
    }
    if (result === RECORD_RESULT.LOSE) {
      return '负';
    }
    return '平';
  }
}
