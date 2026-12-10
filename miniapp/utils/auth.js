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

/** 生成一个 UUID 形式的设备标识 */
function generateUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/**
 * 读取或生成设备标识
 * 说明：小程序无法获取硬件级唯一标识，这里使用本地持久化的 UUID，
 *      清除小程序缓存或卸载重装后会发生变化，仅用于区分设备
 */
function getDeviceId() {
  let deviceId = wx.getStorageSync('device_id');
  if (!deviceId) {
    deviceId = generateUuid();
    wx.setStorageSync('device_id', deviceId);
  }
  return deviceId;
}

/** 采集客户端设备信息，低版本基础库回退到 getSystemInfoSync */
function collectDeviceInfo() {
  try {
    let info = {};
    if (wx.getDeviceInfo && wx.getAppBaseInfo) {
      const device = wx.getDeviceInfo() || {};
      const appBase = wx.getAppBaseInfo() || {};
      const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() || {} : {};
      info = {
        brand: device.brand,
        model: device.model,
        platform: device.platform,
        osVersion: device.system,
        wxVersion: appBase.version,
        sdkVersion: appBase.SDKVersion,
        language: appBase.language,
        screen: windowInfo.screenWidth ? `${windowInfo.screenWidth}x${windowInfo.screenHeight}` : '',
      };
    } else {
      const legacy = wx.getSystemInfoSync();
      info = {
        brand: legacy.brand,
        model: legacy.model,
        platform: legacy.platform,
        osVersion: legacy.system,
        wxVersion: legacy.version,
        sdkVersion: legacy.SDKVersion,
        language: legacy.language,
        networkType: legacy.networkType,
        screen: `${legacy.screenWidth}x${legacy.screenHeight}`,
      };
    }

    info.deviceId = getDeviceId();
    // 过滤空值，避免上报无效字段
    Object.keys(info).forEach((key) => {
      if (!info[key]) {
        delete info[key];
      }
    });
    return info;
  } catch (error) {
    return { deviceId: getDeviceId() };
  }
}

/** 异步获取网络类型，失败时返回空字符串 */
function getNetworkType() {
  return new Promise((resolve) => {
    wx.getNetworkType({
      success: (res) => resolve(res.networkType || ''),
      fail: () => resolve(''),
    });
  });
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
        // 登录时同步上报客户端设备信息与网络类型
        getNetworkType()
          .then((networkType) => {
            const device = collectDeviceInfo();
            if (networkType) {
              device.networkType = networkType;
            }
            return request({
              url: '/auth/login',
              method: 'POST',
              data: { code: res.code, device },
              auth: false,
              showError: false,
            });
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
  // 升级后首次进入时本地还没有设备标识，强制登录一次以补报设备信息
  const deviceId = wx.getStorageSync('device_id');
  if (token && user && deviceId) {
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
