/**
 * @Author: Danson zheng
 * @Date: 2026-12-10
 * @Description: 意见反馈服务，负责用户提交反馈与查看自己的反馈及管理员回复
 */
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FEEDBACK_STATUS } from '../../common/constants/status.constants';
import { Feedback } from '../../entities/feedback.entity';
import { CreateFeedbackDto } from './dto/feedback.dto';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger('意见反馈');

  constructor(
    @InjectRepository(Feedback) private readonly feedbackRepository: Repository<Feedback>,
  ) {}

  /** 提交意见反馈：同一用户 30 秒内只允许提交一条，避免重复刷屏 */
  async create(userId: number, dto: CreateFeedbackDto) {
    const content = dto.content.trim();
    if (!content) {
      throw new BadRequestException('意见内容不能为空');
    }

    const recentCount = await this.feedbackRepository
      .createQueryBuilder('f')
      .where('f.user_id = :userId', { userId })
      .andWhere('f.created_at >= :since', { since: new Date(Date.now() - 30 * 1000) })
      .getCount();
    if (recentCount > 0) {
      throw new BadRequestException('提交过于频繁，请稍后再试');
    }

    const feedback = await this.feedbackRepository.save(
      this.feedbackRepository.create({
        userId,
        content,
        status: FEEDBACK_STATUS.PENDING,
      }),
    );

    this.logger.log(`[提交反馈] userId=${userId} feedbackId=${feedback.id} 提交成功`);
    return {
      id: feedback.id,
      content: feedback.content,
      status: feedback.status,
      createdAt: feedback.createdAt,
    };
  }

  /** 我的反馈列表，包含管理员回复内容 */
  async getMyFeedbacks(userId: number, page: number, pageSize: number) {
    const [rows, total] = await this.feedbackRepository.findAndCount({
      where: { userId },
      order: { id: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      page,
      pageSize,
      total,
      list: rows.map((item) => ({
        id: item.id,
        content: item.content,
        status: item.status,
        reply: item.reply,
        repliedAt: item.repliedAt,
        createdAt: item.createdAt,
      })),
    };
  }
}
