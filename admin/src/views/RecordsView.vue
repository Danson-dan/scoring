<!-- 对局记录管理 -->
<template>
  <div>
    <div class="page-heading">
      <div>
        <div class="page-heading-title">对局记录</div>
        <div class="page-heading-desc">查看全部对局记录，支持软删除</div>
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
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="房间" min-width="190">
          <template #default="{ row }">
            <div class="room-cell">
              <span class="text-brand">{{ row.roomCode }}</span>
              <span class="room-name">{{ row.roomName }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="ownerNickname" label="房主" width="130" show-overflow-tooltip />
        <el-table-column prop="memberCount" label="参与人数" width="100" />
        <el-table-column label="对局时间" width="230">
          <template #default="{ row }">
            <div class="time-cell">
              <div>{{ row.startedText }}</div>
              <div class="time-end">至 {{ row.endedText }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.deleted ? 'info' : 'success'" effect="light">
              {{ row.deleted ? '已删除' : '正常' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button v-if="!row.deleted" link type="danger" @click="removeRecord(row)">删除</el-button>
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
 * @Description: 对局记录管理页，支持搜索与软删除
 */
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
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

/** 加载对局记录 */
async function load() {
  loading.value = true;
  try {
    const data = await adminApi.getRecords({
      page: page.value,
      pageSize: pageSize.value,
      keyword: filters.keyword.trim() || undefined,
    });
    total.value = data.total || 0;
    list.value = (data.list || []).map((item) => ({
      ...item,
      startedText: formatDateTime(item.startedAt),
      endedText: formatDateTime(item.endedAt),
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

/** 删除对局记录 */
async function removeRecord(row) {
  try {
    await ElMessageBox.confirm(
      `确认删除房间「${row.roomName}（${row.roomCode}）」的对局记录？删除后所有参与者将无法查看。`,
      '删除对局记录',
      { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' },
    );
  } catch (error) {
    return;
  }

  try {
    await adminApi.deleteRecord(row.id);
    ElMessage.success('记录已删除');
    load();
  } catch (error) {
    // 错误提示已由请求层统一处理
  }
}

onMounted(load);
</script>

<style scoped>
.room-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.room-name {
  color: var(--text-main);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.time-cell {
  font-size: 13px;
  color: var(--text-main);
}

.time-end {
  color: var(--text-muted);
  margin-top: 2px;
}
</style>
