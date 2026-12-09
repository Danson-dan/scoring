/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: Vite 配置，开发环境将 /api 代理到后端 7320 端口
 */
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 7330,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:7320',
        changeOrigin: true,
      },
      '/static': {
        target: 'http://127.0.0.1:7320',
        changeOrigin: true,
      },
    },
  },
});
