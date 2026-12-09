<!-- 管理员登录页 -->
<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-brand">
        <div class="login-logo">计</div>
        <div>
          <div class="login-title">计分助手</div>
          <div class="login-sub">管理后台</div>
        </div>
      </div>

      <div class="login-heading">管理员登录</div>
      <div class="login-desc">请使用后台管理员账号登录，管理用户、房间与对局记录</div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="login-form"
        @keyup.enter="submit"
      >
        <el-form-item label="账号" prop="username">
          <el-input v-model="form.username" placeholder="请输入管理员账号" size="large" clearable />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入登录密码"
            size="large"
            show-password
          />
        </el-form-item>
        <el-button type="primary" size="large" class="login-btn" :loading="loading" @click="submit">
          登录
        </el-button>
      </el-form>

      <div class="login-footer">仅用于计分助手运营管理</div>
    </div>
  </div>
</template>

<script setup>
/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 管理员登录页，登录成功后保存 Token 并跳转后台
 */
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { adminApi } from '../api/admin';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const formRef = ref(null);
const loading = ref(false);
const form = reactive({
  username: '',
  password: '',
});

const rules = {
  username: [{ required: true, message: '请输入管理员账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入登录密码', trigger: 'blur' }],
};

/** 提交登录 */
async function submit() {
  if (!formRef.value || loading.value) {
    return;
  }

  await formRef.value.validate(async (valid) => {
    if (!valid) {
      return;
    }

    loading.value = true;
    try {
      const data = await adminApi.login({
        username: form.username.trim(),
        password: form.password,
      });
      auth.setLogin(data);
      ElMessage.success('登录成功');
      const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard';
      router.replace(redirect);
    } catch (error) {
      // 错误提示已由请求层统一处理
    } finally {
      loading.value = false;
    }
  });
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: radial-gradient(circle at 15% 20%, #e8f5ee 0%, #f4f7f5 45%, #eef4f0 100%);
}

.login-card {
  width: 420px;
  max-width: 100%;
  background: #ffffff;
  border-radius: 20px;
  padding: 36px 36px 28px;
  box-shadow: 0 18px 60px rgba(21, 36, 28, 0.1);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.login-logo {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: var(--brand);
  color: #ffffff;
  font-size: 22px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-main);
  line-height: 1.2;
}

.login-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-muted);
}

.login-heading {
  margin-top: 30px;
  font-size: 22px;
  font-weight: 700;
  color: var(--text-main);
}

.login-desc {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-muted);
}

.login-form {
  margin-top: 24px;
}

.login-btn {
  width: 100%;
  margin-top: 6px;
  border-radius: 10px;
}

.login-footer {
  margin-top: 24px;
  text-align: center;
  font-size: 12px;
  color: #aab8b0;
}
</style>
