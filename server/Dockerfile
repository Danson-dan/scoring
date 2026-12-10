# @Author: Danson zheng
# @Date: 2026-12-10
# @Description: 计分助手后端镜像构建，多阶段构建（先编译 TypeScript，再生成仅含运行时依赖的镜像）

FROM node:22-bookworm-slim AS builder

WORKDIR /app
COPY package*.json ./
RUN npm config set registry https://registry.npmmirror.com && npm ci
COPY . .
RUN npm run build

FROM node:22-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm config set registry https://registry.npmmirror.com \
  && npm ci --omit=dev \
  && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public

EXPOSE 7320
CMD ["node", "dist/main.js"]
