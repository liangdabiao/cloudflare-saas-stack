import type { Metadata } from "next";
import Link from "next/link";
import {
	ArrowRight,
	Bot,
	CreditCard,
	KeyRound,
	LayoutDashboard,
	Mail,
	MessageSquare,
	ShieldCheck,
	Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
	title: "模板文档 — cloudflare-saas-stack",
	description:
		"cloudflare-saas-stack:基于 Next.js 15 + Cloudflare Workers + Durable Objects + D1 的 AI Agent SaaS 全栈开源模板。功能模块、核心流程、快速开始与二次开发指南。",
};

const MODULES = [
	{
		icon: KeyRound,
		title: "多方式登录 + 人机验证",
		description:
			"NextAuth v5:Google / GitHub OAuth + 邮箱密码(PBKDF2 哈希);Cloudflare Turnstile 防刷;支持注册邮箱验证码与忘记密码(Resend / CF Email 发信)。",
	},
	{
		icon: Bot,
		title: "每用户一个专属 Agent",
		description:
			"基于 Cloudflare Agents SDK(AIChatAgent)+ Durable Objects:实例名就是 userId,用户之间天然隔离;空闲自动休眠省资源。",
	},
	{
		icon: MessageSquare,
		title: "对话持久化与流式输出",
		description:
			"对话历史存在 DO 自带的 SQLite(new_sqlite_classes,免费计划可用),断线、重启不丢;支持单条消息删除与服务端清空。",
	},
	{
		icon: Wrench,
		title: "三类工具调用",
		description:
			"服务端工具(自动执行)/ 客户端工具(浏览器回填)/ 人工审批(human-in-the-loop,needsApproval),AI SDK 工具循环开箱即用。",
	},
	{
		icon: CreditCard,
		title: "配额与积分体系",
		description:
			"chat_usage 每日配额(默认 50 条/人/天,超限友好提示)+ points_ledger 不可变流水(注册奖励、每日登录幂等发放、管理员调整),余额=流水之和。",
	},
	{
		icon: LayoutDashboard,
		title: "管理后台 /admin",
		description:
			"注册数 / 今日消息 / 活跃用户统计、积分规则配置、按邮箱调整积分、全局流水、用户列表;访问由 ADMIN_EMAILS 白名单控制。",
	},
	{
		icon: Mail,
		title: "邮件系统",
		description:
			"MailProvider 抽象:MAIL_PROVIDER 切换 Resend / Cloudflare Email Service / SMTP;注册验证码、重置密码统一封装,6 位码 15 分钟有效、60 秒冷却、一次性。",
	},
	{
		icon: ShieldCheck,
		title: "双 Worker + HMAC 身份桥",
		description:
			"主应用管人(Next.js 页面/认证/D1),Agent Worker 管 AI(DO/WebSocket);跨域身份用共享 AUTH_SECRET 的 HMAC 令牌传递,握手前验签。",
	},
];

const TECH_STACK = [
	["前端", "Next.js 15(App Router)+ React 19 + TailwindCSS + shadcn/ui + lucide 图标"],
	["认证", "NextAuth v5(Auth.js):Google / GitHub OAuth + 邮箱密码;JWT 会话"],
	["人机验证", "Cloudflare Turnstile(注册 + 登录)"],
	["部署", "Cloudflare Workers + @opennextjs/cloudflare(OpenNext)+ Wrangler 4"],
	["数据库", "Cloudflare D1(Serverless SQLite)+ Drizzle ORM / drizzle-kit"],
	["AI Agent", "Cloudflare Agents SDK(agents)+ @cloudflare/ai-chat + Durable Objects(SQLite 后端)"],
	["AI 推理", "Cloudflare Workers AI(默认 GLM-4.7-Flash,免 API key;也可换成任意 AI SDK provider)"],
	["邮件", "Provider 抽象:Resend / Cloudflare Email Service / SMTP"],
	["包管理", "Bun"],
];

const CF_PRODUCTS = [
	["Workers", "承载两个应用:主应用(Next.js)+ Agent Worker", "10 万请求/天(免费)"],
	["D1", "用户 / OAuth 绑定 / 用量配额 / 积分流水", "500 万行读/天(免费)"],
	["Durable Objects(SQLite)", "每用户一个 Agent 实例 + 对话历史", "SQLite 后端免费计划可用"],
	["Workers AI", "默认 GLM-4.7-Flash 推理", "10,000 Neurons/天(免费)"],
	["Turnstile", "注册/登录人机验证", "免费"],
	["自定义域名", "主应用与 Agent 各绑一个子域名", "免费(域名需托管在 CF)"],
];

