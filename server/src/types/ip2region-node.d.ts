/**
 * @Author: Danson zheng
 * @Date: 2026-12-10
 * @Description: ip2region/node 的类型声明，补充包内 CJS 类型无法被当前 moduleResolution 解析的问题
 *
 * 说明：ip2region 2.x 的 package.json 使用 exports 字段声明类型，
 *      项目当前 moduleResolution 为 node10 时无法解析 ip2region/node，
 *      这里仅声明本项目实际使用到的 API，避免整体调整 TS 编译配置
 */

declare module 'ip2region/node' {
  /** 查询选项 */
  export interface IP2RegionOptions {
    /** 加载的地址族，默认同时加载 IPv4 与 IPv6 */
    families?: readonly (4 | 6)[];
  }

  /** 查询结果 */
  export interface IP2RegionResult {
    country?: { name?: string; code?: string };
    subdivisions?: Array<{ name?: string }>;
    city?: { name?: string };
    isp?: string;
  }

  export class IP2Region {
    constructor(options?: IP2RegionOptions);
    /** 查询 IP 归属地，未命中返回 null */
    lookup(ip: string): IP2RegionResult | null;
    /** 释放数据库资源 */
    close(): void;
  }
}
