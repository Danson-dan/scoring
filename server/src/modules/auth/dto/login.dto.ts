/**
 * @Author: Danson zheng
 * @Date: 2026-12-10
 * @Description: 小程序登录入参校验，包含登录凭证与客户端设备信息
 */
import { Type } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

/** 客户端设备信息 */
export class LoginDeviceDto {
  /** 手机品牌 */
  @IsOptional()
  @IsString({ message: '手机品牌格式不正确' })
  @MaxLength(32, { message: '手机品牌长度不能超过 32 个字符' })
  brand?: string;

  /** 手机型号 */
  @IsOptional()
  @IsString({ message: '手机型号格式不正确' })
  @MaxLength(64, { message: '手机型号长度不能超过 64 个字符' })
  model?: string;

  /** 客户端平台：ios/android/devtools */
  @IsOptional()
  @IsString({ message: '客户端平台格式不正确' })
  @MaxLength(16, { message: '客户端平台长度不能超过 16 个字符' })
  platform?: string;

  /** 操作系统版本 */
  @IsOptional()
  @IsString({ message: '操作系统版本格式不正确' })
  @MaxLength(32, { message: '操作系统版本长度不能超过 32 个字符' })
  osVersion?: string;

  /** 微信版本 */
  @IsOptional()
  @IsString({ message: '微信版本格式不正确' })
  @MaxLength(32, { message: '微信版本长度不能超过 32 个字符' })
  wxVersion?: string;

  /** 基础库版本 */
  @IsOptional()
  @IsString({ message: '基础库版本格式不正确' })
  @MaxLength(32, { message: '基础库版本长度不能超过 32 个字符' })
  sdkVersion?: string;

  /** 客户端生成的设备标识（非硬件唯一标识） */
  @IsOptional()
  @IsString({ message: '设备标识格式不正确' })
  @MaxLength(64, { message: '设备标识长度不能超过 64 个字符' })
  deviceId?: string;

  /** 屏幕尺寸，如 390x844 */
  @IsOptional()
  @IsString({ message: '屏幕尺寸格式不正确' })
  @MaxLength(32, { message: '屏幕尺寸长度不能超过 32 个字符' })
  screen?: string;

  /** 网络类型 */
  @IsOptional()
  @IsString({ message: '网络类型格式不正确' })
  @MaxLength(16, { message: '网络类型长度不能超过 16 个字符' })
  networkType?: string;

  /** 系统语言 */
  @IsOptional()
  @IsString({ message: '系统语言格式不正确' })
  @MaxLength(16, { message: '系统语言长度不能超过 16 个字符' })
  language?: string;
}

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

  /** 客户端设备信息 */
  @IsOptional()
  @ValidateNested()
  @Type(() => LoginDeviceDto)
  device?: LoginDeviceDto;
}
