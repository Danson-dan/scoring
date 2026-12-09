/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 网络请求封装，统一携带 Token、错误提示与登录失效处理
 */
const { API_BASE_URL } = require('./config');

/**
 * 发起接口请求
 * @param {Object} options 请求配置
 * @param {string} options.url 接口路径（不含 /api 前缀）
 * @param {string} [options.method] 请求方法
 * @param {Object} [options.data] 请求参数
 * @param {boolean} [options.auth] 是否携带登录态，默认 true
 * @param {boolean} [options.loading] 是否展示加载提示
 * @param {boolean} [options.showError] 是否自动提示错误信息
 */
function request(options) {
  const {
    url,
    method = 'GET',
    data = {},
    auth = true,
    loading = false,
    showError = true,
  } = options;

  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' };
    if (auth) {
      const token = wx.getStorageSync('token');
      if (token) {
        header.Authorization = `Bearer ${token}`;
      }
    }

    if (loading) {
      wx.showLoading({ title: '加载中', mask: true });
    }

    wx.request({
      url: `${API_BASE_URL}${url}`,
      method,
      data,
      header,
      timeout: 15000,
      success(res) {
        const body = res.data || {};
        if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 0) {
          resolve(body.data);
          return;
        }

        const message = body.message || '请求失败，请稍后重试';
        // 登录失效时清理本地登录态，页面下次进入会自动重新登录
        if (res.statusCode === 401) {
          wx.removeStorageSync('token');
          wx.removeStorageSync('user');
        }
        if (showError) {
          wx.showToast({ title: message, icon: 'none' });
        }
        reject({ statusCode: res.statusCode, message });
      },
      fail(error) {
        if (showError) {
          wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' });
        }
        reject({ statusCode: 0, message: '网络异常，请稍后重试', error });
      },
      complete() {
        if (loading) {
          wx.hideLoading();
        }
      },
    });
  });
}

module.exports = {
  request,
};
