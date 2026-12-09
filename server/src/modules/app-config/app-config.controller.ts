/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 应用配置公开接口，向小程序提供应用名称、使用说明、免责声明文案
 */
import { Controller, Get } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Public } from '../../common/decorators/public.decorator';
import { AppConfig } from '../../entities/app-config.entity';

@Controller('config')
export class AppConfigController {
  constructor(@InjectRepository(AppConfig) private readonly configRepository: Repository<AppConfig>) {}

  /** 获取小程序展示所需的公开配置 */
  @Public()
  @Get()
  async getPublicConfig() {
    const configs = await this.configRepository.find();
    const configMap = new Map(configs.map((item) => [item.configKey, item.configValue]));

    return {
      appName: configMap.get('app_name') ?? '计分助手',
      usageText: configMap.get('usage_text') ?? '',
      disclaimerText: configMap.get('disclaimer_text') ?? '',
    };
  }
}
