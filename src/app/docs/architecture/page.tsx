import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
	title: "架构与核心流程 — cloudflare-saas-stack",
	description:
		"cloudflare-saas-stack 的双 Worker 架构、一次聊天请求的完整链路、HMAC 身份桥、登录注册流程与数据存储分布。",
};

const DIAGRAM = `浏览器
  │ HTTP(页面 / Server Action)             WebSocket + HMAC 令牌
  ▼                                              ▼
┌─ 主应用 Worker ─────────────────┐      ┌─ Agent Worker ──────────────────┐
│ Next.js 15 + OpenNext            │      │ ChatAgent extends AIChatAgent   │
│  ├─ /            落地页 / 文档    │ 签发 │  ├─ Workers AI(GLM-4.7-Flash)  │
│  ├─ /chat        聊天工作台 ──────┼─令牌─▶│  ├─ 服务端工具 / 客户端工具     │
│  ├─ /settings    个人设置         │      │  ├─ 审批工具(human-in-the-loop) │
│  ├─ /admin       管理后台(白名单) │      │  ├─ 每日配额检查(读共享 D1)     │
│  └─ /docs        模板文档         │      │  └─ 对话历史存 DO 内置 SQLite   │
└────────┬─────────────────────────┘      └──────────────┬──────────────────┘
         │ D1 绑定 DATABASE                              │ D1 绑定 DB
         ▼                                                ▼
┌─ Cloudflare D1(同一个库,两个 Worker 共享)───────────────────────────┐
│ user / account / session / verificationToken / chat_usage           │
│ points_ledger(不可变流水,余额 = SUM)/ points_config(规则值)         │
└─────────────────────────────────────────────────────────────────────┘`;

const CHAT_FLOW = [
	"/chat 服务端组件调用 auth() 拿到 session.user.id,再用共享 AUTH_SECRET 对「userId + 过期时间」做 HMAC-SHA256 签发短时令牌(shared/agent-token.ts)。",
	"浏览器里的 useAgent() 带着 token 建立 WebSocket,连到 Agent Worker 的 /agent/chat-agent/<userId>。",
	"Agent Worker 在握手前(onBeforeRequest / onBeforeConnect 钩子)验签,并强制「令牌里的 userId == URL 里的 DO 实例名」,不符直接 401。",
	"消息进入该用户专属的 Durable Object(ChatAgent,实例名 = userId)。",
	"onChatMessage() 先查 chat_usage 每日配额(超限返回一段 SSE 提示流,不进模型),然后 streamText(model, messages, tools) 开始流式生成。",
	"模型流式输出;工具调用按类型处理:服务端工具自动执行、客户端工具由浏览器回填、审批工具等用户弹窗确认,结果回灌模型继续,直到收尾。",
	"对话消息由 @cloudflare/ai-chat 自动持久化在 DO 自带的 SQLite;配额计数写回 D1 的 chat_usage。",
];

const STORAGE_ROWS = [
	["用户资料、密码哈希、OAuth 绑定", "主应用 D1(user / account 表)"],
	["登录验证码(注册 / 重置密码)", "D1 verificationToken 表(存 sha256,15 分钟有效)"],
	["每日聊天用量(配额)", "D1 chat_usage 表(两个 Worker 共享)"],
	["积分流水与规则", "D1 points_ledger / points_config 表"],
	["对话历史", "Agent Worker 的 Durable Object SQLite(每用户一个实例)"],
	["登录会话", "浏览器 Cookie(JWT,AUTH_SECRET 签名)"],
	["主题偏好", "浏览器 localStorage"],
];

