/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 微信接口模块，向上层提供登录与小程序码能力
 */
import { Module } from '@nestjs/common';
import { WechatService } from './wechat.service';

@Module({
  providers: [WechatService],
  exports: [WechatService],
})
export class WechatModule {}
