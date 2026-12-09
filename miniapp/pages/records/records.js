/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 对局记录列表页，支持分页加载、下拉刷新与进入详情
 */
const { request } = require('../../utils/request');
const { ensureLogin } = require('../../utils/auth');
const { formatTime, signScore, resultText } = require('../../utils/format');

Page({
  data: {
    list: [],
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    loading: false,
    loaded: false,
  },

  onShow() {
    this.reload();
  },

  /** 下拉刷新 */
  onPullDownRefresh() {
    this.reload();
  },

  /** 触底加载更多 */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadPage(this.data.page + 1, false);
    }
  },

  /** 重新加载第一页 */
  async reload() {
    await this.loadPage(1, true);
    wx.stopPullDownRefresh();
  },

  /**
   * 加载指定页
   * @param {number} page 页码
   * @param {boolean} reset 是否重置列表
   */
  async loadPage(page, reset) {
    if (this.data.loading) {
      return;
    }
    this.setData({ loading: true });

    try {
      await ensureLogin();
      const data = await request({ url: `/records?page=${page}&pageSize=${this.data.pageSize}` });
      const list = (data.list || []).map((item) => this.decorateRecord(item));
      const mergedList = reset ? list : this.data.list.concat(list);

      this.setData({
        list: mergedList,
        page: data.page || page,
        total: data.total || 0,
        hasMore: mergedList.length < (data.total || 0),
        loaded: true,
      });
    } catch (error) {
      this.setData({ loaded: true });
    } finally {
      this.setData({ loading: false });
    }
  },

  /** 补充展示字段 */
  decorateRecord(item) {
    return {
      ...item,
      scoreText: signScore(item.score),
      scoreClass: item.score > 0 ? 'score-up' : item.score < 0 ? 'score-down' : '',
      timeText: formatTime(item.endedAt, true),
      resultText: resultText(item.result),
      resultClass: item.result === 1 ? 'tag-win' : item.result === -1 ? 'tag-lose' : 'tag-draw',
    };
  },

  /** 进入对局详情 */
  openDetail(e) {
    const recordId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/record-detail/record-detail?id=${recordId}` });
  },
});
