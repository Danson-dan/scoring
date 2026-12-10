/**
 * @Author: Danson zheng
 * @Date: 2026-12-10
 * @Description: IP 归属地查询服务，基于离线 ip2region 数据库，支持 IPv4 与 IPv6
 */
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { IP2Region } from 'ip2region/node';

@Injectable()
export class IpRegionService implements OnModuleDestroy {
  private readonly logger = new Logger('IP归属地');
  /** 离线查询实例，应用启动时加载一次并复用 */
  private readonly query = new IP2Region();

  /** 判断是否为内网/回环地址，这类地址不查询归属地 */
  private isPrivateIp(ip: string): boolean {
    return (
      !ip ||
      ip === '::1' ||
      ip.startsWith('127.') ||
      ip.startsWith('10.') ||
      ip.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
    );
  }

  /** 查询 IP 归属地，返回「国家 省份 城市」，查询失败返回空字符串 */
  lookup(ip: string): string {
    // 兼容 IPv4-mapped IPv6 形式，如 ::ffff:120.24.78.68
    const normalized = String(ip || '').trim().replace(/^::ffff:/i, '');
    if (this.isPrivateIp(normalized)) {
      return '';
    }

    try {
      const result = this.query.lookup(normalized);
      if (!result) {
        return '';
      }
      const parts = [
        result.country?.name,
        ...(result.subdivisions || []).map((item) => item.name),
        result.city?.name,
      ].filter((item): item is string => Boolean(item));
      // 去除国家与省市重复的片段
      return [...new Set(parts)].join(' ');
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(`[IP归属地] 查询失败 ip=${normalized}：${reason}`);
      return '';
    }
  }

  onModuleDestroy() {
    this.query.close();
  }
}
