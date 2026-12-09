<!-- 应用配置 -->
<template>
  <div>
    <div class="page-heading">
      <div>
        <div class="page-heading-title">应用配置</div>
        <div class="page-heading-desc">修改后同步展示在小程序首页与使用说明页</div>
      </div>
      <el-button :loading="loading" @click="load">刷新配置</el-button>
    </div>

    <div v-loading="loading" class="config-list">
      <div v-for="item in drafts" :key="item.configKey" class="panel">
        <div class="config-head">
          <div class="config-title">{{ configLabel(item.configKey) }}</div>
          <div class="config-key">{{ item.configKey }}</div>
        </div>
        <div class="config-remark">{{ item.remark || '暂无说明' }}</div>
        <el-input
          v-model="item.editValue"
          type="textarea"
          :rows="item.configKey === 'app_name' ? 2 : 6"
          resize="vertical"
          placeholder="请输入配置内容"
        />
        <div class="config-footer">
          <span class="config-time">最近更新：{{ formatDateTime(item.updatedAt) }}</span>
          <el-button type="primary" :loading="savingKey === item.configKey" @click="save(item)">
            保存
          </el-button>
        </div>
      </div>

      <div v-if="!loading && !drafts.length" class="panel text-muted">暂无配置项</div>
    </div>
  </div>
</template>

<script setup>
/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 应用配置页，维护应用名称、使用说明与免责声明
 */
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { adminApi } from '../api/admin';
import { formatDateTime } from '../utils/format';

const labelMap = {
  app_name: '应用名称',
  usage_text: '使用说明',
  disclaimer_text: '免责声明',
};

const loading = ref(false);
const savingKey = ref('');
const drafts = ref([]);

/** 配置键转中文标题 */
function configLabel(key) {
  return labelMap[key] || key;
}

/** 加载配置列表 */
async function load() {
  loading.value = true;
  try {
    const data = await adminApi.getConfigs();
    drafts.value = (data || []).map((item) => ({
      ...item,
      editValue: item.configValue,
    }));
  } catch (error) {
    // 错误提示已由请求层统一处理
  } finally {
    loading.value = false;
  }
}

/** 保存单个配置 */
async function save(item) {
  if (!item.editValue.trim()) {
    ElMessage.warning('配置内容不能为空');
    return;
  }

  savingKey.value = item.configKey;
  try {
    await adminApi.updateConfig(item.configKey, {
      value: item.editValue,
      remark: item.remark,
    });
    ElMessage.success('配置已保存');
    await load();
  } catch (error) {
    // 错误提示已由请求层统一处理
  } finally {
    savingKey.value = '';
  }
}

onMounted(load);
</script>
