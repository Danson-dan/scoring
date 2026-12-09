/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 统一响应包装拦截器，所有成功响应统一返回 code、message、data、timestamp
 */
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    return next.handle().pipe(
      map((data) => ({
        code: 0,
        message: 'ok',
        data: data ?? null,
        timestamp: Date.now(),
      })),
    );
  }
}
