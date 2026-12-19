# 🚀 Cloudflare SaaS Stack(全栈模板 + AI Agent)

**_在 Cloudflare 上构建、部署可扩展的 SaaS 产品 + 个人 AI Agent,全链路可运行在免费计划。_**

这是一个"电池全含"的全栈启动模板:Next.js(App Router)前端 + Cloudflare Pages 托管 + D1 数据库 + Google OAuth 登录,并集成了 **Cloudflare Agents SDK 聊天 Agent**——每个登录用户自动拥有一个**持久化、带记忆、可多轮工具调用**的个人 AI Agent。

> 本仓库在官方模板 [Dhravya/cloudflare-saas-stack](https://github.com/Dhravya/cloudflare-saas-stack) 基础上完成了大幅升级与 Agent 整合:
> - ⬆️ Next.js 14 → **15.5.2**、React 18 → **19.3**、next-auth beta.32、Drizzle 0.45、wrangler 4.172
> - 🤖 新增独立 **Agent Worker**(Workers + Durable Objects SQLite + Workers AI)
> - 🔐 跨域安全身份桥(HMAC-SHA256 短时令牌)
> - 💰 全链路零成本方案(SQLite 后端 DO + Workers AI 免费额度)

---

## 目录

- [架构总览](#架构总览)
- [功能特性](#功能特性)
- [快速开始](#快速开始)
- [环境变量一览](#环境变量一览)
- [数据库管理](#数据库管理)
- [Agent Worker 详解](#agent-worker-详解)
- [部署上线](#部署上线)
- [免费额度与成本](#免费额度与成本)
- [常用命令](#常用命令)
- [目录结构](#目录结构)
- [常见问题](#常见问题)

---

## 架构总览

```
┌─ Pages 应用(main 应用)──────────────┐      ┌─ Agent Worker(agent-worker/)────────┐
│ Next.js 15.5.2 + React 19(edge)     │      │ Workers + Durable Objects(SQLite)   │
│ ├─ 首页 / 登录 / 登出(NextAuth)      │      │ ├─ ChatAgent extends AIChatAgent     │
│ ├─ /chat 页面(edge SSR)              │      │ │   ├─ Workers AI(llama-4-scout)     │
│ │   auth() → 签发 HMAC token ────────┼─WS──→│ │   ├─ 服务端工具(天气)              │
│ │   (token 经 query 传 WebSocket)    │ CORS │ │   ├─ 客户端工具(读浏览器时区)      │
│ └─ D1:用户 / 会话 / OAuth 账户       │      │ │   └─ 审批工具(大数字计算)          │
└──────────────────────────────────────┘      │ ├─ HMAC 验签(拒绝伪造/过期/冒用)    │
        共享 AUTH_SECRET(HMAC 密钥)          │ └─ 消息持久化在 DO SQLite,断线恢复    │
                                              └──────────────────────────────────────┘
```

**为什么是独立 Worker?** Cloudflare Pages 不能定义 Durable Object 类,而 Agents SDK 的全部能力(持久会话、WebSocket、hibernate、调度)都构建在 DO 之上。独立 Worker 改动最小,主应用完全不受影响。

**身份如何跨域打通?** NextAuth 的 cookie 无法发给另一个域名(workers.dev)。因此 `/chat` 服务端组件用共享的 `AUTH_SECRET` 对 `userId + 过期时间` 做 HMAC-SHA256 签名,令牌经 query 传给 `useAgent`;Worker 在 WebSocket 握手**之前**通过 `routeAgentRequest` 的 `onBeforeRequest`/`onBeforeConnect` 钩子验签,并强制令牌中的 userId 与请求的 Agent 实例名一致。核心实现在 [`shared/agent-token.ts`](shared/agent-token.ts),双端共用同一份代码。

---

## 功能特性

**主应用**
- ✅ Next.js 15 App Router,全站 edge runtime
- ✅ Google OAuth 登录(NextAuth v5 + Drizzle 适配器,数据落 D1)
- ✅ TailwindCSS + Shadcn UI 组件
- ✅ 无闪烁明暗主题(服务端组件友好)
- ✅ D1 数据库直查演示(首页实时用户数)

**AI Agent**
- ✅ 流式聊天响应(Workers AI,免 API key)
- ✅ 对话历史持久化在 Durable Object SQLite,重启/断线不丢
- ✅ 三类工具示范:服务端自动执行 / 客户端执行 / 人工审批(human-in-the-loop)
- ✅ 每用户一个独立 Agent 实例(userId 作为实例名)
- ✅ 流式断线可恢复、空闲时 DO 自动休眠省资源

---

## 快速开始

### 前置条件

- [Bun](https://bun.sh) ≥ 1.1、Node.js ≥ 22.12(wrangler 4.172 要求)
- Cloudflare 账户,并完成 `bunx wrangler login`
- 一个 D1 数据库(见下方初始化)
- Google OAuth 凭据(见下方指引)

### 1. 安装依赖

```bash
bun install          # 主应用
cd agent-worker && bun install && cd ..   # Agent Worker
```

### 2. 配置本地密钥

根目录创建 `.dev.vars`(被 gitignore,不会提交):

```ini
AUTH_SECRET=<openssl rand -base64 32 生成>
AUTH_GOOGLE_ID=<你的 Google Client ID>
AUTH_GOOGLE_SECRET=<你的 Google Client Secret>
```

`agent-worker/.dev.vars`(本地开发可加旁路,**生产严禁**):

```ini
AUTH_SECRET=<与上面完全相同的值>
ALLOW_DEV_AUTH=1
```

根目录创建 `.env.local`(本地 dev 时告诉前端 Agent Worker 地址):

```ini
AGENT_URL=http://localhost:8787
```

### 3. 初始化数据库并启动

```bash
bun run dev                # 先跑一次 next dev,让 wrangler 生成本地 D1 的 sqlite 文件
# Ctrl+C 停止
bun run db:migrate:dev     # 对本地 D1 执行迁移(5 张认证表)
bun run dev                # 再次启动,打开 http://localhost:3000
```

### 4. 启动 Agent Worker(另开一个终端)

```bash
cd agent-worker
bun run dev                # http://localhost:8787
```

浏览器访问 `http://localhost:3000` → Google 登录 → 首页点 **AI Chat →** 即可对话。
试这些 prompt:`What's the weather in Paris?`(服务端工具)/ `What timezone am I in?`(客户端工具)/ `What is 5000 times 3?`(触发审批)。

---

## 环境变量一览

| 位置 | 变量 | 用途 | 必需 |
|---|---|---|---|
| 根 `.dev.vars`(本地) | `AUTH_SECRET` | NextAuth 会话签名 + HMAC 令牌密钥 | ✅ |
| 根 `.dev.vars`(本地) | `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth | ✅ |
| 根 `.env.local`(本地) | `AGENT_URL` | Agent Worker 地址(`http://localhost:8787`) | ✅ |
| `agent-worker/.dev.vars`(本地) | `AUTH_SECRET` | 与根目录相同值 | ✅ |
| `agent-worker/.dev.vars`(本地) | `ALLOW_DEV_AUTH=1` | 跳过验签(仅限本地调试) | ❌ |
| Pages 生产环境 | `AUTH_SECRET` / `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | 同本地 | ✅ |
| Pages 生产环境 | `AGENT_URL` | Agent Worker 生产地址(`https://xxx.workers.dev`) | ✅ |
| Worker 生产 secret | `AUTH_SECRET` | 与 Pages 相同值(⚠️ 必须一致,否则令牌验签失败) | ✅ |
| `agent-worker/wrangler.jsonc` | `MODEL` | Workers AI 模型名,可随时改 | 默认已配 |

### Google OAuth 配置要点

1. [console.cloud.google.com](https://console.cloud.google.com/apis/credentials) 创建 OAuth 同意屏(External)→ 创建 OAuth 客户端(Web application)
2. JavaScript origins 加 `http://localhost:3000` 和你的生产域名(如 `https://xxx.pages.dev`)
3. Redirect URIs 加 `http://localhost:3000/api/auth/callback/google` 和 `https://xxx.pages.dev/api/auth/callback/google`
4. 测试阶段在 OAuth consent screen → Audience 把你的 Gmail 加为 Test user

---

## 数据库管理

数据库为 Cloudflare D1(Serverless SQLite),schema 定义在 [`src/server/db/schema.ts`](src/server/db/schema.ts)(users / accounts / sessions / verificationTokens / authenticators 五张表)。

```bash
bun run db:generate        # schema 变更后生成迁移 SQL(drizzle/ 目录)
bun run db:migrate:dev     # 应用到本地 D1
bun run db:migrate:prod    # 应用到远程 D1(需 .env 里配 CLOUDFLARE_D1_ACCOUNT_ID / DATABASE / CLOUDFLARE_D1_API_TOKEN)
bun run db:studio:dev      # 打开 Drizzle Studio 查看本地库
```

> 也可以用 wrangler 直接对远程库执行 SQL:
> `bunx wrangler d1 execute <数据库名> --remote --file=drizzle/0000_setup.sql -y`

> ⚠️ Windows 注意事项(本仓库已修复,升级模板者留意):`drizzle.config.ts` 中本地库定位逻辑必须 ① 把路径转成 `file://` URL(libsql 不接受 `D:\` 裸路径);② 只扫描 `.wrangler/state/v3/d1` 目录并排除 `metadata.sqlite`(否则会误把迁移写进 miniflare 的缓存元数据库)。另外**修改 wrangler.toml 的 database_id 后,本地 sqlite 文件会按新 id 重新创建**,需要重新对本地库执行迁移。

---

## Agent Worker 详解

代码在 [`agent-worker/`](agent-worker/),入口 [`src/server.ts`](agent-worker/src/server.ts)。

### ChatAgent 工具集

| 工具 | 类型 | 行为 |
|---|---|---|
| `getWeather` | 服务端工具 | Worker 内自动执行(演示,可接真实天气 API) |
| `getUserTimezone` | 客户端工具 | 无 execute → 发到浏览器执行,`onToolCall` 回填结果 |
| `calculate` | 审批工具 | 数字绝对值 > 1000 时 `needsApproval` → 前端弹确认框 |

### 关键配置(agent-worker/wrangler.jsonc)

- `durable_objects` + `migrations.new_sqlite_classes`:**必须用 SQLite 后端**——这是免费计划唯一支持的 DO 存储(KV 后端需要付费计划)
- `ai` binding:Workers AI,无需任何 API key
- `vars.MODEL`:默认 `@cf/meta/llama-4-scout-17b-16e-instruct`,可换成 `@cf/zai-org/glm-4.7-flash`(更省 Neurons)

### 鉴权流程

```
/chat (edge SSR)                     agent-worker fetch()
auth() 得到 userId                      │
   │ signAgentToken(userId, AUTH_SECRET)│
   ▼                                   ▼
WS /agents/chat-agent/{userId}?token=… → onBeforeConnect:
                                          verifyAgentToken(token, AUTH_SECRET, 实例名)
                                          ✓ HMAC 匹配  ✓ 未过期(10min+60s 容差)
                                          ✓ token.userId === URL 实例名
                                       通过 → routeAgentRequest 路由到 DO 实例
```

### 安全红线

- `ALLOW_DEV_AUTH=1` **只允许出现在本地 `.dev.vars`**,生产环境绝不设置
- `AUTH_SECRET` 在 Pages 与 Worker 两处必须**完全相同**
- 令牌有效期 10 分钟,由服务端组件每次进入 /chat 时重新签发

---

## 部署上线

```bash
# ① 部署 Agent Worker(先拿到 URL)
cd agent-worker
bunx wrangler deploy                                     # → https://<name>.<subdomain>.workers.dev
echo "<你的AUTH_SECRET>" | bunx wrangler secret put AUTH_SECRET

# ② 创建 D1 并迁移(若还没有)
bunx wrangler d1 create cloudflare-saas-stack-db          # 记下 database_id 填入根 wrangler.toml
bunx wrangler d1 execute cloudflare-saas-stack-db --remote --file=drizzle/0000_setup.sql -y

# ③ 创建 Pages 项目并设置环境变量
bunx wrangler pages project create cloudflare-saas-stack --production-branch main
echo "<AUTH_SECRET>"      | bunx wrangler pages secret put AUTH_SECRET --project-name cloudflare-saas-stack
echo "<Worker生产URL>"     | bunx wrangler pages secret put AGENT_URL  --project-name cloudflare-saas-stack
echo "<GOOGLE_ID>"        | bunx wrangler pages secret put AUTH_GOOGLE_ID     --project-name cloudflare-saas-stack
echo "<GOOGLE_SECRET>"    | bunx wrangler pages secret put AUTH_GOOGLE_SECRET --project-name cloudflare-saas-stack

# ④ 构建并部署 Pages
bun run pages:build
bunx wrangler pages deploy                                # 用根 wrangler.toml 的项目名与 D1 绑定
```

部署顺序很重要:**Agent Worker 先上**(拿到 URL)→ Pages 后上(`AGENT_URL` 指向它)。
别忘了在 Google 控制台补上生产域名的 origins / redirect URIs。

---

## 免费额度与成本

| 组件 | 免费额度 | 说明 |
|---|---|---|
| Pages 静态托管 | 无限请求 | 构建次数 500/月 |
| Workers / Pages Functions | 10 万请求/天 | 超限报错,UTC 0 点重置 |
| D1 | 500 万行读/天、10 万行写/天、5GB | |
| Durable Objects(SQLite) | 10 万请求/天、13,000 GB-s/天、5GB | **KV 后端 DO 需付费计划** |
| Workers AI | 10,000 Neurons/天 | 约每天几十~几百次带工具对话 |
| Google OAuth / Slack API / AI Gateway | 免费 | |

本模板全链路(含聊天 Agent)在免费计划可完整运行,月成本 **$0**。首个付费触发点($5/月 Workers Paid):流量超限、真实浏览器 Agent、对外发邮件、Queues。

---

## 常用命令

| 命令 | 说明 |
|---|---|
| `bun run dev` | 本地开发(next dev + 本地 bindings) |
| `bun run pages:build` | 构建 Pages 产物(next-on-pages) |
| `bun run preview` | 本地以 Pages 运行时预览 |
| `bun run deploy` | 构建并部署 Pages |
| `bun run db:generate` / `db:migrate:dev` / `db:migrate:prod` | 数据库迁移三连 |
| `cd agent-worker && bun run dev` | 本地启动 Agent Worker(端口 8787) |
| `cd agent-worker && bun run deploy` | 部署 Agent Worker |
| `cd agent-worker && bun run typecheck` | Worker 类型检查 |
| `bunx wrangler tail cloudflare-saas-stack-agent` | 看 Worker 实时日志 |

---

## 目录结构

```
├── src/
│   ├── app/
│   │   ├── page.tsx              # 首页(登录/登出 + 用户计数 + AI Chat 入口)
│   │   ├── chat/                 # 🤖 AI 聊天页
│   │   │   ├── page.tsx          #   edge SSR:auth() → 签发 HMAC token
│   │   │   └── chat-client.tsx   #   useAgent + useAgentChat + 审批 UI
│   │   └── api/
│   │       ├── [...nextauth]/    # NextAuth 认证路由
│   │       └── hello/            # Bindings 示例 API
│   ├── lib/theme/                # 无闪烁主题系统
│   ├── server/                   # auth.ts(NextAuth)+ db/(Drizzle)
│   └── components/ui/            # Shadcn 组件
├── agent-worker/                 # 🤖 独立 Agent Worker
│   ├── src/server.ts             #   ChatAgent + 鉴权钩子 + 路由
│   ├── src/types.d.ts            #   secret 类型补充
│   └── wrangler.jsonc            #   DO(new_sqlite_classes)+ AI 绑定
├── shared/
│   └── agent-token.ts            # HMAC 令牌签发/验签(双端共享)
├── drizzle/                      # 迁移 SQL
├── scripts/setup.ts              # 交互式初始化向导(可选)
├── wrangler.toml                 # Pages 配置 + D1 绑定
├── drizzle.config.ts             # 迁移配置(已修复 Windows 兼容)
└── Agent整合工作计划.md           # 整合过程的设计文档
```

---

## 常见问题

**Q:部署后访问 workers.dev 地址超时?**
`*.workers.dev` 在部分地区(如中国大陆)无法直连。解决:给 Worker 绑定自定义域名(Cloudflare Zone 内),或通过代理访问。Pages 的 `*.pages.dev` 同理。

**Q:`wrangler deploy` 报 Node 版本要求?**
wrangler 4.173+ 要求 Node ≥ 22.19。本仓库锁定 wrangler **4.172.0**(支持 ≥22.12)。升级 Node 后可自行解除锁定。

**Q:Windows 下 `pages:build` 很慢或无输出?**
vercel CLI 在 Windows 上官方声明不可靠(next-on-pages 会打印警告)。构建可能在静默执行——看 `.vercel/output/static` 是否生成;失败时建议 WSL 内构建,或用 CI(如 GitHub Actions)。

**Q:登录报错 `MissingSecret`?**
本地缺 `.dev.vars` 里的 `AUTH_SECRET`;生产缺 Pages 环境变量。

**Q:聊天连不上(前端报连接失败)?**
检查三件事:`AGENT_URL` 是否指向正确的 Worker 地址、两端 `AUTH_SECRET` 是否一致、Worker 是否已部署(`wrangler tail` 看日志)。

**Q:本地改了 wrangler.toml 的 database_id 后本地库空了?**
正常现象——miniflare 按 database_id 哈希存本地 sqlite。重新执行 `bunx wrangler d1 execute DATABASE --local --file=drizzle/0000_setup.sql --yes` 即可。

---

## 致谢

- 原模板:[Dhravya/cloudflare-saas-stack](https://github.com/Dhravya/cloudflare-saas-stack)(Supermemory.ai 同款架构)
- Agents SDK:[cloudflare/agents](https://github.com/cloudflare/agents)
- 官方文档快照:《在 Cloudflare 上构建 Agents.md》(本仓库内)

## License

MIT
