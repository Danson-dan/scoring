/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 应用根模块，装配配置、数据库、JWT、全局守卫/拦截器/异常过滤器与全部业务模块
 */
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import configuration from './config/configuration';
import { HealthController } from './health.controller';
import { AdminModule } from './modules/admin/admin.module';
import { AppConfigModule } from './modules/app-config/app-config.module';
import { AuthModule } from './modules/auth/auth.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { RecordsModule } from './modules/records/records.module';
import { RoomsModule } from './modules/rooms/rooms.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    // 全局配置
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),

    // MySQL 连接（实体按模块自动加载，表结构由 sql/schema.sql 维护）
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('db.host'),
        port: configService.get<number>('db.port'),
        username: configService.get<string>('db.username'),
        password: configService.get<string>('db.password'),
        database: configService.get<string>('db.database'),
        autoLoadEntities: true,
        synchronize: false,
        timezone: '+08:00',
        charset: 'utf8mb4',
        // MySQL 8 默认 caching_sha2_password，容器内网连接允许获取服务端公钥
        extra: { allowPublicKeyRetrieval: true },
        logging: false,
      }),
    }),

    // 全局 JWT
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret'),
        signOptions: {
          // jsonwebtoken 的类型对字符串过期时间要求较严，这里做一次显式转换
          expiresIn: (configService.get<string>('jwt.expiresIn') ?? '7d') as never,
        },
      }),
    }),

    AuthModule,
    UsersModule,
    AppConfigModule,
    RoomsModule,
    RecordsModule,
    FeedbackModule,
    AdminModule,
  ],
  controllers: [HealthController],
  providers: [
    // 全局登录校验
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    // 全局统一响应
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    // 全局异常处理
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
