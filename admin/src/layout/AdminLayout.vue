<!-- 后台整体布局：侧边导航 + 顶部栏 + 内容区 -->
<template>
  <el-container class="admin-layout">
    <el-aside width="224px" class="sidebar">
      <div class="brand">
        <div class="brand-logo">计</div>
        <div class="brand-text">
          <div class="brand-title">计分助手</div>
          <div class="brand-sub">管理后台</div>
        </div>
      </div>

      <el-scrollbar class="menu-scroll">
        <el-menu :default-active="activeMenu" router class="side-menu">
          <el-menu-item index="/dashboard">
            <el-icon><Odometer /></el-icon>
            <span>数据概览</span>
          </el-menu-item>
          <el-menu-item index="/users">
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </el-menu-item>
          <el-menu-item index="/rooms">
            <el-icon><House /></el-icon>
            <span>房间管理</span>
          </el-menu-item>
          <el-menu-item index="/records">
            <el-icon><Document /></el-icon>
            <span>对局记录</span>
          </el-menu-item>
          <el-menu-item index="/feedbacks">
            <el-icon><ChatDotRound /></el-icon>
            <span>意见反馈</span>
          </el-menu-item>
          <el-menu-item index="/configs">
            <el-icon><Setting /></el-icon>
            <span>应用配置</span>
          </el-menu-item>
          <el-menu-item index="/logs">
            <el-icon><Tickets /></el-icon>
            <span>操作日志</span>
          </el-menu-item>
        </el-menu>
      </el-scrollbar>

      <div class="sidebar-footer">计分助手 v0.4.0</div>
    </el-aside>

    <el-container class="body-area">
      <el-header height="64px" class="topbar">
        <div class="topbar-title">{{ route.meta.title || '管理后台' }}</div>
        <el-dropdown trigger="click" @command="handleCommand">
          <span class="admin-entry">
            <el-avatar :size="30" class="admin-avatar">{{ adminInitial }}</el-avatar>
            <span class="admin-name">{{ adminName }}</span>
            <el-icon class="admin-arrow"><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-header>

      <el-main class="main-area">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 后台布局组件，负责导航、当前管理员展示与退出登录
 */
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessageBox } from 'element-plus';
import { ArrowDown, ChatDotRound, Document, House, Odometer, Setting, Tickets, User } from '@element-plus/icons-vue';
import { useAuthStore } from '../stores/auth';
import { initialOf } from '../utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const activeMenu = computed(() => route.path);
const adminName = computed(() => auth.admin?.nickname || auth.admin?.username || '管理员');
const adminInitial = computed(() => initialOf(adminName.value));

/** 下拉菜单操作 */
function handleCommand(command) {
  if (command !== 'logout') {
    return;
  }
  ElMessageBox.confirm('确认退出当前管理员账号？', '退出登录', {
    type: 'warning',
    confirmButtonText: '退出',
    cancelButtonText: '取消',
  })
    .then(() => {
      auth.logout();
      router.replace('/login');
    })
    .catch(() => {});
}
</script>

<style scoped>
.admin-layout {
  height: 100vh;
}

/* 侧边栏 */
.sidebar {
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-right: 1px solid var(--border-soft);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 22px 22px 18px;
}

.brand-logo {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--brand);
  color: #ffffff;
  font-size: 20px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.brand-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-main);
  line-height: 1.2;
}

.brand-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-muted);
}

.menu-scroll {
  flex: 1;
  min-height: 0;
}

.side-menu {
  border-right: none;
  padding: 8px 12px;
  background: transparent;
}

.side-menu :deep(.el-menu-item) {
  height: 44px;
  line-height: 44px;
  margin-bottom: 4px;
  border-radius: 10px;
  color: var(--text-secondary);
  font-size: 14px;
}

.side-menu :deep(.el-menu-item:hover) {
  background: #f2f7f4;
  color: var(--brand-dark);
}

.side-menu :deep(.el-menu-item.is-active) {
  background: var(--brand-soft);
  color: var(--brand-dark);
  font-weight: 600;
}

.side-menu :deep(.el-menu-item .el-icon) {
  font-size: 18px;
}

.sidebar-footer {
  padding: 16px 22px 20px;
  font-size: 12px;
  color: #aab8b0;
}

/* 右侧内容 */
.body-area {
  min-width: 0;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #ffffff;
  border-bottom: 1px solid var(--border-soft);
  padding: 0 24px;
}

.topbar-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-main);
}

.admin-entry {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;
}

.admin-avatar {
  background: var(--brand-soft);
  color: var(--brand-dark);
  font-weight: 600;
}

.admin-name {
  font-size: 14px;
  color: var(--text-main);
}

.admin-arrow {
  font-size: 12px;
  color: var(--text-muted);
}

.main-area {
  padding: 22px 24px 32px;
  background: var(--bg-page);
  overflow-y: auto;
}
</style>
