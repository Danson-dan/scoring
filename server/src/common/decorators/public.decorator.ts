/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 公开接口装饰器，标记无需登录即可访问的接口
 */
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** 标记接口为公开接口（跳过登录校验） */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
