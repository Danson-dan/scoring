/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 路由配置与登录守卫
 */
import { createRouter, createWebHistory } from 'vue-router';
import AdminLayout from '../layout/AdminLayout.vue';

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/',
    component: AdminLayout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../views/DashboardView.vue'),
        meta: { title: '数据概览' },
      },
      {
        path: 'users',
        name: 'users',
        component: () => import('../views/UsersView.vue'),
        meta: { title: '用户管理' },
      },
      {
        path: 'rooms',
        name: 'rooms',
        component: () => import('../views/RoomsView.vue'),
        meta: { title: '房间管理' },
      },
      {
        path: 'records',
        name: 'records',
        component: () => import('../views/RecordsView.vue'),
        meta: { title: '对局记录' },
      },
      {
        path: 'feedbacks',
        name: 'feedbacks',
        component: () => import('../views/FeedbacksView.vue'),
        meta: { title: '意见反馈' },
      },
      {
        path: 'configs',
        name: 'configs',
        component: () => import('../views/ConfigsView.vue'),
        meta: { title: '应用配置' },
      },
      {
        path: 'logs',
        name: 'logs',
        component: () => import('../views/LogsView.vue'),
        meta: { title: '操作日志' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// 登录守卫：未登录跳转登录页，已登录不允许回登录页
router.beforeEach((to) => {
  document.title = `${to.meta.title || '管理后台'} · 计分助手`;

  const token = localStorage.getItem('admin_token');
  if (!to.meta.public && !token) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  if (to.path === '/login' && token) {
    return { path: '/dashboard' };
  }
  return true;
});

export default router;
