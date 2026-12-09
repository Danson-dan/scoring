/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 全局异常过滤器，统一错误响应格式并打印中文异常日志，便于排查问题
 */
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('全局异常');

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    let message = '服务器内部错误';

    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (exceptionResponse && typeof exceptionResponse === 'object') {
        const rawMessage = (exceptionResponse as { message?: string | string[] }).message;
        message = Array.isArray(rawMessage) ? rawMessage.join('；') : rawMessage ?? message;
      }
    } else {
      // 非预期异常记录完整堆栈，便于定位
      this.logger.error(
        `[未捕获异常] ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      message = '服务器内部错误，请稍后重试';
    }

    this.logger.warn(`[请求异常] ${request.method} ${request.url} -> ${status} ${message}`);

    response.status(status).json({
      code: status,
      message,
      path: request.url,
      timestamp: Date.now(),
    });
  }
}
