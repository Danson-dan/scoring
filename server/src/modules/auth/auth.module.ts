/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 小程序登录模块
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../entities/user.entity';
import { WechatModule } from '../wechat/wechat.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { IpRegionService } from './ip-region.service';

@Module({
  imports: [TypeOrmModule.forFeature([User]), WechatModule],
  controllers: [AuthController],
  providers: [AuthService, IpRegionService],
})
export class AuthModule {}
