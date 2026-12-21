import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
	title: "快速开始 — cloudflare-saas-stack",
	description:
		"从 fork 仓库到两个 Cloudflare Worker 上线:创建 D1、配置环境变量、部署 Agent Worker 与主应用、设置 OAuth 回调。",
};

function Code({ children }: { children: string }) {
	return (
		<pre className="mt-3 overflow-x-auto rounded-xl bg-[#1f2329] p-4 text-xs leading-relaxed text-[#e6e6e6]">
			{children}
		</pre>
	);
}

export default function QuickstartPage() {
	return (
		<article className="max-w-none space-y-10">
			<header>
				<h1 className="text-3xl font-bold tracking-tight">快速开始</h1>
				<p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
					把 cloudflare-saas-stack 部署到自己的 Cloudflare 账号,大约 30–60 分钟(含域名与 OAuth 配置)。
					全程使用 Cloudflare 免费计划即可跑通;唯一需要的记住的是:两个 Worker 的
					<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">AUTH_SECRET</code>
					必须相同。
				</p>
			</header>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">前置条件</h2>
				<ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">
					<li>Cloudflare 账号(免费计划)</li>
					<li>Bun(或 npm)与 Node.js 20+</li>
					<li>
						一个托管在 Cloudflare 的域名(可选但建议:自定义域可避开 workers.dev 在部分网络不可达的问题)
					</li>
					<li>Wrangler 登录:<code className="rounded bg-muted px-1.5 py-0.5 text-xs">bunx wrangler login</code></li>
					<li>可选:Google / GitHub OAuth 应用;Resend(邮件)账号;Turnstile 小组件</li>
				</ul>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">1. 获取代码并安装依赖</h2>
				<Code>{`git clone https://github.com/liangdabiao/cloudflare-saas-stack
cd cloudflare-saas-stack
bun install
cd agent-worker && bun install && cd ..`}</Code>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">2. 改名字与域名</h2>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					两个 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">wrangler.jsonc</code>{" "}
					里各有 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">name</code>、
					<code className="rounded bg-muted px-1.5 py-0.5 text-xs">routes[].pattern</code>;
					主应用还设 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">AUTH_URL</code>、
					<code className="rounded bg-muted px-1.5 py-0.5 text-xs">AGENT_URL</code>
					(指向 Agent Worker 的域名)。换成你自己的域名,或先填 workers.dev 地址。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">3. 创建 D1 数据库</h2>
				<Code>{`bunx wrangler d1 create <你的库名>`}</Code>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					把返回的 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">database_id</code>{" "}
					填进两个 wrangler.jsonc:主应用绑定名 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">DATABASE</code>,
					agent-worker 绑定名 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">DB</code>(同一个库、两个绑定名)。
					两个 Worker 共用同一个 D1:配额、积分、用户都在这里。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">4. 应用数据库迁移</h2>
				<Code>{`for f in drizzle/000*.sql; do
  bunx wrangler d1 execute <你的库名> --remote --file="$f" -y
done`}</Code>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					迁移文件包含 NextAuth 表、passwordHash、chat_usage、points_ledger / points_config(并写入默认积分规则)。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">5. 写入 secrets</h2>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					密钥全部通过 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">wrangler secret put</code> 写入,不要写进 wrangler.jsonc:
				</p>
				<div className="mt-4 overflow-x-auto rounded-xl border border-border/60">
					<table className="w-full min-w-[560px] text-left text-sm">
						<thead>
							<tr className="border-b border-border/40 bg-muted/40">
								<th className="px-4 py-2 text-xs font-semibold">Worker</th>
								<th className="px-4 py-2 text-xs font-semibold">Secret</th>
								<th className="px-4 py-2 text-xs font-semibold">说明</th>
							</tr>
						</thead>
						<tbody>
							{[
								["两端", "AUTH_SECRET", "HMAC 身份桥密钥,两个 Worker 必须同值(openssl rand -hex 24 生成)"],
								["主应用", "AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET", "Google OAuth(可选;配上登录页自动出现按钮)"],
								["主应用", "AUTH_GITHUB_ID / AUTH_GITHUB_SECRET", "GitHub OAuth(可选)"],
								["主应用", "TURNSTILE_SECRET_KEY", "Turnstile 服务端校验(可选;不配则跳过验证)"],
								["主应用", "MAIL_RESEND_API_KEY", "Resend 发信 key(MAIL_PROVIDER=resend 时使用)"],
								["agent-worker", "—", "默认用 Workers AI 不需要额外 key"],
							].map((row) => (
								<tr key={row[0] + row[1]} className="border-b border-border/40 last:border-0">
									<td className="whitespace-nowrap px-4 py-2.5 text-xs text-foreground">{row[0]}</td>
									<td className="px-4 py-2.5 font-mono text-[11px] text-foreground">{row[1]}</td>
									<td className="px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">{row[2]}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">6. 部署 Agent Worker</h2>
				<Code>{`cd agent-worker
bun run deploy`}</Code>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					记下它的地址(自定义域或 *.workers.dev),回到主应用的 wrangler.jsonc 填入
					<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">AGENT_URL</code>。
					首次部署会自动创建 DO 迁移 v1(new_sqlite_classes,免费计划必须用 SQLite 后端)。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">7. 部署主应用</h2>
				<Code>{`cd ..
NODE_OPTIONS="--max-old-space-size=2048" bun run deploy`}</Code>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					<code className="rounded bg-muted px-1.5 py-0.5 text-xs">bun run deploy</code> ={" "}
					<code className="rounded bg-muted px-1.5 py-0.5 text-xs">opennextjs-cloudflare build && opennextjs-cloudflare deploy</code>。
					部署日志会把生效的环境变量逐条打出来,可用来核对 AUTH_URL / AGENT_URL。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">8. 配置 OAuth 回调</h2>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					在服务商后台登记的回调地址必须和你的域名完全一致:
				</p>
				<Code>{`Google: https://<你的域名>/api/auth/callback/google
GitHub: https://<你的域名>/api/auth/callback/github`}</Code>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					回调没登记就点登录按钮会看到 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">redirect_uri_mismatch</code>。
					不配 OAuth 也能用:登录页会只显示邮箱 + 密码入口,不会报错。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">9. 本地开发</h2>
				<Code>{`# 主应用(终端 1)
bun run dev                 # http://localhost:3000

# Agent Worker(终端 2)
cd agent-worker && bun run dev   # http://localhost:8787`}</Code>
				<ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
					<li>
						根目录 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.env.local</code>:
						<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">AUTH_SECRET</code>、
						<code className="rounded bg-muted px-1.5 py-0.5 text-xs">AUTH_URL=http://localhost:3000</code>、
						<code className="rounded bg-muted px-1.5 py-0.5 text-xs">AGENT_URL=http://localhost:8787</code>、
						<code className="rounded bg-muted px-1.5 py-0.5 text-xs">ADMIN_EMAILS</code>
					</li>
					<li>
						<code className="rounded bg-muted px-1.5 py-0.5 text-xs">agent-worker/.dev.vars</code>:
						<code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">AUTH_SECRET</code>(同值)、
						<code className="rounded bg-muted px-1.5 py-0.5 text-xs">ALLOW_DEV_AUTH=1</code>(仅本地!生产绝不设置)
					</li>
					<li>
						本地 D1 建表:主应用 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">bun run db:migrate:dev</code>;
						agent-worker <code className="rounded bg-muted px-1.5 py-0.5 text-xs">wrangler d1 execute DB --local --file=../drizzle/000X_*.sql</code>
					</li>
				</ul>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">版本与常见坑</h2>
				<ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
					<li>
						<span className="font-medium text-foreground">版本锁:</span>
						wrangler 4.172.0、next 15.5.2、ai 7.1.15、@cloudflare/ai-chat ^0.13、agents ^0.37.1 —
						这些版本是配套验证过的,升级前先看 README 的说明。
					</li>
					<li>
						<span className="font-medium text-foreground">AUTH_URL 必须显式设置:</span>
						否则 RSC 的 auth() 与路由处理器计算的 cookie 名不一致,表现为「登录成功但一刷新又变回未登录」。
					</li>
					<li>
						<span className="font-medium text-foreground">两个 Worker 的 AUTH_SECRET 必须相同:</span>
						否则 HMAC 验签失败,聊天连接会被 401 拒绝。
					</li>
					<li>
						<span className="font-medium text-foreground">生产构建前先关掉所有 next dev:</span>
						并发写 .next 会损坏构建产物;构建时用 NODE_OPTIONS=&quot;--max-old-space-size=2048&quot;。
					</li>
					<li>
						<span className="font-medium text-foreground">D1 绑定不要改:</span>
						src/server/db 通过 getCloudflareContext().env.DATABASE 取绑定,
						改成 process.env 之类的兜底会导致线上 500。
					</li>
				</ul>
			</section>

			<div className="rounded-xl border border-border/60 bg-card p-5 text-sm">
				下一步:
				<Link href="/docs/customize" className="ml-1 font-medium text-violet-600 hover:underline dark:text-violet-300">
					二次开发:换成你自己的业务
				</Link>
			</div>
		</article>
	);
}
