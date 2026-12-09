/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 应用配置公开模块
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppConfig } from '../../entities/app-config.entity';
import { AppConfigController } from './app-config.controller';

@Module({
  imports: [TypeOrmModule.forFeature([AppConfig])],
  controllers: [AppConfigController],
})
export class AppConfigModule {}
