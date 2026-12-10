/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 房间页，展示成员本局分与累计分，支持点头像加减分、开局/结束、流水撤销、
 *               二维码邀请、结算离开与 3 秒轮询同步
 */
const { request } = require('../../utils/request');
const { ensureLogin } = require('../../utils/auth');
const { formatTime, signScore, initialOf, roomStatusText } = require('../../utils/format');
const { resolveAssetUrl } = require('../../utils/config');

Page({
  data: {
    /** 房间 ID */
    roomId: 0,
    /** 页面加载态 */
    loading: true,
    /** 房间信息 */
    room: null,
    /** 我的房间状态 */
    me: null,
    /** 成员列表 */
    members: [],
    /** 计分流水 */
    logs: [],
    /** 流水所属局号 */
    logsRoundNo: 0,
    /** 当前进行中的局 */
    currentRound: null,
    /** 是否房主 */
    isOwner: false,
    /** 房间状态文案 */
    statusText: '',
    /** 二维码弹窗 */
    qrVisible: false,
    qrUrl: '',
    /** 二维码类型：wx=微信小程序码，plain=本地普通二维码 */
    qrMode: 'wx',
    qrLoading: false,
    qrError: '',
    /** 计分面板 */
    sheetVisible: false,
    scoreTarget: null,
    scoreMode: 'add',
    scoreValue: '',
    scoreRemark: '',
    submitting: false,
    quickValues: [1, 2, 5, 10],
    /** 房间结束只提示一次 */
    closedNotified: false,
  },

  onLoad(options) {
    const roomId = Number(options.id || options.roomId || 0);
    if (!roomId) {
      wx.showToast({ title: '房间参数缺失', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }
    this.setData({ roomId });
    this.init();
  },

  onShow() {
    // 从后台或其他页面返回时恢复轮询
    if (this.ready) {
      this.startPolling();
    }
  },

  onHide() {
    this.stopPolling();
  },

  onUnload() {
    this.stopPolling();
  },

  /** 下拉刷新 */
  onPullDownRefresh() {
    this.loadAll(false);
  },

  /** 分享房间给朋友 */
  onShareAppMessage() {
    const room = this.data.room;
    const roomCode = room ? room.roomCode : '';
    return {
      title: roomCode ? `邀请你加入计分房间 ${roomCode}` : '邀请你加入计分房间',
      path: `/pages/join/join?roomCode=${roomCode}`,
    };
  },

  /** 初始化：登录后加载房间并开启轮询 */
  async init() {
    try {
      await ensureLogin();
      await this.loadAll(false);
      // 房间异常退出时不再开启轮询
      if (!this.exitNotified) {
        this.ready = true;
        this.startPolling();
      }
    } catch (error) {
      console.warn('[房间] 初始化失败：', error && error.message);
    } finally {
      this.setData({ loading: false });
    }
  },

  /** 开启 3 秒轮询 */
  startPolling() {
    this.stopPolling();
    this.pollTimer = setInterval(() => {
      this.loadAll(true);
    }, 3000);
  },

  /** 停止轮询 */
  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  },

  /**
   * 加载房间详情与流水
   * @param {boolean} silent 静默加载（轮询时不弹错误提示）
   */
  async loadAll(silent) {
    if (this.fetching || !this.data.roomId) {
      return;
    }
    this.fetching = true;

    try {
      const roomId = this.data.roomId;
      const [detail, logData] = await Promise.all([
        request({ url: `/rooms/${roomId}`, showError: !silent }),
        request({ url: `/rooms/${roomId}/logs`, showError: !silent }),
      ]);
      this.applyDetail(detail);
      this.applyLogs(logData);
    } catch (error) {
      const status = error && error.statusCode;
      // 登录失效时返回首页重新登录
      if (!this.exitNotified && status === 401) {
        this.exitNotified = true;
        this.ready = false;
        this.stopPolling();
        wx.showModal({
          title: '登录已失效',
          content: '请返回首页重新进入房间',
          showCancel: false,
          success: () => wx.switchTab({ url: '/pages/index/index' }),
        });
        return;
      }
      // 不在房间或房间不存在时停止轮询并返回首页
      if (!this.exitNotified && (status === 403 || status === 404)) {
        this.exitNotified = true;
        this.ready = false;
        this.stopPolling();
        wx.showModal({
          title: '无法继续查看',
          content: (error && error.message) || '你不在该房间中',
          showCancel: false,
          success: () => wx.switchTab({ url: '/pages/index/index' }),
        });
      }
    } finally {
      this.fetching = false;
      this.setData({ loading: false });
      wx.stopPullDownRefresh();
    }
  },

  /** 渲染房间详情 */
  applyDetail(detail) {
    const currentRound = detail.currentRound || null;
    const members = (detail.members || []).map((member) => {
      const mainScore = currentRound ? member.roundScore : member.roomTotal;
      return {
        ...member,
        initial: initialOf(member.nickname),
        avatarUrl: resolveAssetUrl(member.avatar),
        mainScoreText: signScore(mainScore),
        scoreLabel: currentRound ? '本局' : '累计',
        subText: currentRound ? `累计 ${signScore(member.roomTotal)}` : '等待开局',
        summaryText: currentRound
          ? `本局 ${signScore(member.roundScore)} · 累计 ${signScore(member.roomTotal)}`
          : `累计 ${signScore(member.roomTotal)}`,
        scoreClass: mainScore > 0 ? 'score-up' : mainScore < 0 ? 'score-down' : '',
      };
    });

    const patch = {
      room: detail.room,
      me: detail.me,
      currentRound,
      members,
      isOwner: detail.me.isOwner,
      statusText: roomStatusText(detail.room.status),
    };

    // 计分面板打开时同步目标成员最新分数
    if (this.data.sheetVisible && this.data.scoreTarget) {
      const latest = members.find((item) => item.userId === this.data.scoreTarget.userId);
      if (latest) {
        patch.scoreTarget = latest;
      }
    }

    this.setData(patch);

    if (detail.room.status === 'CLOSED' && !this.data.closedNotified) {
      this.ready = false;
      this.stopPolling();
      this.setData({ closedNotified: true });
      wx.showModal({
        title: '房间已结束',
        content: '房主已结束该房间，所有成员已完成结算',
        showCancel: false,
        success: () => wx.switchTab({ url: '/pages/index/index' }),
      });
    }
  },

  /** 渲染计分流水 */
  applyLogs(data) {
    const logs = (data.logs || []).map((log) => ({
      ...log,
      deltaText: signScore(log.delta),
      timeText: formatTime(log.createdAt),
      deltaClass: log.delta > 0 ? 'up' : 'down',
    }));
    this.setData({ logs, logsRoundNo: data.roundNo || 0 });
  },

  /** 打开计分面板 */
  openScoreSheet(e) {
    const userId = Number(e.currentTarget.dataset.userid);
    const target = this.data.members.find((item) => item.userId === userId);
    if (!target) {
      return;
    }
    if (!this.data.currentRound || this.data.room.status !== 'PLAYING') {
      wx.showToast({ title: '当前还未开局', icon: 'none' });
      return;
    }

    this.setData({
      sheetVisible: true,
      scoreTarget: target,
      scoreMode: 'add',
      scoreValue: '',
      scoreRemark: '',
    });
  },

  /** 关闭计分面板 */
  closeScoreSheet() {
    if (this.data.submitting) {
      return;
    }
    this.setData({ sheetVisible: false, scoreTarget: null, scoreValue: '', scoreRemark: '' });
  },

  /** 切换加分/减分 */
  switchScoreMode(e) {
    this.setData({ scoreMode: e.currentTarget.dataset.mode });
  },

  /** 输入分值 */
  onScoreInput(e) {
    this.setData({ scoreValue: String(e.detail.value || '').replace(/\D/g, '').slice(0, 5) });
  },

  /** 快捷选择分值 */
  pickQuickValue(e) {
    this.setData({ scoreValue: String(e.currentTarget.dataset.value) });
  },

  /** 输入备注 */
  onRemarkInput(e) {
    this.setData({ scoreRemark: e.detail.value });
  },

  /** 提交计分 */
  async submitScore() {
    if (this.data.submitting) {
      return;
    }
    const value = Number(this.data.scoreValue);
    if (!Number.isInteger(value) || value <= 0) {
      wx.showToast({ title: '请输入有效分值', icon: 'none' });
      return;
    }

    const delta = this.data.scoreMode === 'minus' ? -value : value;
    this.setData({ submitting: true });
    try {
      await request({
        url: `/rooms/${this.data.roomId}/score`,
        method: 'POST',
        data: {
          targetId: this.data.scoreTarget.userId,
          delta,
          remark: this.data.scoreRemark.trim(),
        },
      });
      wx.showToast({ title: '计分成功', icon: 'success' });
      this.setData({
        sheetVisible: false,
        scoreTarget: null,
        scoreValue: '',
        scoreRemark: '',
        scoreMode: 'add',
      });
      this.loadAll(true);
    } catch (error) {
      // 错误提示已由请求层统一处理
    } finally {
      this.setData({ submitting: false });
    }
  },

  /** 复制房间码 */
  copyCode() {
    const roomCode = this.data.room && this.data.room.roomCode;
    if (!roomCode) {
      return;
    }
    wx.setClipboardData({ data: roomCode });
  },

  /** 打开房间二维码 */
  async openQr() {
    this.setData({ qrVisible: true, qrError: '' });
    if (this.data.qrUrl || this.data.qrLoading) {
      return;
    }

    this.setData({ qrLoading: true });
    try {
      const data = await request({ url: `/rooms/${this.data.roomId}/qrcode` });
      this.setData({
        qrUrl: resolveAssetUrl(data.url),
        qrMode: data.mode === 'plain' ? 'plain' : 'wx',
      });
    } catch (error) {
      this.setData({ qrError: '二维码生成失败，请稍后重试，或直接分享房间码' });
    } finally {
      this.setData({ qrLoading: false });
    }
  },

  /** 关闭二维码弹窗 */
  closeQr() {
    this.setData({ qrVisible: false });
  },

  /** 开始新一局 */
  startRound() {
    wx.showModal({
      title: '开始新一局',
      content: '本局所有在房成员分数从 0 开始，确认开始？',
      confirmText: '开始',
      success: async (res) => {
        if (!res.confirm) {
          return;
        }
        try {
          await request({ url: `/rooms/${this.data.roomId}/start-round`, method: 'POST', loading: true });
          wx.showToast({ title: '已开始', icon: 'success' });
          this.loadAll(true);
        } catch (error) {
          // 错误提示已由请求层统一处理
        }
      },
    });
  },

  /** 结束本局并归档 */
  endRound() {
    wx.showModal({
      title: '结束本局',
      content: '结束后本局将归档为一条对局记录，确认结束？',
      confirmText: '结束本局',
      success: async (res) => {
        if (!res.confirm) {
          return;
        }
        try {
          const data = await request({
            url: `/rooms/${this.data.roomId}/end-round`,
            method: 'POST',
            loading: true,
          });
          console.log('[房间] 本局结束，recordId=', data.recordId);
          wx.showToast({ title: '本局已归档', icon: 'success' });
          this.loadAll(true);
        } catch (error) {
          // 错误提示已由请求层统一处理
        }
      },
    });
  },

  /** 撤销计分 */
  revokeLog(e) {
    const logId = Number(e.currentTarget.dataset.id);
    wx.showModal({
      title: '撤销计分',
      content: '撤销后将同步扣回本局分与累计分，确认撤销？',
      success: async (res) => {
        if (!res.confirm) {
          return;
        }
        try {
          await request({
            url: `/rooms/${this.data.roomId}/revoke`,
            method: 'POST',
            data: { logId },
            loading: true,
          });
          wx.showToast({ title: '已撤销', icon: 'success' });
          this.loadAll(true);
        } catch (error) {
          // 错误提示已由请求层统一处理
        }
      },
    });
  },

  /** 结算离开房间 */
  leaveRoom() {
    wx.showModal({
      title: '结算离开',
      content: '离开后将记录结算分，且无法再次加入该房间，确认离开？',
      confirmText: '确认离开',
      success: async (res) => {
        if (!res.confirm) {
          return;
        }
        try {
          const data = await request({
            url: `/rooms/${this.data.roomId}/leave`,
            method: 'POST',
            loading: true,
          });
          this.ready = false;
          this.stopPolling();
          wx.showToast({ title: `已结算 ${signScore(data.settleScore)} 分`, icon: 'none' });
          setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 1200);
        } catch (error) {
          // 错误提示已由请求层统一处理
        }
      },
    });
  },

  /** 结束房间 */
  closeRoom() {
    wx.showModal({
      title: '结束房间',
      content: '结束后所有在房成员将统一结算，且房间不可再进入，确认结束？',
      confirmText: '结束房间',
      success: async (res) => {
        if (!res.confirm) {
          return;
        }
        try {
          await request({ url: `/rooms/${this.data.roomId}/close`, method: 'POST', loading: true });
          this.ready = false;
          this.stopPolling();
          wx.showToast({ title: '房间已结束', icon: 'success' });
          setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 1000);
        } catch (error) {
          // 错误提示已由请求层统一处理
        }
      },
    });
  },

  /** 阻止弹层滚动穿透 */
  noop() {},
});
