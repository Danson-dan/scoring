# 计分助手

朋友聚会娱乐计分工具，包含微信小程序、NestJS 后端与 Vue3 管理后台。

> 本工具仅用于朋友聚会娱乐计分，不涉及任何金钱操作。程序内所有“转分”“加减分”等表述仅为计分操作描述，不直接操作任何个人资产、钱包。禁止将本工具用于任何违法行为，一经发现立即举报，请自觉遵守中华人民共和国法律法规。

**作者：Danson zheng　·　更新日期：2026-12-09**

## 功能概览

- **房间**：创建房间生成 6 位房间码，支持房间码、二维码、微信分享邀请朋友加入。
- **计分**：每人独立加减分（非零和），点击成员头像即可计分；支持备注与房主撤销。
- **多局制**：一个房间可进行多局，每局结束时自动归档一条对局记录。
- **分数展示**：开局后成员头像下显示本局分（大字）与房间累计分（小字）。
- **结算**：成员离开需结算；房主结束房间后全员自动结算。
- **个人中心**：总场数、胜场、胜率、累计分与历史对局记录。
- **对局记录**：查看全部明细与流水；普通用户可删除自己的记录，房主或后台可全局删除。
- **管理后台**：登录、数据概览、用户管理、房间管理、对局记录、应用配置与操作日志。

## 技术栈

| 端 | 技术 |
| --- | --- |
| 微信小程序 | 原生小程序（WXML / WXSS / JavaScript） |
| 后端服务 | NestJS 11 + TypeScript + TypeORM + MySQL 8 + JWT |
| 管理后台 | Vue3 + Vite + Element Plus + Pinia + Vue Router + Axios |

## 目录结构

```text
scoring/
├── admin/                  管理后台（Vue3 + Vite）
│   └── src/
│       ├── api/            接口封装
│       ├── layout/         后台布局
│       ├── router/         路由与登录守卫
│       ├── stores/         登录态
│       └── views/          概览、用户、房间、记录、配置、日志
├── miniapp/                微信小程序（原生）
│   ├── pages/              首页、加入、房间、记录、详情、我的、说明
│   └── utils/              请求、登录、格式化、地址配置
├── server/                 后端服务（NestJS）
│   ├── sql/schema.sql      数据库结构脚本
│   └── src/
│       ├── common/         守卫、拦截器、异常过滤、常量
│       ├── config/         环境配置
│       ├── database/       种子数据
│       ├── entities/       数据实体
│       └── modules/        auth、users、rooms、records、admin 等
├── .gitignore
└── README.md
```

## 快速开始

### 1. 环境要求

- Node.js >= 20（开发使用 Node 26）
- MySQL >= 8.0
- 微信开发者工具

### 2. 初始化数据库

```bash
mysql -u root -p < server/sql/schema.sql
```

脚本会创建 `scoring` 数据库及全部业务表。

### 3. 启动后端

```bash
cd server
cp .env.example .env
# 编辑 .env，填写数据库密码、JWT_SECRET、WX_APPID、WX_SECRET
npm install
npm run seed      # 初始化管理员与小程序文案配置
npm run start:dev
```

健康检查：`http://127.0.0.1:7320/api/health`

### 4. 运行小程序

1. 使用微信开发者工具导入 `miniapp` 目录，填入自己的小程序 AppID。
2. 本地联调需在开发者工具中关闭「合法域名校验」（项目已设置 `urlCheck: false`）。
3. 修改 `miniapp/utils/config.js` 的 `BASE_URL`：
   - 模拟器：`http://127.0.0.1:7320`
   - 真机：电脑局域网 IP（如 `http://192.168.1.10:7320`）
   - 上线：已备案的 HTTPS 域名
4. 服务端需在管理后台「应用配置」填写 `WX_APPID` / `WX_SECRET`（也可在 `.env` 中配置作为兜底），否则微信登录不可用；房间二维码优先使用微信小程序码，生成失败（如个人主体未认证）时自动降级为本地普通二维码，此时需在小程序内「扫码加入」扫描。

### 5. 运行管理后台

```bash
cd admin
npm install
npm run dev       # http://localhost:7330
```

开发环境已将 `/api` 代理到 `http://127.0.0.1:7320`。

生产构建：

```bash
npm run build     # 产物在 admin/dist
```

## 环境变量

后端配置位于 `server/.env`（由 `server/.env.example` 复制），**不要提交到仓库**。

