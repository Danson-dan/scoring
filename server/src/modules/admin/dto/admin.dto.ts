/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 后台管理请求参数校验
 */
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

/** 管理员登录参数 */
export class AdminLoginDto {
  /** 登录账号 */
  @IsString({ message: '账号必须为字符串' })
  @MinLength(2, { message: '账号至少 2 个字符' })
  @MaxLength(32, { message: '账号不能超过 32 个字符' })
  username: string;

  /** 登录密码 */
  @IsString({ message: '密码必须为字符串' })
  @MinLength(6, { message: '密码至少 6 个字符' })
  @MaxLength(64, { message: '密码不能超过 64 个字符' })
  password: string;
}

/** 后台列表分页查询参数 */
export class AdminListQueryDto {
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
  @Max(100, { message: '每页条数不能超过 100' })
  pageSize?: number;

  /** 关键词（昵称/房间码/房间名称等） */
  @IsOptional()
  @IsString({ message: '关键词必须为字符串' })
  @MaxLength(64, { message: '关键词不能超过 64 个字符' })
  keyword?: string;

  /** 状态筛选 */
  @IsOptional()
  @IsString({ message: '状态必须为字符串' })
  status?: string;
}

/** 启用/禁用用户参数 */
export class UpdateUserStatusDto {
  /** 状态：1 正常，0 禁用 */
  @Type(() => Number)
  @IsInt({ message: '状态必须为整数' })
  @IsIn([0, 1], { message: '状态只能是 0 或 1' })
  status: number;
}

/** 更新应用配置参数 */
export class UpdateConfigDto {  /** 配置值 */
  @IsString({ message: '配置值必须为字符串' })
  @MaxLength(5000, { message: '配置值不能超过 5000 个字符' })
  value: string;

  /** 配置说明 */
  @IsOptional()
  @IsString({ message: '配置说明必须为字符串' })
  @MaxLength(128, { message: '配置说明不能超过 128 个字符' })
  remark?: string;
}

/** 回复意见反馈参数 */
export class ReplyFeedbackDto {
  /** 回复内容 */
  @IsString({ message: '回复内容必须为字符串' })
  @MinLength(1, { message: '回复内容不能为空' })
  @MaxLength(500, { message: '回复内容不能超过 500 个字符' })
  reply: string;
}
