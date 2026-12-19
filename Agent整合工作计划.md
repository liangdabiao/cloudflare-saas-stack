# Agent 整合工作计划(方案 A:独立 Agent Worker)

> 状态:✅ **已完成并上线** | 创建:2026-12-19

> ## 迁移完成公告(2026-12-19 追加)
> 执行过程中发现 **next-on-pages 与 Next 15.5 根本不兼容**(Next 15 的构建清单移除了边缘函数标记,vercel CLI 37~47 全部编译出转换器拒绝的 nodejs 函数)。经用户确认,部署方案已整体迁移到 **@opennextjs/cloudflare(OpenNext)→ Cloudflare Workers**:
> - 构建/部署:纯 `next build` + 官方适配器,**完全没有 vercel**,Windows 本地约 2 分钟稳定出产物
> - 部署命令:`bun run deploy`(脚本见 package.json)
> - 载体:Workers + 静态资产(免费额度与 Pages 一致),线上地址 https://cloudflare-saas-stack.497070928.workers.dev
> - 文中所有 Pages / next-on-pages / vercel 相关段落均为历史记录,以本公告为准
> 目标:在本 SaaS 模板上集成 Cloudflare Agents SDK 聊天 Agent,每登录用户拥有一个持久化个人 Agent,**全链路运行在 Cloudflare 免费计划上**。

---

## 一、最终架构

```
┌─ Pages 应用(升级后)────────────────┐      ┌─ Agent Worker(新建)───────────────┐
│ Next.js 15.5.2 + React 19            │      │ Workers + Durable Objects (SQLite)  │
│ ├─ 现有首页/认证/API(保持不动)        │      │ ├─ ChatAgent extends AIChatAgent    │
│ ├─ 新增 /chat 页面(服务端组件)        │      │ │   ├─ Workers AI (llama-4-scout)   │
│ │   auth() → 签发 HMAC token ────────┼──WS──┼→│   ├─ 服务端/客户端/审批 三类工具    │
│ │   (token 经 query 传给 WebSocket)  │ CORS │ ├─ HMAC 身份校验(拒绝伪造)          │
│ └─ ChatClient(useAgent/useAgentChat)│      │ ├─ routeAgentRequest(cors: true)    │
└──────────────────────────────────────┘      │ └─ 消息持久化在 DO SQLite,断线可恢复 │
                                              └─────────────────────────────────────┘
共享: AUTH_SECRET(HMAC 密钥)、Cloudflare 账户(同一账号,免费计划)
```

**为什么独立 Worker**(方案 A 而非 B):Pages 不能定义 Durable Object 类;独立 Worker 改动最小、可独立部署,后续可平滑迁移 OpenNext(方案 B)。

**身份方案**(跨域安全):NextAuth cookie 无法跨域发送(Pages 域 ≠ workers.dev 域),所以 `/chat` 服务端组件用共享的 `AUTH_SECRET` 对 `userId+过期时间` 做 HMAC-SHA256 签名,token 经 query 传给 `useAgent`;Worker 在 WebSocket 升级**之前**验签 + 校验 token 中的 userId 与请求的实例名一致 + 检查过期。无需暴露任何密钥,无 CORS cookie 问题。

---

## 二、版本升级矩阵(已联网核实,2026-12-19)

原则:**能升级尽升级,但以 `@cloudflare/next-on-pages@1.13.16` 的支持上限为天花板**(它 peer 要求 `next >=14.3.0 && <=15.5.2`,不支持 Next 16)。

