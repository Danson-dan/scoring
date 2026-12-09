/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 小程序接口地址配置
 *               注意：本地联调时需在开发者工具中关闭「合法域名校验」；
 *               真机调试请把 BASE_URL 改为电脑局域网 IP，发布前改为线上 HTTPS 域名
 */
const BASE_URL = 'http://127.0.0.1:7320';

/** 接口前缀 */
const API_BASE_URL = `${BASE_URL}/api`;

/** 静态资源前缀（二维码、内置头像等） */
const STATIC_BASE_URL = BASE_URL;

/**
 * 把服务端返回的相对资源路径补全为完整地址
 * 已是 http(s) 地址时原样返回
 */
function resolveAssetUrl(url) {
  if (!url) {
    return '';
  }
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  return `${STATIC_BASE_URL}${url.charAt(0) === '/' ? '' : '/'}${url}`;
}

module.exports = {
  BASE_URL,
  API_BASE_URL,
  STATIC_BASE_URL,
  resolveAssetUrl,
};
