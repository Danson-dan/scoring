/**
 * @Author: Danson zheng
 * @Date: 2026-12-10
 * @Description: 意见反馈请求参数校验
 */
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

/** 提交意见反馈参数 */
export class CreateFeedbackDto {
  /** 意见内容 */
  @IsString({ message: '意见内容必须为字符串' })
  @MinLength(5, { message: '意见内容至少 5 个字符' })
  @MaxLength(500, { message: '意见内容不能超过 500 个字符' })
  content: string;
}

/** 我的反馈列表查询参数 */
export class FeedbackListQueryDto {
  /** 页码 */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '页码必须为整数' })
  @Min(1, { message: '页码不能小于 1' })
  page?: number;

  /** 每页条数 */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '每页条数必须为整数' })
  @Min(1, { message: '每页条数不能小于 1' })
  @Max(50, { message: '每页条数不能超过 50' })
  pageSize?: number;
}