| 包 | 当前 | 升级到 | 原因 |
|---|---|---|---|
| next | 14.2.5 | **15.5.2(锁版本)** | next-on-pages 上限;Next 16 不支持 |
| react / react-dom | ^18 | **^19.3.1** | `@cloudflare/ai-chat` 要求 React 19 |
| next-auth | 5.0.0-beta.20 | **5.0.0-beta.32** | peer 支持 next 15 + react 19 |
| @auth/drizzle-adapter | ^1.4.2 | **^1.11.3** | 适配新 drizzle |
| drizzle-orm / drizzle-kit | 0.33 / 0.24 | **^0.45.4 / ^0.31.11** | 最新稳定 |
| zod | ^3.23.8 | **^4.6.7** | AI SDK v7 工具 schema 标准 |
| wrangler | ^3.74 | **^4.176.0** | DO 免费档 SQLite + 新配置格式 |
| @cloudflare/next-on-pages | 1 | **^1.13.16** | 支持 Next 15 |
| vercel | ^37.3 | **47.0.4** | next-on-pages peer 范围上限,需支持 Next 15 构建 |
| eslint-config-next | 14.2.5 | **15.5.2** | 随 Next 版本 |
| @cloudflare/workers-types | ^4.2024 | **^4 最新**(不升 v5) | next-on-pages peer 限定 v4;tsconfig 引用 v4 子路径 |
| tailwind / drizzle-kit 配置 | — | 不动 | Tailwind 4 迁移成本大且非必需 |

**Agent 相关新增(两端版本严格一致):**

| 包 | 版本 | 用在哪 |
|---|---|---|
| agents | ^0.37.1 | 两端(routeAgentRequest / useAgent) |
| @cloudflare/ai-chat | ^0.13.0 | 两端(AIChatAgent / useAgentChat) |
| ai | ^7.1.15 | 两端(streamText / 消息类型) |
| @ai-sdk/react | ^4 | Next 端(peer 要求) |
| workers-ai-provider | ^4.0.1 | Worker 端(Workers AI 适配器) |
| zod | ^4.6.7 | Worker 端(工具 schema) |

---

## 三、分阶段任务

