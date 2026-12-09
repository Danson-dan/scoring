/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 加入房间页，支持输入房间码或扫码进入，并展示房间预览信息
 */
const { request } = require('../../utils/request');
const { ensureLogin } = require('../../utils/auth');
const { roomStatusText } = require('../../utils/format');

Page({
  data: {
    /** 输入的房间码 */
    roomCode: '',
    /** 房间预览 */
    preview: null,
    /** 状态文案 */
    statusText: '',
    /** 是否可加入 */
    canJoin: false,
    /** 是否可直接进入（已在房） */
    canEnter: false,
    /** 查询中 */
    loading: false,
    /** 加入中 */
    joining: false,
  },

  onLoad(options) {
    // 小程序码通过 scene 传入房间码，分享链接通过 roomCode 传入
    const raw = options.roomCode || options.scene || '';
    let decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch (error) {
      decoded = raw;
    }
    const matched = String(decoded || '').match(/\d{6}/);
    if (matched) {
      this.setData({ roomCode: matched[0] });
      this.queryRoom();
    }
  },

  /** 房间码输入 */
  onCodeInput(e) {
    const value = String(e.detail.value || '').replace(/\D/g, '').slice(0, 6);
    this.setData({ roomCode: value, preview: null, canJoin: false, canEnter: false });
  },

  /** 查询房间预览 */
  async queryRoom() {
    const { roomCode, loading } = this.data;
    if (!/^\d{6}$/.test(roomCode)) {
      wx.showToast({ title: '请输入 6 位数字房间码', icon: 'none' });
      return;
    }
    if (loading) {
      return;
    }

    this.setData({ loading: true });
    try {
      await ensureLogin();
      const preview = await request({ url: `/rooms/code/${roomCode}` });
      this.setData({
        preview,
        statusText: roomStatusText(preview.status),
        canJoin: preview.status !== 'CLOSED' && !preview.joined && !preview.left,
        canEnter: preview.joined,
      });
    } catch (error) {
      this.setData({ preview: null, canJoin: false, canEnter: false });
    } finally {
      this.setData({ loading: false });
    }
  },

  /** 加入房间 */
  async joinRoom() {
    if (this.data.joining) {
      return;
    }
    this.setData({ joining: true });
    try {
      const data = await request({
        url: '/rooms/join',
        method: 'POST',
        data: { roomCode: this.data.roomCode },
        loading: true,
      });
      console.log('[加入房间] 成功，roomId=', data.roomId);
      wx.redirectTo({ url: `/pages/room/room?id=${data.roomId}` });
    } catch (error) {
      // 错误提示已由请求层统一处理
    } finally {
      this.setData({ joining: false });
    }
  },

  /** 已加入时直接进入房间 */
  enterRoom() {
    if (this.data.preview) {
      wx.redirectTo({ url: `/pages/room/room?id=${this.data.preview.roomId}` });
    }
  },

  /** 扫码识别其他房间 */
  scanJoin() {
    wx.scanCode({
      onlyFromCamera: false,
      scanType: ['qrCode'],
      success: (res) => {
        if (res.path) {
          const path = res.path.startsWith('/') ? res.path : `/${res.path}`;
          wx.redirectTo({ url: path });
          return;
        }
        const matched = String(res.result || '').match(/\d{6}/);
        if (matched) {
          this.setData({ roomCode: matched[0], preview: null });
          this.queryRoom();
          return;
        }
        wx.showToast({ title: '未识别到房间码', icon: 'none' });
      },
      fail: () => {
        // 用户取消扫码时不提示
      },
    });
  },
});