| 变量 | 说明 | 示例 |
| --- | --- | --- |
| `PORT` | 后端监听端口 | `7320` |
| `DB_HOST` | MySQL 地址 | `127.0.0.1` |
| `DB_PORT` | MySQL 端口 | `3306` |
| `DB_USERNAME` | 数据库账号 | `root` |
| `DB_PASSWORD` | 数据库密码 | 本地自行填写 |
| `DB_DATABASE` | 数据库名 | `scoring` |
| `JWT_SECRET` | JWT 签名密钥，正式环境务必修改为随机长字符串 | `please_change_me` |
| `JWT_EXPIRES_IN` | Token 有效期 | `7d` |
| `WX_APPID` | 小程序 AppID，优先读取管理后台配置，环境变量作为兜底 | 控制台获取 |
| `WX_SECRET` | 小程序 AppSecret（密钥），优先读取管理后台配置，环境变量作为兜底 | 控制台获取 |
| `WX_QR_PAGE` | 小程序码跳转页面 | `pages/join/join` |
| `STORAGE_DIR` | 二维码等运行时文件目录 | `storage` |
| `ADMIN_INIT_PASSWORD` | `npm run seed` 创建管理员时使用的初始密码，未设置则默认 `admin123` | 部署时随机生成 |

小程序接口地址在 `miniapp/utils/config.js` 中维护，不属于密钥。

## 默认管理员

`npm run seed` 首次执行时会创建：

- 账号：`admin`
- 密码：环境变量 `ADMIN_INIT_PASSWORD`；未设置时使用默认值 `admin123`

已存在时不会覆盖。正式部署后请立即修改密码（更新 `admin_users` 表的 bcrypt 密码哈希，或后续扩展修改密码功能）。

## 接口概览

统一前缀 `/api`，除登录与公开配置外均需 `Authorization: Bearer <token>`。

| 模块 | 路径 | 说明 |
| --- | --- | --- |
| 健康检查 | `GET /health` | 服务存活检查 |
| 小程序登录 | `POST /auth/login`、`GET /auth/me` | code 换 openid 并签发用户 Token |
| 用户 | `GET/PUT /users/profile`、`GET /users/stats`、`GET /users/active-room` | 资料、统计、当前房间 |
| 公开配置 | `GET /config` | 应用名称、使用说明、免责声明 |
| 房间 | `POST /rooms`、`POST /rooms/join`、`GET /rooms/code/:code` | 建房、加入、预览 |
| 房间 | `GET /rooms/:id`、`GET /rooms/:id/logs`、`GET /rooms/:id/qrcode` | 详情、流水、二维码 |
| 计分 | `POST /rooms/:id/start-round`、`/score`、`/revoke`、`/end-round` | 开局、加减分、撤销、结束本局 |
| 结算 | `POST /rooms/:id/leave`、`/close` | 结算离开、结束房间 |
| 对局记录 | `GET /records`、`GET /records/:id`、`DELETE /records/:id`、`DELETE /records/:id/all` | 列表、详情、个人隐藏、房主全局删除 |
| 后台管理 | `/admin/*` | 登录、概览、用户、房间、记录、配置、日志 |

## 敏感信息与配置约定

- **真实配置不入库**：`.gitignore` 已忽略 `.env`、`.env.*`（保留 `.env.example`）以及 `*.pem`、`*.key`、`*.p12`、`*.pfx`。
- **AppID 与 AppSecret 区分**：小程序 AppID 是公开标识，可以出现在 `miniapp/project.config.json`；**AppSecret 属于密钥，只能放在服务端 `server/.env` 的 `WX_SECRET` 中，禁止提交**。
- **JWT 密钥**：`server/.env.example` 中仅为占位值，生产环境必须替换为随机长字符串。
- **默认管理员密码**：仅用于初始化，部署后请立即修改。
- **运行时文件**：二维码等文件写入 `server/storage/`，该目录已忽略。
- **CORS**：开发环境允许任意来源，生产环境建议在 `server/src/main.ts` 中限制为后台域名。
- **HTTPS**：小程序正式环境要求 HTTPS，并在微信公众平台配置 request、uploadFile、downloadFile 合法域名。

## 生产部署提示

1. 后端：`cd server && npm run build && npm run start:prod`（使用 PM2 等进程守护）。
2. 后台：`cd admin && npm run build`，将 `admin/dist` 交给 Nginx。
3. Nginx 参考配置：

```nginx
server {
    listen 443 ssl;
    server_name admin.example.com;

    root /var/www/scoring/admin/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:7320;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /static/ {
        proxy_pass http://127.0.0.1:7320;
    }
}
```

4. 小程序发布前，把 `miniapp/utils/config.js` 的 `BASE_URL` 改为线上 HTTPS 域名。

## 免责声明

本工具仅用于朋友聚会娱乐计分，不涉及任何金钱操作。程序内所有“转分”“加减分”等表述仅为计分操作描述，不直接操作任何个人资产、钱包。禁止将本工具用于任何违法行为，一经发现立即举报，请自觉遵守中华人民共和国法律法规。

---

本项目为私有项目，未经作者许可不得用于商业用途或二次分发。