export default function ArchitecturePage() {
	return (
		<article className="max-w-none space-y-10">
			<header>
				<h1 className="text-3xl font-bold tracking-tight">架构与核心流程</h1>
				<p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
					模板由两个 Cloudflare Worker 组成:主应用负责「人」(页面、认证、D1 数据),Agent Worker 负责「AI」(每用户一个 Durable Object、对话历史、工具调用)。
					两端用一份共享密钥做 HMAC 身份桥,可以独立部署、独立扩缩。
				</p>
			</header>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">双 Worker 架构</h2>
				<pre className="mt-4 overflow-x-auto rounded-xl bg-[#1f2329] p-4 text-xs leading-relaxed text-[#e6e6e6]">
					{DIAGRAM}
				</pre>
				<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
					<span className="font-medium text-foreground">为什么拆成两个 Worker?</span>
					Agents SDK 的持久会话、WebSocket、休眠、每用户独立实例都构建在 Durable Objects 上;
					把「人」和「AI」拆开,主应用改页面/加接口不会影响正在聊天的 Agent,Agent 升级模型也不需要动主应用。
					自定义域名分别绑定(例如 cf-stack.348349.xyz 与 agent-cf-stack.348349.xyz),避开 workers.dev 在部分网络不可达的问题。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">一次聊天请求的完整流程</h2>
				<ol className="mt-4 space-y-3">
					{CHAT_FLOW.map((step, i) => (
						<li key={i} className="flex gap-3 text-sm leading-relaxed">
							<span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-xs font-semibold text-violet-600 dark:text-violet-300">
								{i + 1}
							</span>
							<span className="text-muted-foreground">{step}</span>
						</li>
					))}
				</ol>
				<div className="mt-5 rounded-xl border border-violet-500/30 bg-violet-500/5 p-4 text-sm leading-relaxed">
					<strong className="text-violet-600 dark:text-violet-300">身份桥为什么这样做?</strong>{" "}
					NextAuth 的会话 Cookie 无法跨域名发给 Agent Worker,所以 /chat 页用共享的
					AUTH_SECRET 临时签一个短时令牌;Agent Worker 握手前验签并校验实例名 = userId,
					伪造、过期、冒用别人的实例都会被拒。实现只有一份代码:
					<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">shared/agent-token.ts</code>
					,两个 Worker 共用。
				</div>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">登录与注册</h2>
				<ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">三种登录方式:</span>
							Google OAuth / GitHub OAuth(未配置凭据时不注册该 provider)/ 邮箱 + 密码(PBKDF2 10 万次迭代哈希)。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">人机验证:</span>
							Cloudflare Turnstile 覆盖注册与邮箱登录(隐形模式,无感);未配密钥时自动跳过。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">注册邮箱验证码:</span>
							REQUIRE_EMAIL_VERIFICATION=true 时注册分两步(填表 → 收 6 位码 → 验证并登录);
							未验证邮箱的账号不能通过密码登录(authorize 硬拦截 + 登录前预检提示)。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">忘记密码:</span>
							/forgot-password 发 6 位验证码 → 验码 → 设新密码并自动登录。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">两个关键实现细节:</span>
							AUTH_URL 必须显式设置(否则 __Secure- cookie 前缀不一致,会话永远读不到);
							邮箱密码登录走 Auth.js 的 HTTP 端点(/api/auth/callback/credentials),而不是 server action 内 signIn(在 OpenNext 下会挂起)。
						</span>
					</li>
				</ul>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">数据存在哪</h2>
				<div className="mt-4 overflow-x-auto rounded-xl border border-border/60">
					<table className="w-full min-w-[520px] text-left text-sm">
						<tbody>
							{STORAGE_ROWS.map(([data, where]) => (
								<tr key={data} className="border-b border-border/40 last:border-0">
									<td className="whitespace-nowrap px-4 py-2.5 text-xs font-medium text-foreground">
										{data}
									</td>
									<td className="px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">
										{where}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">配额与积分</h2>
				<ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">每日配额:</span>
							agent-worker 的 onChatMessage 每次用户消息对 chat_usage 计数 +1,超过 QUOTA_DAILY(默认 50)直接返回提示流,不进模型。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">积分流水:</span>
							points_ledger 只追加不改写,余额永远等于 SUM(amount);
							注册奖励 100 / 每日登录 10 的发放靠部分唯一索引去重,重复触发也只会发一次;管理员可在 /admin 调整任意用户积分。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">规则可配:</span>
							points_config 表存 register_bonus / daily_login 等数值,/admin 的积分规则卡改完立即生效。
						</span>
					</li>
				</ul>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">邮件验证码流程</h2>
				<ol className="mt-4 space-y-3">
					{[
						"sendCode(purpose, email) 生成 6 位数字验证码,把 sha256(code) 写入 D1 verificationToken 表(identifier = 「<purpose>:<email>」,15 分钟过期)。",
						"发信走 MailProvider 抽象:MAIL_PROVIDER 环境变量切换 Resend / Cloudflare Email Service / SMTP(/src/server/mail/)。",
						"同一邮箱 60 秒内只发一次(服务端冷却);验证码一次性,验证后立即作废。",
						"验证码邮件正文只包含 6 位码与有效期,发件人显示名走 MAIL_FROM_NAME(默认中性名,不带任何第三方品牌)。",
					].map((step, i) => (
						<li key={i} className="flex gap-3 text-sm leading-relaxed">
							<span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-xs font-semibold text-violet-600 dark:text-violet-30">
								{i + 1}
							</span>
							<span className="text-muted-foreground">{step}</span>
						</li>
					))}
				</ol>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">安全设计一览</h2>
				<ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
					<li>跨 Worker 调用:HMAC-SHA256 短时令牌 + 实例名强绑定,握手前验签(伪造 / 过期 / 冒用均 401)。</li>
					<li>所有密钥走 Worker Secret(wrangler secret put),不写进 wrangler.jsonc、不进仓库;两个 Worker 的 AUTH_SECRET 必须同值。</li>
					<li>管理后台只认 ADMIN_EMAILS 白名单(逗号分隔),页面与 server action 双重校验。</li>
					<li>密码 PBKDF2-SHA256 10 万次迭代哈希;验证码只存 sha256。</li>
					<li>Turnstile 保护注册 / 登录;agent-worker 的 ALLOW_DEV_AUTH 仅限本地开发,生产绝不设置。</li>
				</ul>
			</section>

			<div className="rounded-xl border border-border/60 bg-card p-5 text-sm">
				下一步:
				<Link href="/docs/quickstart" className="ml-1 font-medium text-violet-600 hover:underline dark:text-violet-300">
					快速开始:把它部署到你自己的 Cloudflare 账号
				</Link>
			</div>
		</article>
	);
}
