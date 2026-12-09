/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 健康检查接口，供部署探活与联调自检使用
 */
import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

@Controller('health')
export class HealthController {
  /** 服务健康检查 */
  @Public()
  @Get()
  check() {
    return {
      status: 'ok',
      uptime: Math.round(process.uptime()),
      time: new Date().toISOString(),
    };
  }
}
