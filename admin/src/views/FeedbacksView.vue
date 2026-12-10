<!-- 意见反馈 -->
<template>
  <div>
    <div class="page-heading">
      <div>
        <div class="page-heading-title">意见反馈</div>
        <div class="page-heading-desc">查看小程序用户提交的意见建议，回复后用户可在小程序内看到</div>
      </div>
    </div>

    <div class="panel">
      <div class="filter-bar">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索反馈内容或用户昵称"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-select v-model="filters.status" placeholder="处理状态" @change="handleSearch">
          <el-option label="全部状态" value="" />
          <el-option label="待处理" value="PENDING" />
          <el-option label="已回复" value="REPLIED" />
        </el-select>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="用户" min-width="180">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar v-if="row.avatar" :size="34" :src="row.avatar" />
              <el-avatar v-else :size="34" class="avatar-fallback">{{ initialOf(row.nickname) }}</el-avatar>
              <span>{{ row.nickname }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="反馈内容" min-width="260" show-overflow-tooltip />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 'REPLIED' ? 'success' : 'warning'" effect="light">
              {{ row.status === 'REPLIED' ? '已回复' : '待处理' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reply" label="管理员回复" min-width="240" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.reply">{{ row.reply }}</span>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdText" label="提交时间" width="170" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openReply(row)">
              {{ row.status === 'REPLIED' ? '修改回复' : '回复' }}
            </el-button>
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

    <!-- 回复弹窗 -->
    <el-dialog v-model="replyVisible" title="回复意见反馈" width="520px" destroy-on-close>
      <div v-if="activeFeedback" class="reply-dialog">
        <div class="reply-label">用户反馈</div>
        <div class="reply-origin">{{ activeFeedback.content }}</div>
        <div class="reply-label">回复内容</div>
        <el-input
          v-model="replyContent"
          type="textarea"
          :rows="5"
          maxlength="500"
          show-word-limit
          placeholder="请输入回复内容，用户可在小程序「意见反馈」中看到"
        />
      </div>
      <template #footer>
        <el-button @click="replyVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitReply">提交回复</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
/**
 * @Author: Danson zheng
 * @Date: 2026-12-10
 * @Description: 意见反馈页，分页查看用户反馈并回复，回复内容对用户可见
 */
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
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

/** 回复弹窗状态 */
const replyVisible = ref(false);
const submitting = ref(false);
const activeFeedback = ref(null);
const replyContent = ref('');

/** 加载反馈列表 */
async function load() {
  loading.value = true;
  try {
    const data = await adminApi.getFeedbacks({
      page: page.value,
      pageSize: pageSize.value,
      keyword: filters.keyword.trim() || undefined,
      status: filters.status || undefined,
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
  filters.status = '';
  page.value = 1;
  load();
}

function handleSizeChange() {
  page.value = 1;
  load();
}

/** 打开回复弹窗 */
function openReply(row) {
  activeFeedback.value = row;
  replyContent.value = row.reply || '';
  replyVisible.value = true;
}

/** 提交回复 */
async function submitReply() {
  const content = replyContent.value.trim();
  if (!content) {
    ElMessage.warning('请输入回复内容');
    return;
  }
  if (submitting.value) {
    return;
  }

  submitting.value = true;
  try {
    await adminApi.replyFeedback(activeFeedback.value.id, { reply: content });
    ElMessage.success('回复成功');
    replyVisible.value = false;
    load();
  } catch (error) {
    // 错误提示已由请求层统一处理
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.reply-dialog {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.reply-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.reply-origin {
  padding: 12px 14px;
  margin-bottom: 8px;
  border-radius: 10px;
  background: #f7faf8;
  border: 1px solid var(--border-soft);
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-main);
  white-space: pre-wrap;
  word-break: break-all;
}

.text-muted {
  color: var(--text-muted);
}
</style>
