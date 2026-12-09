/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 当前登录用户装饰器，从请求上下文读取 JWT 载荷
 */
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUser } from '../interfaces/auth-user.interface';

/** 获取当前登录用户信息 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => context.switchToHttp().getRequest().user,
);
