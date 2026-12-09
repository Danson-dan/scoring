/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: JWT 登录守卫，全局校验请求头中的 Bearer Token，公开接口自动放行
 */
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AuthUser } from '../interfaces/auth-user.interface';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    // 公开接口直接放行
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authorization = request.headers['authorization'] as string | undefined;
    if (!authorization || !authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException('请先登录');
    }

    try {
      const payload = this.jwtService.verify<{ sub: number; type: AuthUser['type'] }>(authorization.slice(7));
      request.user = { id: Number(payload.sub), type: payload.type } satisfies AuthUser;
      return true;
    } catch {
      throw new UnauthorizedException('登录状态已失效，请重新登录');
    }
  }
}
