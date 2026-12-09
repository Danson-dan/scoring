/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 对局详情页，展示本局全部成员分数、计分流水，并支持删除记录
 */
const { request } = require('../../utils/request');
const { ensureLogin, getUser } = require('../../utils/auth');
const { resolveAssetUrl } = require('../../utils/config');
const { formatTime, signScore, initialOf, resultText } = require('../../utils/format');

Page({
  data: {
    recordId: 0,
    loading: true,
    record: null,
    myDetail: null,
    details: [],
    logs: [],
    myUserId: 0,
    deleting: false,
  },

  onLoad(options) {
    const recordId = Number(options.id || options.recordId || 0);
    if (!recordId) {
      wx.showToast({ title: '记录参数缺失', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }
    this.setData({ recordId });
    this.load();
  },

  /** 加载记录详情 */
  async load() {
    try {
      await ensureLogin();
      const user = getUser();
      const data = await request({ url: `/records/${this.data.recordId}` });

      const record = {
        ...data.record,
        startedText: formatTime(data.record.startedAt, true),
        endedText: formatTime(data.record.endedAt, true),
      };

      const details = (data.details || []).map((item) => ({
        ...item,
        initial: initialOf(item.nickname),
        avatarUrl: resolveAssetUrl(item.avatar),
        scoreText: signScore(item.score),
        scoreClass: item.score > 0 ? 'score-up' : item.score < 0 ? 'score-down' : '',
        resultText: resultText(item.result),
        resultClass: item.result === 1 ? 'tag-win' : item.result === -1 ? 'tag-lose' : 'tag-draw',
      }));

      const logs = (data.logs || []).map((log) => ({
        ...log,
        deltaText: signScore(log.delta),
        deltaClass: log.delta > 0 ? 'up' : 'down',
        timeText: formatTime(log.createdAt),
      }));

      this.setData({
        record,
        myDetail: {
          ...data.myDetail,
          scoreText: signScore(data.myDetail.score),
          scoreClass: data.myDetail.score > 0 ? 'score-up' : data.myDetail.score < 0 ? 'score-down' : '',
          resultClass:
            data.myDetail.result === 1 ? 'tag-win' : data.myDetail.result === -1 ? 'tag-lose' : 'tag-draw',
        },
        details,
        logs,
        myUserId: user ? user.id : 0,
      });
    } catch (error) {
      // 错误提示已由请求层统一处理
    } finally {
      this.setData({ loading: false });
    }
  },

  /** 删除记录（仅个人隐藏） */
  hideRecord() {
    if (this.data.deleting) {
      return;
    }
    wx.showModal({
      title: '删除记录',
      content: '删除后将不再出现在你的记录列表中，其他参与者仍可查看，确认删除？',
      confirmText: '删除',
      success: async (res) => {
        if (!res.confirm) {
          return;
        }
        this.setData({ deleting: true });
        try {
          await request({ url: `/records/${this.data.recordId}`, method: 'DELETE', loading: true });
          wx.showToast({ title: '已删除', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 800);
        } catch (error) {
          // 错误提示已由请求层统一处理
        } finally {
          this.setData({ deleting: false });
        }
      },
    });
  },

  /** 全局删除记录（仅房主） */
  deleteAll() {
    if (this.data.deleting) {
      return;
    }
    wx.showModal({
      title: '房主删除',
      content: '删除后所有参与者都将无法查看该对局记录，确认删除？',
      confirmText: '全部删除',
      success: async (res) => {
        if (!res.confirm) {
          return;
        }
        this.setData({ deleting: true });
        try {
          await request({ url: `/records/${this.data.recordId}/all`, method: 'DELETE', loading: true });
          wx.showToast({ title: '已删除', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 800);
        } catch (error) {
          // 错误提示已由请求层统一处理
        } finally {
          this.setData({ deleting: false });
        }
      },
    });
  },

  /** 阻止弹层滚动穿透 */
  noop() {},
});
