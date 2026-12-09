/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 管理员登录态 Store，负责 Token 与管理员信息的持久化
 */
import { defineStore } from 'pinia';

/** 安全读取本地管理员信息 */
function readAdmin() {
  try {
    return JSON.parse(localStorage.getItem('admin_info') || 'null');
  } catch (error) {
    return null;
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('admin_token') || '',
    admin: readAdmin(),
  }),

  actions: {
    /** 保存登录态 */
    setLogin(payload) {
      this.token = payload.token;
      this.admin = payload.admin;
      localStorage.setItem('admin_token', payload.token);
      localStorage.setItem('admin_info', JSON.stringify(payload.admin));
    },

    /** 清除登录态 */
    logout() {
      this.token = '';
      this.admin = null;
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_info');
    },
  },
});
