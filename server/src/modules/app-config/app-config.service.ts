/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 应用配置读取服务，供微信等模块从数据库读取后台维护的配置
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppConfig } from '../../entities/app-config.entity';

@Injectable()
export class AppConfigService {
  constructor(@InjectRepository(AppConfig) private readonly configRepository: Repository<AppConfig>) {}

  /** 按配置键读取值，未配置时返回空字符串 */
  async getValue(configKey: string): Promise<string> {
    const config = await this.configRepository.findOne({ where: { configKey } });
    return config?.configValue?.trim() ?? '';
  }
}