export default function DocsOverviewPage() {
	return (
		<article className="max-w-none space-y-10">
			<header>
				<div className="text-xs font-medium uppercase tracking-wider text-violet-600 dark:text-violet-300">
					AI Agent SaaS 全栈开源模板
				</div>
				<h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
					cloudflare-saas-stack
				</h1>
				<p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
					基于 Next.js 15 + Cloudflare Workers + Durable Objects + D1 + Auth.js v5 的
					SaaS 底座:认证、用户、配额、积分、专属 AI Agent、邮件、管理后台、部署链路全部开箱即用。
					<span className="font-medium text-foreground">
						你正在看的这个站点就是模板本身跑出来的在线示例。
					</span>
				</p>
				<div className="mt-6 flex flex-wrap gap-3">
					<Button asChild>
						<a
							href="https://github.com/liangdabiao/cloudflare-saas-stack"
							target="_blank"
							rel="noreferrer"
						>
							GitHub 仓库
						</a>
					</Button>
					<Button variant="outline" asChild>
						<Link href="/docs/quickstart">
							快速开始
							<ArrowRight className="h-4 w-4" />
						</Link>
					</Button>
				</div>
			</header>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">为什么需要这个模板</h2>
				<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
					做一个 AI SaaS,真正花时间的往往不是模型,而是模型之外的那一圈:
					登录注册、人机验证、邮箱验证码、忘记密码、每个用户独立会话、对话持久化、配额限制、积分流水、管理后台、双域名部署……
					cloudflare-saas-stack 把这些「每个项目都要重写一遍」的东西做成了一套可运行、可改造的完整底座。
					你只需要替换业务部分(Agent 的工具与提示词、前端页面),就能在 Cloudflare 免费计划上把自己的 AI SaaS 跑起来。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">功能模块</h2>
				<div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
					{MODULES.map(({ icon: Icon, title, description }) => (
						<div
							key={title}
							className="rounded-xl border border-border/60 bg-card p-5"
						>
							<div className="flex items-center gap-2">
								<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-300">
									<Icon className="h-4 w-4" />
								</span>
								<h3 className="font-semibold">{title}</h3>
							</div>
							<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
								{description}
							</p>
						</div>
					))}
				</div>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">技术栈</h2>
				<div className="mt-4 overflow-x-auto rounded-xl border border-border/60">
					<table className="w-full min-w-[560px] text-left text-sm">
						<tbody>
							{TECH_STACK.map(([layer, tech]) => (
								<tr key={layer} className="border-b border-border/40 last:border-0">
									<td className="whitespace-nowrap px-4 py-2.5 text-xs font-medium text-foreground">
										{layer}
									</td>
									<td className="px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">
										{tech}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">
					用到的 Cloudflare 产品
				</h2>
				<div className="mt-4 overflow-x-auto rounded-xl border border-border/60">
					<table className="w-full min-w-[560px] text-left text-sm">
						<thead>
							<tr className="border-b border-border/40 bg-muted/40">
								<th className="px-4 py-2 text-xs font-semibold">产品</th>
								<th className="px-4 py-2 text-xs font-semibold">本项目用途</th>
								<th className="px-4 py-2 text-xs font-semibold">免费额度要点</th>
							</tr>
						</thead>
						<tbody>
							{CF_PRODUCTS.map((row) => (
								<tr key={row[0]} className="border-b border-border/40 last:border-0">
									<td className="whitespace-nowrap px-4 py-2.5 text-xs font-medium text-foreground">
										{row[0]}
									</td>
									<td className="px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">
										{row[1]}
									</td>
									<td className="px-4 py-2.5 text-xs text-muted-foreground">{row[2]}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>

			<section className="rounded-xl border border-border/60 bg-card p-5">
				<h2 className="text-xl font-bold tracking-tight">配套开源项目:cloudflare-agent</h2>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					cloudflare-saas-stack 解决「怎样做一个 AI SaaS」;配套的{" "}
					<a
						href="https://github.com/liangdabiao/cloudflare-agent"
						target="_blank"
						rel="noreferrer"
						className="font-medium text-violet-600 hover:underline dark:text-violet-300"
					>
						cloudflare-agent
					</a>{" "}
					解决「怎样做一个 Agent」:七个可运行的 Agent 案例(chat / voice / email / browser / slack /
					rag / opc),全部免费计划实测部署,附 18 条真实踩坑记录。
				</p>
				<div className="mt-3 text-sm">
					<Link
						href="/docs/agent"
						className="font-medium text-violet-600 hover:underline dark:text-violet-300"
					>
						查看 Agent 制作入门 →
					</Link>
				</div>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">继续阅读</h2>
				<div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
					<Link
						href="/docs/architecture"
						className="group rounded-xl border border-border/60 bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-violet-500/40"
					>
						<h3 className="font-semibold">架构与核心流程</h3>
						<p className="mt-2 text-xs leading-relaxed text-muted-foreground">
							双 Worker 怎么分工、一次聊天请求走过的完整链路、HMAC 身份桥、数据存在哪。
						</p>
						<span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-violet-600 dark:text-violet-300">
							查看 <ArrowRight className="h-3.5 w-3.5" />
						</span>
					</Link>
					<Link
						href="/docs/quickstart"
						className="group rounded-xl border border-border/60 bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-violet-500/40"
					>
						<h3 className="font-semibold">快速开始</h3>
						<p className="mt-2 text-xs leading-relaxed text-muted-foreground">
							从 fork 仓库到两个 Worker 上线、D1 迁移、OAuth 回调、自定义域名的完整步骤。
						</p>
						<span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-violet-600 dark:text-violet-300">
							查看 <ArrowRight className="h-3.5 w-3.5" />
						</span>
					</Link>
					<Link
						href="/docs/customize"
						className="group rounded-xl border border-border/60 bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-violet-500/40"
					>
						<h3 className="font-semibold">二次开发</h3>
						<p className="mt-2 text-xs leading-relaxed text-muted-foreground">
							怎么换成你自己的业务:改 Agent 工具与系统提示、换模型、改积分规则、替换品牌。
						</p>
						<span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-violet-600 dark:text-violet-300">
							查看 <ArrowRight className="h-3.5 w-3.5" />
						</span>
					</Link>
					<Link
						href="/docs/agent"
						className="group rounded-xl border border-border/60 bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-violet-500/40"
					>
						<h3 className="font-semibold">Agent 制作入门</h3>
						<p className="mt-2 text-xs leading-relaxed text-muted-foreground">
							配套项目 cloudflare-agent:七个可运行 Agent 案例 + Free 计划实测踩坑。
						</p>
						<span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-violet-600 dark:text-violet-300">
							查看 <ArrowRight className="h-3.5 w-3.5" />
						</span>
					</Link>
				</div>
			</section>
		</article>
	);
}
