/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 更新个人资料入参校验
 */
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  /** 昵称 */
  @IsOptional()
  @IsString({ message: '昵称格式不正确' })
  @MaxLength(64, { message: '昵称长度不能超过 64 个字符' })
  nickname?: string;

  /** 头像地址 */
  @IsOptional()
  @IsString({ message: '头像地址格式不正确' })
  @MaxLength(512, { message: '头像地址长度不能超过 512 个字符' })
  avatar?: string;
}
