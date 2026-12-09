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
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light">
              {{ row.status === 1 ? '正常' : '已禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdText" label="注册时间" width="180" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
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
