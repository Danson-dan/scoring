/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 我的页面，展示个人资料与统计，支持修改昵称、选择内置头像、查看使用说明与免责声明
 */
const { request } = require('../../utils/request');
const { ensureLogin, getUser } = require('../../utils/auth');
const { resolveAssetUrl } = require('../../utils/config');
const { initialOf, formatTime } = require('../../utils/format');

/** 内置头像路径，与服务端保持一致 */
const BUILTIN_AVATARS = [1, 2, 3, 4, 5, 6].map((index) => `/static/avatars/avatar-${index}.png`);

Page({
  data: {
    user: null,
    userInitial: '友',
    /** 当前头像完整地址 */
    userAvatarUrl: '',
    /** 内置头像选项 */
    avatarOptions: BUILTIN_AVATARS.map((path) => ({ path, url: resolveAssetUrl(path) })),
    /** 当前选中的内置头像 */
    selectedAvatar: '',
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
        userAvatarUrl: resolveAssetUrl(user && user.avatar),
        selectedAvatar: BUILTIN_AVATARS.includes(user && user.avatar) ? user.avatar : '',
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

  /** 选择内置头像 */
  selectAvatar(e) {
    const path = e.currentTarget.dataset.path;
    if (!path) {
      return;
    }
    this.setData({
      selectedAvatar: path,
      userAvatarUrl: resolveAssetUrl(path),
    });
  },

  /** 保存昵称与头像 */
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
      const payload = { nickname };
      if (this.data.selectedAvatar) {
        payload.avatar = this.data.selectedAvatar;
      }

      const user = await request({
        url: '/users/profile',
        method: 'PUT',
        data: payload,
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
        userAvatarUrl: resolveAssetUrl(user.avatar),
        selectedAvatar: BUILTIN_AVATARS.includes(user.avatar) ? user.avatar : '',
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
