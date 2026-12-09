/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 我的页面，展示个人资料与统计，支持修改昵称、查看使用说明与免责声明
 */
const { request } = require('../../utils/request');
const { ensureLogin, getUser } = require('../../utils/auth');
const { initialOf, formatTime } = require('../../utils/format');

Page({
  data: {
    user: null,
    userInitial: '友',
    nickname: '',
    stats: {
      totalGames: 0,
      wins: 0,
      winRate: 0,
      totalScore: 0,
    },
    joinedText: '',
    saving: false,
  },

  onShow() {
    this.load();
  },

  /** 加载个人资料与统计 */
  async load() {
    try {
      const loginData = await ensureLogin();
      const [profile, stats] = await Promise.all([
        request({ url: '/users/profile', showError: false }),
        request({ url: '/users/stats', showError: false }),
      ]);

      const user = profile || loginData.user || getUser();
      // 同步本地缓存，保证其他页面取到最新昵称
      wx.setStorageSync('user', user);
      const app = getApp();
      if (app) {
        app.globalData.user = user;
      }

      this.setData({
        user,
        userInitial: initialOf(user && user.nickname),
        nickname: (user && user.nickname) || '',
        stats: stats || this.data.stats,
        joinedText: formatTime(user && user.createdAt, true),
      });
    } catch (error) {
      console.warn('[我的] 数据加载失败：', error && error.message);
    }
  },

  /** 昵称输入 */
  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value });
  },

  /** 保存昵称 */
  async saveProfile() {
    if (this.data.saving) {
      return;
    }
    const nickname = this.data.nickname.trim();
    if (!nickname) {
      wx.showToast({ title: '请输入昵称', icon: 'none' });
      return;
    }

    this.setData({ saving: true });
    try {
      const user = await request({
        url: '/users/profile',
        method: 'PUT',
        data: { nickname },
        loading: true,
      });
      wx.setStorageSync('user', user);
      const app = getApp();
      if (app) {
        app.globalData.user = user;
      }
      this.setData({
        user,
        userInitial: initialOf(user.nickname),
        nickname: user.nickname,
      });
      wx.showToast({ title: '已保存', icon: 'success' });
    } catch (error) {
      // 错误提示已由请求层统一处理
    } finally {
      this.setData({ saving: false });
    }
  },

  /** 进入我的记录 */
  goRecords() {
    wx.switchTab({ url: '/pages/records/records' });
  },

  /** 查看使用说明 */
  goAbout() {
    wx.navigateTo({ url: '/pages/about/about' });
  },
});
