# Agent.md — 主应用:AI 几何画板 SaaS(Cloudflare Workers 版)

> AI 编码助手上下文文档。按本文档操作即可立即上手,无需重新调研。

## 一句话概述

用户系统(三种登录+积分+管理后台)+ AI 几何画板 SaaS,部署在 Cloudflare Workers(OpenNext)。用户注册/登录后获得积分,用积分在画板上让 AI 作图,支持导出 .ggb/TikZ/SVG/PNG。

## 部署平台

**Cloudflare Workers**(经 @opennextjs/cloudflare 适配器)
- 线上:`https://geogebra.348349.xyz`
- 自定义域名:`348349.xyz`(zone 托管在 Cloudflare)
- 数据库:Cloudflare D1(`geometry-board-db`,id=`f58de5ef-9e55-4da5-89e2-5dd36f4cd8d3`)

## 技术栈(版本锁定,勿随意升级)

| 层 | 技术 | 版本 | 锁定原因 |
|---|---|---|---|
| 前端 | Next.js 15(App Router)+ React 19 | 15.5.2 / 19.3.1 | @opennextjs 上限 15.5.2,Next 16 不支持 |
| 样式 | TailwindCSS 3.4 + shadcn 设计令牌 | 3.4.1 | `darkMode: ["class"]` |
| 认证 | NextAuth v5 beta(Auth.js) | 5.0.0-beta.32 | JWT 会话,三种登录 |
| 数据库 | Cloudflare D1 + Drizzle ORM | 0.45.4 | SQLite 方言,7 张表 |
| AI 推理 | DeepSeek API(deepseek-flash,带视觉) | — | 浏览器内工具循环 |
| 画板 | GeoGebra 5.0 web3d(本地内嵌 50MB) | — | `public/geogebra/` |
| 部署 | @opennextjs/cloudflare + Wrangler | — | Workers + 静态资产 |
| 包管理 | Bun | — | `bun.lock` |

## ⚠️ 版本锁定(违反会坏)

- **wrangler 锁定 4.172.0**:≥4.173 要求 Node ≥22.19,本机 Node 22.18。升级 Node 后可解除
- **Next 锁定 15.5.2**:@opennextjs/cloudflare 1.13.16 的 peer 范围上限,Next 16 不支持
- **React 19.3**:@cloudflare/ai-chat(仅 EdgeOne 版使用)要求 React ≥19

## 架构概览

```
主应用 Worker(geogebra.348349.xyz)     ← 用户看到的一切
  ├─ 落地页(营销)/ 登录注册(Turnstile)/ 设置 / 管理后台 / 作品库
  ├─ /draw 画板页(auth 门禁 → LoginCard 或 DrawWorkspace)
  ├─ D1:7 张表(users/accounts/sessions/verificationTokens/authenticators/drawings/points_ledger)

Agent Worker(agent-cf-stack.348349.xyz)【独立部署】
  ├─ ChatAgent(AIChatAgent)每用户独立 DO 实例
  ├─ HMAC 身份桥:shared/agent-token.ts(主应用签发→Agent 验签)
  └─ 消息持久化在 DO 内部 SQLite(非 D1)
    两端通过 HMAC Cookie(gb_token)共享身份
    两端 AUTH_SECRET 必须完全相同
```

## 关键设计约定(改代码前必读)

1. **NextAuth 惰性初始化**(src/server/auth.ts):不能在模块顶层创建(需请求上下文);用 `instance()` 惰性单例。
2. **getDb() 惰性**(src/server/db/index.ts):同理,`DB_DRIVER` 环境变量切换 d1/libsql。
3. **force-dynamic**:所有调用 auth()/getDb() 的页面必须 `export const dynamic = "force-dynamic"`。
4. **HMAC 身份桥**(shared/agent-token.ts):主应用签发 → Agent 验签;两端 `AUTH_SECRET` 必须相同。
5. **积分原子性**:通过 PG RPC(`grant_once`/`spend_points`)实现,不用应用层先查后改。
6. **edge runtime 已移除**:OpenNext 后所有路由默认 Node.js 兼容运行时。
7. **credentials 仅支持 JWT**:NextAuth credentials + database sessions 不兼容,已切 JWT。

## 开发与部署

```bash
# 本地开发
NODE_OPTIONS="--max-old-space-size=2048" bun run dev

# 构建生产包
NODE_OPTIONS="--max-old-space-size=2048" bun run build

# 部署到 Cloudflare Workers
bun run deploy    # opennextjs-cloudflare build && opennextjs-cloudflare deploy
```

⚠️ **构建前必须杀掉所有 `next dev` 进程**——并发写 `.next` 会导致构建静默假死。

### 环境变量(.env.local 本地 / wrangler.jsonc vars + secrets 生产)

| 变量 | 用途 |
|---|---|
| `AUTH_SECRET` | JWT 签名(与 agent-worker 共享值) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | GitHub OAuth |
| `DEEPSEEK_API_KEY` | AI 推理 |
| `AGENT_URL` | Agent Worker 地址(本地 `http://localhost:8787`) |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET` | 可选,人机验证 |
| `ADMIN_EMAILS` | 管理员白名单 |

---

## 常见操作

| 操作 | 命令 |
|---|---|
| 新增数据库表 | 改 `schema.ts` → `bun run db:generate` → `wrangler d1 execute` |
| 新增 API 路由 | `src/app/api/xxx/route.ts` |
| 新增页面 | `src/app/xxx/page.tsx` |
| 修改 AI 模型 | `agent-worker/wrangler.jsonc` 的 `vars.MODEL` |
| 查看线上日志 | `bunx wrangler tail` |
| 管理后台 | `/#/admin`(需 ADMIN_EMAILS 白名单) |

---

## 已知限制与勿改区域

- **`shared/agent-token.ts`**:双端共用,改动后必须同时更新主应用和 agent-worker
- **`agent-worker/wrangler.jsonc` 的 `new_sqlite_classes`**:免费计划仅支持 SQLite 后端 DO
- **`ALLOW_DEV_AUTH`**:仅限本地 `.dev.vars`,生产环境绝不设置
- **`.dev.vars` / `.env.local`**:已在 .gitignore,绝不提交
- **`shared/agent-token.ts` 的 HMAC 格式变更**:会导致所有已登录会话失效
- **`points_ledger` 的 `points_earn_unique` 部分唯一索引**:防止重复领取,勿删

---

## 功能完成度

| 功能 | 状态 |
|---|---|
| 三种登录(Google/GitHub/邮箱密码) | ✅ |
| Turnstile 人机验证 | ✅(配置后自动启用) |
| 邮箱验证码注册 | ✅ |
| 忘记密码 | ✅ |
| 画板 AI 作图(deepseek-flash) | ✅ |
| 作品持久化 + 作品库 | ✅ |
| 积分系统(注册/每日/作图消耗) | ✅ |
| 管理后台(统计/用户/积分规则/调整) | ✅ |
| 个人设置(昵称/头像/密码) | ✅ |
| 导出全家桶(.ggb/TikZ/SVG/PNG) | ✅ |
| 图片读题(deepseek-flash 视觉) | ✅ |
| 邮箱验证 / 忘记密码(邮件模板) | ✅ |
| 支付充值 | ❌ 未做 |
| 邀请裂变 | ❌ 未做 |
| 用户协议/隐私政策 | ❌ 未做 |
| 多语言 | ❌ 仅中文 |
