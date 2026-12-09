/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 小程序登录入参校验
 */
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  /** 微信登录凭证 code */
  @IsString({ message: '登录凭证格式不正确' })
  @IsNotEmpty({ message: '登录凭证不能为空' })
  code: string;

  /** 昵称（首次登录可携带） */
  @IsOptional()
  @IsString({ message: '昵称格式不正确' })
  @MaxLength(64, { message: '昵称长度不能超过 64 个字符' })
  nickname?: string;

  /** 头像地址（首次登录可携带） */
  @IsOptional()
  @IsString({ message: '头像地址格式不正确' })
  @MaxLength(512, { message: '头像地址长度不能超过 512 个字符' })
  avatar?: string;
}
