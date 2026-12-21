import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
	title: "二次开发 — cloudflare-saas-stack",
	description:
		"把 cloudflare-saas-stack 换成你自己的 AI SaaS:改 Agent 系统提示与工具、换模型、替换品牌文案、调整积分与配额。",
};

const TREE = `cloudflare-saas-stack/
├── src/                        主应用(Next.js App Router)
│   ├── app/
│   │   ├── page.tsx            落地页
│   │   ├── chat/               登录 + 聊天工作台(核心页面)
│   │   ├── settings/           个人设置 + 我的积分
│   │   ├── admin/              管理后台(ADMIN_EMAILS 白名单)
│   │   ├── forgot-password/    忘记密码(验证码)
│   │   └── docs/               模板文档(本站)
│   ├── components/             site-header / login-card / turnstile / docs-nav / ui
│   ├── lib/                    agent-token(HMAC)/ password(PBKDF2)/ theme / utils
│   └── server/                 auth.ts / db/ / points.ts / verification.ts / mail/
├── agent-worker/               Agent Worker(独立部署)
│   ├── src/server.ts           ChatAgent:系统提示、工具、配额、验签
│   └── wrangler.jsonc          DO 绑定 / Workers AI / D1 绑定
├── shared/agent-token.ts       HMAC 身份桥(两个 Worker 共用)
├── drizzle/                    D1 迁移 SQL
└── README.md                   完整部署与配置说明`;

