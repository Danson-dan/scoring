/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: Axios 请求封装，统一携带管理员 Token、解包响应与登录失效处理
 */
import axios from 'axios';
import { ElMessage } from 'element-plus';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
});

// 请求拦截：注入管理员 Token
http.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截：解包统一响应结构，统一错误提示
http.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && body.code === 0) {
      return body.data;
    }
    ElMessage.error((body && body.message) || '请求失败');
    return Promise.reject(new Error((body && body.message) || '请求失败'));
  },
  (error) => {
    const status = error.response && error.response.status;
    const message = (error.response && error.response.data && error.response.data.message) || '网络异常，请稍后重试';

    if (status === 401) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_info');
      if (window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }

    ElMessage.error(message);
    return Promise.reject(error);
  },
);

export default http;
