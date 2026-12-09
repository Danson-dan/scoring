/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 登录态管理，负责微信登录、Token 存取与登录态复用
 */
const { request } = require('./request');

/** 进行中的登录请求，避免并发重复登录 */
let pendingLogin = null;

/** 读取本地 Token */
function getToken() {
  return wx.getStorageSync('token') || '';
}

/** 读取本地用户信息 */
function getUser() {
  return wx.getStorageSync('user') || null;
}

/** 调用微信登录并换取服务端 Token */
function login() {
  if (pendingLogin) {
    return pendingLogin;
  }

  pendingLogin = new Promise((resolve, reject) => {
    wx.login({
      success(res) {
        if (!res.code) {
          reject({ statusCode: 0, message: '获取微信登录凭证失败' });
          return;
        }
        request({
          url: '/auth/login',
          method: 'POST',
          data: { code: res.code },
          auth: false,
          showError: false,
        })
          .then((data) => {
            wx.setStorageSync('token', data.token);
            wx.setStorageSync('user', data.user);
            resolve(data);
          })
          .catch(reject);
      },
      fail(error) {
        reject({ statusCode: 0, message: '微信登录失败', error });
      },
    });
  });

  // 无论成功失败都释放并发锁
  pendingLogin
    .then(() => {
      pendingLogin = null;
    })
    .catch(() => {
      pendingLogin = null;
    });

  return pendingLogin;
}

/** 确保已登录：本地有登录态直接复用，否则重新登录 */
function ensureLogin() {
  const token = getToken();
  const user = getUser();
  if (token && user) {
    return Promise.resolve({ token, user });
  }
  return login();
}

/** 清除本地登录态 */
function clearLogin() {
  wx.removeStorageSync('token');
  wx.removeStorageSync('user');
}

module.exports = {
  login,
  ensureLogin,
  getToken,
  getUser,
  clearLogin,
};
