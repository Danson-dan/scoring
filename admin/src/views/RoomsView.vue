<!-- 房间管理 -->
<template>
  <div>
    <div class="page-heading">
      <div>
        <div class="page-heading-title">房间管理</div>
        <div class="page-heading-desc">查看房间状态，必要时可强制关闭房间</div>
      </div>
    </div>

    <div class="panel">
      <div class="filter-bar">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索房间码或房间名称"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-select v-model="filters.status" placeholder="房间状态" @change="handleSearch">
          <el-option label="全部状态" value="" />
          <el-option label="等待开局" value="WAITING" />
          <el-option label="计分中" value="PLAYING" />
          <el-option label="已结束" value="CLOSED" />
        </el-select>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="roomCode" label="房间码" width="110">
          <template #default="{ row }">
            <span class="text-brand">{{ row.roomCode }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="房间名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="ownerNickname" label="房主" width="130" show-overflow-tooltip />
        <el-table-column prop="memberCount" label="在房人数" width="100" />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.statusType" effect="light">{{ row.statusText }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="当前局" width="100">
          <template #default="{ row }">{{ row.currentRoundNo ? `第 ${row.currentRoundNo} 局` : '—' }}</template>
        </el-table-column>
        <el-table-column prop="createdText" label="创建时间" width="170" />
        <el-table-column prop="closedText" label="结束时间" width="170" />
        <el-table-column label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status !== 'CLOSED'"
              link
              type="danger"
              @click="closeRoom(row)"
            >强制关闭</el-button>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="load"
          @size-change="handleSizeChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 房间管理页，支持状态筛选与强制关闭房间
 */
import { onMounted, onUnmounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { adminApi } from '../api/admin';
import { formatDateTime } from '../utils/format';

/** 房间列表自动刷新间隔（毫秒），保证小程序端操作后后台状态及时同步 */
const AUTO_REFRESH_INTERVAL = 10 * 1000;

const statusMap = {
  WAITING: { text: '等待开局', type: 'success' },
  PLAYING: { text: '计分中', type: 'warning' },
  CLOSED: { text: '已结束', type: 'info' },
};

const loading = ref(false);
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const filters = reactive({
  keyword: '',
  status: '',
});

/** 自动刷新定时器 */
let refreshTimer = null;

/** 加载房间列表，silent 为 true 时静默刷新不显示加载态 */
async function load(silent = false) {
  if (!silent) {
    loading.value = true;
  }
  try {
    const data = await adminApi.getRooms({
      page: page.value,
      pageSize: pageSize.value,
      keyword: filters.keyword.trim() || undefined,
      status: filters.status || undefined,
    });
    total.value = data.total || 0;
    list.value = (data.list || []).map((item) => {
      const statusInfo = statusMap[item.status] || { text: item.status, type: 'info' };
      return {
        ...item,
        statusText: statusInfo.text,
        statusType: statusInfo.type,
        createdText: formatDateTime(item.createdAt),
        closedText: item.closedAt ? formatDateTime(item.closedAt) : '—',
      };
    });
  } catch (error) {
    // 错误提示已由请求层统一处理
  } finally {
    if (!silent) {
      loading.value = false;
    }
  }
}

/** 页面重新可见时立即刷新一次 */
function handleVisibilityChange() {
  if (document.visibilityState === 'visible') {
    load(true);
  }
}

function handleSearch() {
  page.value = 1;
  load();
}

function handleReset() {
  filters.keyword = '';
  filters.status = '';
  page.value = 1;
  load();
}

function handleSizeChange() {
  page.value = 1;
  load();
}

/** 强制关闭房间 */
async function closeRoom(row) {
  try {
    await ElMessageBox.confirm(
      `确认强制关闭房间「${row.name}（${row.roomCode}）」？关闭后所有在房成员将自动结算。`,
      '关闭房间',
      { type: 'warning', confirmButtonText: '确认关闭', cancelButtonText: '取消' },
    );
  } catch (error) {
    return;
  }

  try {
    await adminApi.closeRoom(row.id);
    ElMessage.success('房间已关闭');
    load();
  } catch (error) {
    // 错误提示已由请求层统一处理
  }
}

onMounted(() => {
  load();
  // 定时静默刷新，保证小程序端的开局、结束操作能及时反映到后台
  refreshTimer = setInterval(() => load(true), AUTO_REFRESH_INTERVAL);
  document.addEventListener('visibilitychange', handleVisibilityChange);
});

onUnmounted(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
  document.removeEventListener('visibilitychange', handleVisibilityChange);
});
</script>
