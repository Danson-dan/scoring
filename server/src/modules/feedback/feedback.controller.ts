/**
 * @Author: Danson zheng
 * @Date: 2026-12-10
 * @Description: 意见反馈接口，提供提交反馈与查看我的反馈（含管理员回复）
 */
import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { CreateFeedbackDto, FeedbackListQueryDto } from './dto/feedback.dto';
import { FeedbackService } from './feedback.service';

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  /** 提交意见反馈 */
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateFeedbackDto) {
    return this.feedbackService.create(user.id, dto);
  }

  /** 我的反馈列表（含管理员回复） */
  @Get('my')
  getMyFeedbacks(@CurrentUser() user: AuthUser, @Query() query: FeedbackListQueryDto) {
    return this.feedbackService.getMyFeedbacks(user.id, query.page ?? 1, query.pageSize ?? 20);
  }
}
