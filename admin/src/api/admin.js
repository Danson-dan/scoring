/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 后台管理接口集合，与 server 的 /api/admin 路由一一对应
 */
import http from './http';

export const adminApi = {
  /** 管理员登录 */
  login: (data) => http.post('/admin/auth/login', data),

  /** 数据概览 */
  getOverview: () => http.get('/admin/overview'),

  /** 用户列表 */
  getUsers: (params) => http.get('/admin/users', { params }),

  /** 启用/禁用用户 */
  updateUserStatus: (id, status) => http.patch(`/admin/users/${id}/status`, { status }),

  /** 房间列表 */
  getRooms: (params) => http.get('/admin/rooms', { params }),

  /** 强制关闭房间 */
  closeRoom: (id) => http.post(`/admin/rooms/${id}/close`),

  /** 对局记录列表 */
  getRecords: (params) => http.get('/admin/records', { params }),

  /** 删除对局记录 */
  deleteRecord: (id) => http.delete(`/admin/records/${id}`),

  /** 配置列表 */
  getConfigs: () => http.get('/admin/configs'),

  /** 更新配置 */
  updateConfig: (key, data) => http.put(`/admin/configs/${encodeURIComponent(key)}`, data),

  /** 操作日志列表 */
  getLogs: (params) => http.get('/admin/logs', { params }),

  /** 意见反馈列表 */
  getFeedbacks: (params) => http.get('/admin/feedbacks', { params }),

  /** 回复意见反馈 */
  replyFeedback: (id, data) => http.post(`/admin/feedbacks/${id}/reply`, data),
};
