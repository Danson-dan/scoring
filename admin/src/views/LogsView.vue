<!-- 后台操作日志 -->
<template>
  <div>
    <div class="page-heading">
      <div>
        <div class="page-heading-title">操作日志</div>
        <div class="page-heading-desc">记录管理员登录、用户状态调整、房间关闭与记录删除等操作</div>
      </div>
    </div>

    <div class="panel">
      <div class="filter-bar">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索操作类型或详情"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="adminId" label="管理员 ID" width="110" />
        <el-table-column prop="action" label="操作类型" width="140">
          <template #default="{ row }">
            <el-tag effect="light" type="success">{{ row.action }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="detail" label="操作详情" min-width="280" show-overflow-tooltip />
        <el-table-column prop="ip" label="IP" width="150" show-overflow-tooltip />
        <el-table-column prop="createdText" label="操作时间" width="170" />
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
 * @Description: 操作日志页，分页查看管理员后台操作记录
 */
import { onMounted, reactive, ref } from 'vue';
import { adminApi } from '../api/admin';
import { formatDateTime } from '../utils/format';

const loading = ref(false);
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const filters = reactive({
  keyword: '',
});

/** 加载日志列表 */
async function load() {
  loading.value = true;
  try {
    const data = await adminApi.getLogs({
      page: page.value,
      pageSize: pageSize.value,
      keyword: filters.keyword.trim() || undefined,
    });
    total.value = data.total || 0;
    list.value = (data.list || []).map((item) => ({
      ...item,
      createdText: formatDateTime(item.createdAt),
    }));
  } catch (error) {
    // 错误提示已由请求层统一处理
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  page.value = 1;
  load();
}

function handleReset() {
  filters.keyword = '';
  page.value = 1;
  load();
}

function handleSizeChange() {
  page.value = 1;
  load();
}

onMounted(load);
</script>
