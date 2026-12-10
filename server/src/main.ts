/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 服务启动入口，配置全局前缀、跨域、参数校验、静态资源目录与监听端口
 */
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from './app.module';

/** 启动应用 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  // 统一接口前缀
  app.setGlobalPrefix('api');

  // 位于 Caddy 反向代理之后，信任一层代理以获取真实客户端 IP
  app.set('trust proxy', 1);

  // 允许后台管理前端跨域访问
  app.enableCors({ origin: true, credentials: true });

  // 全局参数校验：过滤未声明字段并自动转换类型
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // 内置默认头像目录（随代码发布，优先于运行时存储目录注册）
  const publicAvatarDir = path.join(process.cwd(), 'public', 'avatars');
  app.useStaticAssets(publicAvatarDir, { prefix: '/static/avatars/' });

  // 静态资源目录：存放房间二维码等运行时文件
  const storageDir = configService.get<string>('storageDir') ?? 'storage';
  const storageRoot = path.isAbsolute(storageDir) ? storageDir : path.join(process.cwd(), storageDir);
  await fs.promises.mkdir(storageRoot, { recursive: true });
  app.useStaticAssets(storageRoot, { prefix: '/static/' });

  const port = configService.get<number>('port') ?? 7320;
  await app.listen(port, '0.0.0.0');

  Logger.log(`计分助手服务已启动：http://0.0.0.0:${port}/api`, '启动');
  Logger.log(`静态资源目录：${storageRoot}`, '启动');
}

bootstrap();
