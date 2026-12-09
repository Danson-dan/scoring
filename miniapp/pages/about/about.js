/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 使用说明页，展示服务端配置的使用说明与免责声明，配置缺失时使用本地兜底文案
 */
const { request } = require('../../utils/request');

/** 本地兜底使用说明 */
const FALLBACK_USAGE = [
  '1. 创建房间后，把房间码或房间二维码分享给朋友，即可邀请加入房间；',
  '2. 房主点击「开始对局」后即可计分，点击成员头像可为其加分或减分；',
  '3. 每局结束由房主点击「结束本局」，系统自动归档一条对局记录；',
  '4. 成员离开房间需先结算，房主结束房间后全员自动结算；',
  '5. 首页可查看个人总场数、胜场、胜率与历史对局记录。',
].join('\n');

/** 本地兜底免责声明 */
const FALLBACK_DISCLAIMER =
  '本工具仅用于朋友聚会娱乐计分，不涉及任何金钱操作。程序内所有“转分”“加减分”等表述仅为计分操作描述，不直接操作任何个人资产、钱包。禁止将本工具用于任何违法行为，一经发现立即举报，请自觉遵守中华人民共和国法律法规。';

Page({
  data: {
    config: {
      appName: '计分助手',
      usageText: FALLBACK_USAGE,
      disclaimerText: FALLBACK_DISCLAIMER,
    },
  },

  onLoad() {
    this.load();
  },

  /** 读取服务端文案配置 */
  async load() {
    try {
      const config = await request({ url: '/config', auth: false, showError: false });
      this.setData({
        config: {
          appName: config.appName || '计分助手',
          usageText: config.usageText || FALLBACK_USAGE,
          disclaimerText: config.disclaimerText || FALLBACK_DISCLAIMER,
        },
      });
    } catch (error) {
      // 配置读取失败时保留本地兜底文案，不影响阅读
    }
  },
});
