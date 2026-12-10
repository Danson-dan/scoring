/**
 * @Author: Danson zheng
 * @Date: 2026-12-10
 * @Description: 意见反馈页，支持提交意见建议并查看管理员回复
 */
const { request } = require('../../utils/request');
const { ensureLogin } = require('../../utils/auth');
const { formatTime } = require('../../utils/format');

Page({
  data: {
    /** 输入的意见内容 */
    content: '',
    /** 提交中 */
    submitting: false,
    /** 列表加载中 */
    loading: false,
    /** 我的反馈列表 */
    list: [],
    /** 反馈总数 */
    total: 0,
  },

  onShow() {
    this.load();
  },

  /** 意见内容输入 */
  onInput(e) {
    this.setData({ content: e.detail.value });
  },

  /** 提交意见反馈 */
  async submit() {
    const content = this.data.content.trim();
    if (content.length < 5) {
      wx.showToast({ title: '请至少输入 5 个字', icon: 'none' });
      return;
    }
    if (this.data.submitting) {
      return;
    }

    this.setData({ submitting: true });
    try {
      await ensureLogin();
      await request({ url: '/feedback', method: 'POST', data: { content }, loading: true });
      this.setData({ content: '' });
      wx.showToast({ title: '提交成功', icon: 'success' });
      this.load();
    } catch (error) {
      // 错误提示已由请求层统一处理
    } finally {
      this.setData({ submitting: false });
    }
  },

  /** 加载我的反馈列表 */
  async load() {
    if (this.data.loading) {
      return;
    }

    this.setData({ loading: true });
    try {
      await ensureLogin();
      const data = await request({
        url: '/feedback/my',
        data: { page: 1, pageSize: 50 },
        showError: false,
      });
      const list = (data.list || []).map((item) => ({
        ...item,
        replied: item.status === 'REPLIED',
        createdText: formatTime(item.createdAt, true),
        repliedText: item.repliedAt ? formatTime(item.repliedAt, true) : '',
      }));
      this.setData({ list, total: data.total || 0 });
    } catch (error) {
      // 加载失败时保持空状态，不打断页面使用
    } finally {
      this.setData({ loading: false });
    }
  },
});
