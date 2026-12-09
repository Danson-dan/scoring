/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 房间模块请求参数校验，包含创建房间、加入房间、加减分、撤销计分
 */
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  NotEquals,
} from 'class-validator';

/** 创建房间参数 */
export class CreateRoomDto {
  /** 房间名称，可选，默认「计分房间」 */
  @IsOptional()
  @IsString({ message: '房间名称必须为字符串' })
  @MaxLength(64, { message: '房间名称不能超过 64 个字符' })
  name?: string;
}

/** 加入房间参数 */
export class JoinRoomDto {
  /** 6 位数字房间码 */
  @IsString({ message: '房间码必须为字符串' })
  @Length(6, 6, { message: '房间码必须为 6 位' })
  @Matches(/^\d{6}$/, { message: '房间码必须是 6 位数字' })
  roomCode: string;
}

/** 加减分参数 */
export class ScoreDto {
  /** 目标用户 ID */
  @Type(() => Number)
  @IsInt({ message: '目标用户 ID 必须为整数' })
  targetId: number;

  /** 分值变化：正数加分，负数减分 */
  @Type(() => Number)
  @IsInt({ message: '分值必须为整数' })
  @Min(-99999, { message: '单次减分不能超过 99999' })
  @Max(99999, { message: '单次加分不能超过 99999' })
  @NotEquals(0, { message: '分值变化不能为 0' })
  delta: number;

  /** 备注，可选 */
  @IsOptional()
  @IsString({ message: '备注必须为字符串' })
  @MaxLength(128, { message: '备注不能超过 128 个字符' })
  remark?: string;
}

/** 撤销计分参数 */
export class RevokeScoreDto {
  /** 计分流水 ID */
  @Type(() => Number)
  @IsInt({ message: '流水 ID 必须为整数' })
  logId: number;
}
