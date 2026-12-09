<!-- 应用配置 -->
<template>
  <div>
    <div class="page-heading">
      <div>
        <div class="page-heading-title">应用配置</div>
        <div class="page-heading-desc">维护微信小程序凭据与应用文案，保存后立即生效</div>
      </div>
      <el-button :loading="loading" @click="load">刷新配置</el-button>
    </div>

    <div v-loading="loading" class="config-list">
      <!-- 微信小程序配置 -->
      <div class="panel">
        <div class="config-head">
          <div class="config-title">微信小程序</div>
          <div class="config-key">wx_appid / wx_app_secret</div>
        </div>
        <div class="config-remark">
          用于小程序登录与房间二维码；AppSecret 保存后不会回显，留空表示不修改。
          <el-tag
            class="wechat-tag"
            :type="wechat.secretConfigured ? 'success' : 'info'"
            size="small"
          >
            {{ wechat.secretConfigured ? 'AppSecret 已配置' : 'AppSecret 未配置' }}
          </el-tag>
        </div>

        <div class="wechat-field">
          <div class="wechat-label">AppID</div>
          <el-input v-model="wechat.appid" placeholder="请输入小程序 AppID" clearable />
        </div>
        <div class="wechat-field">
          <div class="wechat-label">AppSecret</div>
          <el-input
            v-model="wechat.secret"
            type="password"
            show-password
            :placeholder="wechat.secretConfigured ? '已配置，留空表示不修改' : '请输入小程序 AppSecret'"
          />
        </div>

        <div class="config-footer">
          <span class="config-time">保存后立即生效，无需重启服务</span>
          <el-button type="primary" :loading="savingWechat" @click="saveWechat">
            保存微信配置
          </el-button>
        </div>
      </div>

      <!-- 文案配置 -->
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
 * @Description: 应用配置页，维护微信小程序凭据、应用名称、使用说明与免责声明
 */
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { adminApi } from '../api/admin';
import { formatDateTime } from '../utils/format';

const labelMap = {
  app_name: '应用名称',
  usage_text: '使用说明',
  disclaimer_text: '免责声明',
  wx_appid: '小程序 AppID',
  wx_app_secret: '小程序 AppSecret',
};

const loading = ref(false);
const savingKey = ref('');
const savingWechat = ref(false);
const drafts = ref([]);
/** 微信配置草稿，AppSecret 只保存不回显 */
const wechat = reactive({
  appid: '',
  secret: '',
  secretConfigured: false,
});

/** 配置键转中文标题 */
function configLabel(key) {
  return labelMap[key] || key;
}

/** 加载配置列表 */
async function load() {
  loading.value = true;
  try {
    const data = await adminApi.getConfigs();
    const list = data || [];
    const appidItem = list.find((item) => item.configKey === 'wx_appid');
    const secretItem = list.find((item) => item.configKey === 'wx_app_secret');

    wechat.appid = appidItem?.configValue || '';
    wechat.secret = '';
    wechat.secretConfigured = Boolean(secretItem?.secretConfigured);

    drafts.value = list
      .filter((item) => item.configKey !== 'wx_appid' && item.configKey !== 'wx_app_secret')
      .map((item) => ({
        ...item,
        editValue: item.configValue,
      }));
  } catch (error) {
    // 错误提示已由请求层统一处理
  } finally {
    loading.value = false;
  }
}

/** 保存微信配置，AppSecret 留空时只更新 AppID */
async function saveWechat() {
  const appid = wechat.appid.trim();
  if (!appid) {
    ElMessage.warning('请输入小程序 AppID');
    return;
  }

  savingWechat.value = true;
  try {
    await adminApi.updateConfig('wx_appid', {
      value: appid,
      remark: '小程序 AppID，可在管理后台修改',
    });

    const secret = wechat.secret.trim();
    if (secret) {
      await adminApi.updateConfig('wx_app_secret', {
        value: secret,
        remark: '小程序 AppSecret，可在管理后台修改',
      });
    }

    ElMessage.success(secret ? '微信配置已保存' : 'AppID 已保存');
    await load();
  } catch (error) {
    // 错误提示已由请求层统一处理
  } finally {
    savingWechat.value = false;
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

<style scoped>
.wechat-field {
  margin-top: 16px;
}

.wechat-label {
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--el-text-color-regular, #606266);
}

.wechat-tag {
  margin-left: 8px;
}
</style>
