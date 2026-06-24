# UniApp + Vue3 跨端聊天应用（思环）

基于 uni-app + Vue3 + Pinia + Node.js + Express + Sequelize + MySQL + Socket.IO 的跨端 IM 应用，支持 H5、公众号、App。

## 项目结构

| 目录 | 说明 |
|------|------|
| `lucky/` | uni-app 前端 |
| `luckyNode/` | Node.js 后端 |
| `static/` | README 截图 |

## 后端运行

1. 安装依赖

```bash
cd luckyNode
npm install
```

2. 配置环境变量

复制 [`luckyNode/.env.example`](luckyNode/.env.example) 为 `luckyNode/.env`，按需修改：

- `JWT_SECRET`：JWT 签名密钥（生产环境必填）
- `MAIN_URL`：服务对外地址，如 `http://localhost:3000`
- `DB_*`：MySQL 连接信息
- `CORS_ORIGINS`：允许的前端来源，逗号分隔
- `DB_SYNC`：是否启动时执行 `sequelize.sync()`，生产建议 `false`

3. 启动

```bash
node main.js
# 或
npx nodemon main.js
```

默认监听 `3000` 端口。

## 前端运行

1. 安装依赖

```bash
cd lucky
npm install
```

2. 配置 API 地址

复制 [`lucky/.env.example`](lucky/.env.example) 为 `lucky/.env`，设置：

```bash
VITE_MAIN_URL=http://localhost:3000
```

也可直接修改 [`lucky/utils/config.js`](lucky/utils/config.js) 中的 `mainUrl`。

3. 使用 HBuilderX 运行到浏览器 / 模拟器 / 真机，或按 uni-app 文档执行对应平台命令。

## 安全说明

- 登录密码当前为「前端 MD5 + 后端 bcrypt」组合，升级哈希算法需做迁移策略。
- Socket.IO 连接需携带 JWT（`auth.token`），服务端会校验用户身份。
- 生产部署请务必修改默认 `JWT_SECRET` 与数据库密码。

## 功能说明

核心功能：注册/登录、好友、私聊/群聊、朋友圈、扫码加好友等。

部分入口（如红包、转账、视频通话、第三方登录等）点击后会提示「此功能尚未开发」。

## 截图

<img src="./static/login.jpg" alt="登录" style="height: 500px;width:300px" />

<img src="./static/home.jpg" alt="首页" style="height: 500px;width:300px" />

<img src="./static/friend.jpg" alt="好友" style="height: 500px;width:300px" />

<img src="./static/privateChat.jpg" alt="私聊" style="height: 500px;width:300px" />

<img src="./static/groupChat.jpg" alt="群聊" style="height: 500px;width:300px" />

<img src="./static/apply.jpg" alt="好友申请" style="height: 500px;width:300px" />

<img src="./static/privateSpace.jpg" alt="个人空间" style="height: 500px;width:300px" />

<img src="./static/friendSpace.jpg" alt="朋友圈" style="height: 500px;width:300px" />