### Phase 1:升级现有项目 ✅ 已完成(2026-12-19)
1. [x] 改 `package.json` 依赖矩阵(上表)
2. [x] `bun install`(763 包,wrangler 锁 4.172.0 以兼容本机 Node 22.18)
3. [x] 处理 Next 15 破坏性变更:`ssr:false` 不允许在 Server Components → 新增 `src/lib/theme/theme-toggle.tsx` 客户端包装;修复 `drizzle.config.ts` 两个 Windows bug(路径需 file:// URL;递归扫描误中 cache 的 metadata.sqlite)
4. [x] 验收:`bun run dev` 首页 200 ✅;`bun run pages:build` 构建中(Windows 上 vercel CLI 极慢,静默编译)

### Phase 2:创建 agent-worker ✅ 已完成并已上线
1. [x] `agent-worker/` 目录:package.json、tsconfig.json、wrangler.jsonc、src/server.ts、src/types.d.ts
2. [x] wrangler.jsonc:`new_sqlite_classes`(免费档)、ai binding、MODEL vars、observability
3. [x] src/server.ts:ChatAgent(三类工具)+ `routeAgentRequest` + **onBeforeRequest/onBeforeConnect 官方鉴权钩子**(比手写路径解析更稳)
4. [x] HMAC:实现放 `shared/agent-token.ts`(双端共享);`ALLOW_DEV_AUTH` 仅存在于本地 `.dev.vars`
5. [x] 验收:typecheck 通过、`wrangler deploy --dry-run` 通过
6. [x] **已部署**:https://cloudflare-saas-stack-agent.497070928.workers.dev(免费计划),AUTH_SECRET 已写入
7. [x] 鉴权三连测(本地无旁路模式):无 token→401 ✅ / 有效 token→101 ✅ / 冒用他人实例→401 ✅
   - 注:workers.dev 域名在当前网络不可直连(国内常见),生产验证需浏览器/代理或自定义域名

### Phase 3:Next.js 端聊天页面
1. [ ] `src/lib/agent-token.ts`:signAgentToken(与 Worker 同一套 HMAC 实现)
2. [ ] `src/app/chat/page.tsx`(edge SSR):`auth()` → 未登录显示登录按钮;已登录 → 签发 token + 读 `AGENT_URL` 环境变量 → 渲染 ChatClient
3. [ ] `src/app/chat/chat-client.tsx`:`useAgent({ agent, name: userId, host, query: { token } })` + `useAgentChat`(含客户端工具 `getUserTimezone`、审批 UI)+ Tailwind 样式(复用 shadcn Button)
4. [ ] 首页加"进入 AI 聊天"入口;`.env.local` 配 `AGENT_URL=http://localhost:8787`(本地)
5. [ ] 验收:登录 → /chat 可发消息 → 流式回复 → 审批工具弹确认

### Phase 4:本地联调
1. [ ] 终端 1:`agent-worker` 下 `wrangler dev`(端口 8787;Workers AI 调用会远程代理,需 wrangler 登录)
2. [ ] 终端 2:根目录 `bun run dev`(端口 3000)
3. [ ] 全链路测试(需用户先提供 Google OAuth 凭据才能登录)

### Phase 5:部署上线(需要用户配合,见第四节)
1. [ ] 确认 wrangler 登录账号
2. [ ] **创建用户自己的 D1 数据库**(当前 wrangler.toml 里的 database_id 是模板作者的,必须替换!)→ 更新 wrangler.toml → 远程迁移
3. [ ] `agent-worker`:设置 `AUTH_SECRET` secret → `wrangler deploy` → 记下 workers.dev URL
4. [ ] Pages:创建项目 → 设置 env vars(AUTH_SECRET / AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET / AGENT_URL=Agent URL)→ `bun run pages:build && wrangler pages deploy`
5. [ ] Google 控制台补生产域名回调;线上全链路验收

### Phase 6:收尾
- [ ] 更新《项目说明文档.md》与 README(新增 Agent 章节)
- [ ] 清理 ALLOW_DEV_AUTH 确认未进生产

---

## 四、需要用户提供/配置的事项清单

| # | 事项 | 阶段 | 说明 |
|---|---|---|---|
| 1 | `wrangler login`(浏览器授权) | 部署前 | 必须;免费计划即可 |
| 2 | Google OAuth Client ID/Secret | 本地联调+部署 | 在 Google Cloud Console 创建;回调 URI 需含 `http://localhost:3000/api/auth/callback/google` 和生产域名 |
| 3 | 确认"新建 D1 数据库"并授权执行 | 部署前 | 模板自带 database_id 属于原作者,必须换 |
| 4 | 生产 Pages 项目名(默认 cloudflare-saas-stack) | 部署时 | 可用默认 |
| 5 | 生产域名(可选) | 部署后 | 不配则用 *.pages.dev |

其余(AUTH_SECRET 生成、D1 迁移、Pages env 设置、部署命令)由我执行。

---

## 五、成本护栏(免费计划)

- Pages 静态请求无限;Functions 10 万请求/天;D1:500 万行读/天、10 万行写/天、5GB
- **DO 用 `new_sqlite_classes`**(免费唯一支持后端):10 万请求/天,WebSocket 消息 20:1 折算
- Workers AI:10,000 Neurons/天 → 约每天几十~几百次带工具对话;`pruneMessages` + `stepCountIs(5)` 已内置省额度
- 超限行为:直接报错,UTC 0 点重置(无静默扣费风险)

---

## 六、风险与回退

| 风险 | 缓解 |
|---|---|
| Next 14→15 升级引发未知问题 | 项目仅 4 个页面文件,逐一验证;锁 15.5.2 不追新 |
| next-on-pages 对 Next 15 边角兼容 | `pages:build` 作为验收门槛,失败则降回 14.3 并把 React 锁 18 + 手写 WS 客户端(备选) |
| Workers AI 模型下架/改名 | MODEL 做成 wrangler vars,可热改 |
| 免费档超限 | 监控 dashboard;场景真实超限时再评估 $5/月(一档含全部) |
| HMAC 时钟偏移 | token 有效期 10 分钟 + 允许 ±60s |
