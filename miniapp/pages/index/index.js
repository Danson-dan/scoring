/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 首页，展示个人统计、当前房间与创建/加入房间入口，并展示免责声明
 */
const { request } = require('../../utils/request');
const { ensureLogin, getUser } = require('../../utils/auth');
const { resolveAssetUrl } = require('../../utils/config');
const { initialOf } = require('../../utils/format');

Page({
  data: {
    /** 当前用户 */
    user: null,
    /** 头像占位首字 */
    userInitial: '友',
    /** 头像完整地址 */
    userAvatarUrl: '',
    /** 个人统计 */
    stats: {
      totalGames: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      winRate: 0,
      totalScore: 0,
    },
    /** 当前所在房间 */
    activeRoom: null,
    /** 应用文案配置 */
    config: {
      appName: '计分助手',
      usageText: '',
      disclaimerText: '',
    },
    /** 页面加载态 */
    loading: true,
  },

  onShow() {
    this.loadData();
  },

  /** 下拉刷新 */
  onPullDownRefresh() {
    this.loadData();
  },

  /** 加载首页数据：登录态、统计、当前房间与文案配置 */
  async loadData() {
    try {
      const loginData = await ensureLogin();
      const user = loginData.user || getUser();

      const [stats, activeRoom, config, profile] = await Promise.all([
        request({ url: '/users/stats', showError: false }),
        request({ url: '/users/active-room', showError: false }),
        request({ url: '/config', auth: false, showError: false }),
        request({ url: '/users/profile', showError: false }),
      ]);
      const currentUser = profile || user;

      this.setData({
        user: currentUser,
        userInitial: initialOf(currentUser && currentUser.nickname),
        userAvatarUrl: resolveAssetUrl(currentUser && currentUser.avatar),
        stats: stats || this.data.stats,
        activeRoom: activeRoom || null,
        config: config || this.data.config,
      });
    } catch (error) {
      console.warn('[首页] 数据加载失败：', error && error.message);
      // 登录失败通常是服务端未配置微信参数或网络异常，用弹窗提示更完整
      wx.showModal({
        title: '登录失败',
        content: (error && error.message) || '请检查网络或服务端配置',
        showCancel: false,
      });
    } finally {
      this.setData({ loading: false });
      wx.stopPullDownRefresh();
    }
  },

  /** 创建房间 */
  createRoom() {
    if (this.data.activeRoom) {
      wx.showModal({
        title: '你已在房间中',
        content: `房间 ${this.data.activeRoom.roomCode} 尚未结束，可直接进入`,
        confirmText: '进入房间',
        success: (res) => {
          if (res.confirm) {
            this.openRoom(this.data.activeRoom.roomId);
          }
        },
      });
      return;
    }

    wx.showModal({
      title: '创建房间',
      editable: true,
      placeholderText: '房间名称（可留空）',
      confirmText: '创建',
      success: async (res) => {
        if (!res.confirm) {
          return;
        }
        const name = (res.content || '').trim();
        try {
          const data = await request({
            url: '/rooms',
            method: 'POST',
            data: { name },
            loading: true,
          });
          console.log('[首页] 创建房间成功，roomId=', data.roomId);
          this.openRoom(data.roomId);
        } catch (error) {
          // 错误提示已由请求层统一处理
        }
      },
    });
  },

  /** 进入加入房间页 */
  goJoin() {
    wx.navigateTo({ url: '/pages/join/join' });
  },

  /** 扫码加入房间 */
  scanJoin() {
    wx.scanCode({
      onlyFromCamera: false,
      scanType: ['qrCode'],
      success: (res) => {
        // 扫描小程序码时会返回 path，可直接跳转
        if (res.path) {
          const path = res.path.startsWith('/') ? res.path : `/${res.path}`;
          wx.navigateTo({ url: path });
          return;
        }
        const matched = String(res.result || '').match(/\d{6}/);
        if (matched) {
          wx.navigateTo({ url: `/pages/join/join?roomCode=${matched[0]}` });
          return;
        }
        wx.showToast({ title: '未识别到房间码', icon: 'none' });
      },
      fail: () => {
        // 用户取消扫码时不提示
      },
    });
  },

  /** 进入当前房间 */
  enterActiveRoom() {
    if (this.data.activeRoom) {
      this.openRoom(this.data.activeRoom.roomId);
    }
  },

  /** 跳转房间页 */
  openRoom(roomId) {
    wx.navigateTo({ url: `/pages/room/room?id=${roomId}` });
  },

  /** 进入记录页 */
  goRecords() {
    wx.switchTab({ url: '/pages/records/records' });
  },

  /** 查看使用说明 */
  goAbout() {
    wx.navigateTo({ url: '/pages/about/about' });
  },
});
