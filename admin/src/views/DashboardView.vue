<!-- 数据概览 -->
<template>
  <div>
    <div class="page-heading">
      <div>
        <div class="page-heading-title">数据概览</div>
        <div class="page-heading-desc">计分助手整体运行情况</div>
      </div>
      <el-button :loading="loading" @click="load">刷新数据</el-button>
    </div>

    <div class="stat-grid" v-loading="loading">
      <div class="stat-card">
        <div class="stat-label">用户总数</div>
        <div class="stat-value">{{ overview.userCount }}</div>
        <div class="stat-extra">今日新增 {{ overview.todayUsers }} 人</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">房间总数</div>
        <div class="stat-value">{{ overview.roomCount }}</div>
        <div class="stat-extra">进行中 {{ overview.playingRoomCount }} 个</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">对局记录</div>
        <div class="stat-value">{{ overview.recordCount }}</div>
        <div class="stat-extra">今日新增 {{ overview.todayRecords }} 条</div>
      </div>
    </div>

    <div class="panel tip-panel">
      <h3 class="panel-title">运营提示</h3>
      <ul class="tip-list">
        <li>禁用用户后，该用户将无法继续登录小程序。</li>
        <li>强制关闭房间前，需先在房间内结束进行中的对局。</li>
        <li>删除对局记录为软删除，相关人员将无法再查看该记录。</li>
        <li>应用配置中的使用说明与免责声明会同步展示在小程序内。</li>
      </ul>
    </div>
  </div>
</template>

<script setup>
/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 数据概览页，展示用户、房间与对局记录统计
 */
import { onMounted, reactive, ref } from 'vue';
import { adminApi } from '../api/admin';

const loading = ref(false);
const overview = reactive({
  userCount: 0,
  roomCount: 0,
  playingRoomCount: 0,
  recordCount: 0,
  todayUsers: 0,
  todayRecords: 0,
});

/** 加载概览数据 */
async function load() {
  loading.value = true;
  try {
    const data = await adminApi.getOverview();
    Object.assign(overview, data);
  } catch (error) {
    // 错误提示已由请求层统一处理
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.tip-panel {
  margin-top: 18px;
}

.tip-list {
  margin: 0;
  padding-left: 20px;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 2;
}
</style>
