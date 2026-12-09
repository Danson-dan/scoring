/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 环境配置读取，集中管理端口、数据库、JWT、微信、存储目录等配置项
 */
export default () => ({
  /** 服务监听端口 */
  port: Number(process.env.PORT ?? 7320),

  /** MySQL 连接配置 */
  db: {
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    username: process.env.DB_USERNAME ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_DATABASE ?? 'scoring',
  },

  /** JWT 配置 */
  jwt: {
    secret: process.env.JWT_SECRET ?? 'please_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },

  /** 微信小程序配置 */
  wechat: {
    appid: process.env.WX_APPID ?? '',
    secret: process.env.WX_SECRET ?? '',
    /** 小程序码跳转页面路径 */
    qrPage: process.env.WX_QR_PAGE ?? 'pages/join/join',
  },

  /** 二维码等运行时文件存储目录（相对 server 目录） */
  storageDir: process.env.STORAGE_DIR ?? 'storage',
});