export default function CustomizePage() {
	return (
		<article className="max-w-none space-y-10">
			<header>
				<h1 className="text-3xl font-bold tracking-tight">二次开发</h1>
				<p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
					模板的通用部分(认证、配额、积分、后台、部署)不建议改;
					你要做的通常只有三件事:改 Agent 的提示词与工具、改模型、替换品牌与页面。
				</p>
			</header>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">1. 改 Agent 的系统提示与工具</h2>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					几乎所有 Agent 业务都在一个文件里:
					<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">agent-worker/src/server.ts</code>
					的 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ChatAgent.onChatMessage()</code>。
					改 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">system</code> 就是换人设;
					在 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tools</code> 里增删工具就是换能力。
				</p>
				<ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">服务端工具:</span>
							带 <code className="rounded bg-muted px-1 py-0.5 text-xs">execute</code>,
							模型调用后在 Worker 里直接跑完并把结果回灌(示例: getWeather)。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">客户端工具:</span>
							不写 <code className="rounded bg-muted px-1 py-0.5 text-xs">execute</code>,
							前端 <code className="rounded bg-muted px-1 py-0.5 text-xs">useAgentChat</code> 的
							<code className="mx-1 rounded bg-muted px-1 py-0.5 text-xs">onToolCall</code> 里用
							<code className="rounded bg-muted px-1 py-0.5 text-xs">addToolOutput</code> 回填(示例: getUserTimezone)。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">审批工具:</span>
							加 <code className="rounded bg-muted px-1 py-0.5 text-xs">needsApproval</code>,
							客户端用 <code className="rounded bg-muted px-1 py-0.5 text-xs">addToolApprovalResponse</code> 弹窗确认(示例: calculate)。
						</span>
					</li>
				</ul>
				<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
					工具循环步数与裁剪在同一个 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">streamText</code> 调用中:
					<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">stopWhen: stepCountIs(5)</code>、
					<code className="rounded bg-muted px-1.5 py-0.5 text-xs">pruneMessages(...)</code>。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">2. 换模型</h2>
				<ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">默认:</span>
							Cloudflare Workers AI(免 API key,按 Neurons 计费),
							模型名在 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">agent-worker/wrangler.jsonc</code> 的
							<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">MODEL</code> 变量里(默认 GLM-4.7-Flash)。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">换成外部模型:</span>
							安装对应的 AI SDK provider 包(如 @ai-sdk/openai 兼容接口),
							在 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">onChatMessage()</code> 里
							把 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">createWorkersAI(...)</code> 换成该 provider;
							API key 用 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">wrangler secret put</code> 写入,
							<span className="font-medium text-foreground">不要写进 wrangler.jsonc 的 vars</span>。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">注意:</span>
							换模型时以服务商官方文档为准核对「模型名」和「推理/思考开关」——
							有些旧模型名是关闭推理的别名,请求照样 200 但效果会明显变差。
						</span>
					</li>
				</ul>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">3. 替换品牌与页面</h2>
				<div className="mt-4 overflow-x-auto rounded-xl border border-border/60">
					<table className="w-full min-w-[520px] text-left text-sm">
						<tbody>
							{[
								["落地页文案 / 功能卡", "src/app/page.tsx"],
								["站点标题 / SEO 描述", "src/app/layout.tsx"],
								["顶栏品牌名 / 导航项", "src/components/site-header.tsx"],
								["登录注册卡文案", "src/app/chat/login-card.tsx"],
								["登录按钮 / 聊天页欢迎语", "src/app/chat/chat-client.tsx"],
								["配色与主题变量", "src/app/globals.css、tailwind.config.ts"],
								["本模板文档(/docs)", "src/app/docs/ 与 src/components/docs-nav.tsx"],
							].map(([what, where]) => (
								<tr key={what} className="border-b border-border/40 last:border-0">
									<td className="whitespace-nowrap px-4 py-2.5 text-xs font-medium text-foreground">
										{what}
									</td>
									<td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
										{where}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
					全局搜索仓库里的旧品牌词即可找全。邮件相关的显示名用
					<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">MAIL_FROM_NAME</code> 环境变量,
					发件域名用 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">MAIL_FROM</code>。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">4. 调整配额与积分</h2>
				<ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">每日聊天配额:</span>
							两个 wrangler.jsonc 的 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">QUOTA_DAILY</code>(默认 50),
							改完重新部署 Agent Worker 生效。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">积分规则:</span>
							注册奖励 / 每日登录奖励存在 D1 的 points_config 表(默认 100 / 10),
							管理员直接在 /admin → 积分规则里改,立即生效。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">新增积分消费点:</span>
							在 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/server/points.ts</code> 里照
							<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">grantRegisterBonus</code> 的写法加函数:
							流水只追加,余额 = SUM(amount);幂等靠部分唯一索引
							<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">points_ledger_earn_unique</code>(别删)。
						</span>
					</li>
					<li className="flex gap-2">
						<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
						<span>
							<span className="font-medium text-foreground">管理后台名单:</span>
							<code className="rounded bg-muted px-1.5 py-0.5 text-xs">ADMIN_EMAILS</code> 环境变量(逗号分隔)。
						</span>
					</li>
				</ul>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">5. 目录速查</h2>
				<pre className="mt-4 overflow-x-auto rounded-xl bg-[#1f2329] p-4 text-xs leading-relaxed text-[#e6e6e6]">
					{TREE}
				</pre>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">6. 改造红线</h2>
				<ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
					<li><code className="rounded bg-muted px-1.5 py-0.5 text-xs">AUTH_URL</code> 必须显式设置(否则会话 cookie 前缀不一致)。</li>
					<li>两个 Worker 的 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">AUTH_SECRET</code> 必须同值。</li>
					<li>调 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">auth()</code> / <code className="rounded bg-muted px-1.5 py-0.5 text-xs">getDb()</code> 的页面要 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">export const dynamic = &quot;force-dynamic&quot;</code>。</li>
					<li><code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/server/db</code> 的 getCloudflareContext 取绑定不要改成 process.env 兜底。</li>
					<li>D1 索引 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">points_ledger_earn_unique</code> 不要删(积分发放幂等依赖它)。</li>
					<li>生产构建前先关掉 local 的 next dev;构建带上 NODE_OPTIONS=&quot;--max-old-space-size=2048&quot;。</li>
					<li>更详细的说明见仓库 README 与 Agent.md。</li>
				</ul>
			</section>

			<div className="rounded-xl border border-border/60 bg-card p-5 text-sm">
				回到
				<Link href="/docs" className="ml-1 font-medium text-violet-600 hover:underline dark:text-violet-300">
					模板总览
				</Link>
				或
				<Link href="/docs/architecture" className="ml-1 font-medium text-violet-600 hover:underline dark:text-violet-300">
					架构与核心流程
				</Link>
			</div>
		</article>
	);
}
