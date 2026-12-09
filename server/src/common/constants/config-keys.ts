/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 应用配置键常量，统一数据库中的配置键名，避免魔法字符串
 */

/** 应用配置键 */
export const CONFIG_KEYS = {
  /** 应用名称 */
  APP_NAME: 'app_name',
  /** 使用说明 */
  USAGE_TEXT: 'usage_text',
  /** 免责声明 */
  DISCLAIMER_TEXT: 'disclaimer_text',
  /** 微信小程序 AppID */
  WX_APPID: 'wx_appid',
  /** 微信小程序 AppSecret */
  WX_APP_SECRET: 'wx_app_secret',
} as const;
