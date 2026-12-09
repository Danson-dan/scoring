/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 小程序入口，负责启动时静默登录与全局数据缓存
 */
const auth = require('./utils/auth');

App({
  globalData: {
    /** 当前登录用户 */
    user: null,
    /** 应用文案配置 */
    config: null,
  },

  onLaunch() {
    // 启动时静默登录，失败不阻塞页面展示，进入页面时会再次尝试
    auth
      .ensureLogin()
      .then((data) => {
        this.globalData.user = data.user;
        console.log('[启动] 微信登录成功，userId=', data.user && data.user.id);
      })
      .catch((error) => {
        console.warn('[启动] 微信登录失败：', error && error.message);
      });
  },
});
