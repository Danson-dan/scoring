/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 对局记录查询参数校验
 */
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/** 对局记录分页参数 */
export class RecordListQueryDto {
  /** 页码，从 1 开始 */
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
