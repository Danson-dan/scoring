<!-- 用户管理 -->
<template>
  <div>
    <div class="page-heading">
      <div>
        <div class="page-heading-title">用户管理</div>
        <div class="page-heading-desc">查看小程序用户，支持禁用与恢复</div>
      </div>
    </div>

    <div class="panel">
      <div class="filter-bar">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索昵称"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-select v-model="filters.status" placeholder="用户状态" @change="handleSearch">
          <el-option label="全部状态" value="" />
          <el-option label="正常" value="1" />
          <el-option label="已禁用" value="0" />
        </el-select>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="用户" min-width="200">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar v-if="row.avatar" :size="34" :src="row.avatar" />
              <el-avatar v-else :size="34" class="avatar-fallback">{{ row.initial }}</el-avatar>
              <span>{{ row.nickname || '微信用户' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="设备" min-width="180">
          <template #default="{ row }">
            <div>{{ [row.deviceBrand, row.deviceModel].filter(Boolean).join(' ') || '—' }}</div>
            <div class="cell-sub">{{ row.osVersion || '—' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="所在地" width="150">
          <template #default="{ row }">{{ row.lastIpRegion || '—' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light">
              {{ row.status === 1 ? '正常' : '已禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="lastLoginText" label="最近登录" width="170" />
        <el-table-column prop="createdText" label="注册时间" width="170" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            <el-button v-if="row.status === 1" link type="danger" @click="changeStatus(row, 0)">
              禁用
            </el-button>
            <el-button v-else link type="primary" @click="changeStatus(row, 1)">启用</el-button>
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

    <!-- 用户详情弹窗：展示设备、登录与归属地信息 -->
    <el-dialog v-model="detailVisible" title="用户详情" width="600px">
      <template v-if="activeUser">
        <div class="detail-user">
          <el-avatar v-if="activeUser.avatar" :size="44" :src="activeUser.avatar" />
          <el-avatar v-else :size="44" class="avatar-fallback">{{ activeUser.initial }}</el-avatar>
          <div>
            <div class="detail-name">{{ activeUser.nickname || '微信用户' }}</div>
            <div class="detail-sub">用户 ID：{{ activeUser.id }}</div>
          </div>
        </div>

        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="手机品牌">{{ activeUser.deviceBrand || '—' }}</el-descriptions-item>
          <el-descriptions-item label="手机型号">{{ activeUser.deviceModel || '—' }}</el-descriptions-item>
          <el-descriptions-item label="客户端平台">{{ activeUser.devicePlatform || '—' }}</el-descriptions-item>
          <el-descriptions-item label="系统版本">{{ activeUser.osVersion || '—' }}</el-descriptions-item>
          <el-descriptions-item label="微信版本">{{ activeUser.wxVersion || '—' }}</el-descriptions-item>
          <el-descriptions-item label="基础库版本">{{ activeUser.sdkVersion || '—' }}</el-descriptions-item>
          <el-descriptions-item label="屏幕尺寸">{{ activeUser.screenInfo || '—' }}</el-descriptions-item>
          <el-descriptions-item label="网络类型">{{ activeUser.networkType || '—' }}</el-descriptions-item>
          <el-descriptions-item label="系统语言">{{ activeUser.language || '—' }}</el-descriptions-item>
          <el-descriptions-item label="设备标识">{{ activeUser.deviceId || '—' }}</el-descriptions-item>
          <el-descriptions-item label="最近登录 IP">{{ activeUser.lastLoginIp || '—' }}</el-descriptions-item>
          <el-descriptions-item label="IP 归属地">{{ activeUser.lastIpRegion || '—' }}</el-descriptions-item>
          <el-descriptions-item label="最近登录时间">{{ activeUser.lastLoginText }}</el-descriptions-item>
          <el-descriptions-item label="登录次数">{{ activeUser.loginCount || 0 }}</el-descriptions-item>
          <el-descriptions-item label="注册时间">{{ activeUser.createdText }}</el-descriptions-item>
        </el-descriptions>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 用户管理页，支持昵称/状态筛选与启用禁用
 */
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { adminApi } from '../api/admin';
import { formatDateTime, initialOf } from '../utils/format';

const loading = ref(false);
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const filters = reactive({
  keyword: '',
  status: '',
});

/** 用户详情弹窗状态 */
const detailVisible = ref(false);
const activeUser = ref(null);

/** 打开用户详情弹窗 */
function openDetail(row) {
  activeUser.value = row;
  detailVisible.value = true;
}

/** 加载用户列表 */
async function load() {
  loading.value = true;
  try {
    const data = await adminApi.getUsers({
      page: page.value,
      pageSize: pageSize.value,
      keyword: filters.keyword.trim() || undefined,
      status: filters.status || undefined,
    });
    total.value = data.total || 0;
    list.value = (data.list || []).map((item) => ({
      ...item,
      initial: initialOf(item.nickname),
      createdText: formatDateTime(item.createdAt),
      lastLoginText: item.lastLoginAt ? formatDateTime(item.lastLoginAt) : '—',
    }));
  } catch (error) {
    // 错误提示已由请求层统一处理
  } finally {
    loading.value = false;
  }
}

/** 查询第一页 */
function handleSearch() {
  page.value = 1;
  load();
}

/** 重置筛选条件 */
function handleReset() {
  filters.keyword = '';
  filters.status = '';
  page.value = 1;
  load();
}

/** 切换每页条数 */
function handleSizeChange() {
  page.value = 1;
  load();
}

/** 启用/禁用用户 */
async function changeStatus(row, status) {
  const actionText = status === 1 ? '启用' : '禁用';
  try {
    await ElMessageBox.confirm(
      `确认${actionText}用户「${row.nickname || '微信用户'}」？`,
      `${actionText}用户`,
      { type: 'warning', confirmButtonText: actionText, cancelButtonText: '取消' },
    );
  } catch (error) {
    return;
  }

  try {
    await adminApi.updateUserStatus(row.id, status);
    ElMessage.success(`已${actionText}`);
    load();
  } catch (error) {
    // 错误提示已由请求层统一处理
  }
}

onMounted(load);
</script>

<style scoped>
.cell-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-muted);
}

.detail-user {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.detail-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-main);
}

.detail-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-muted);
}
</style>
