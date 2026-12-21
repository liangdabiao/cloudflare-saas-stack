import Link from "next/link";
import { sql } from "drizzle-orm";
import {
	BookOpen,
	Bot,
	Globe,
	MemoryStick,
	MessageSquare,
	Rocket,
	ShieldCheck,
	Sparkles,
} from "lucide-react";
import { auth } from "@/server/auth";
import { getDb } from "@/server/db";
import { users } from "@/server/db/schema";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { logoutAction } from "./chat/actions";

// request-dependent (session + D1) — never prerender at build time
export const dynamic = "force-dynamic";

const features = [
	{
		icon: ShieldCheck,
		title: "Google 一键登录",
		description: "基于 NextAuth v5 的企业级认证,账户与会话安全落库 Cloudflare D1。",
	},
	{
		icon: Bot,
		title: "专属 AI Agent",
		description: "每个用户一个独立 Agent 实例,运行于 Durable Objects,互不干扰。",
	},
	{
		icon: MemoryStick,
		title: "持久记忆",
		description: "对话历史持久化在 Agent 自带的 SQLite 中,重启、断线都不丢失。",
	},
	{
		icon: MessageSquare,
		title: "工具调用 + 人工审批",
		description: "服务端工具自动执行,敏感操作弹窗确认,客户端工具浏览器回填。",
	},
	{
		icon: Globe,
		title: "全球边缘网络",
		description: "Cloudflare Workers 驱动,300+ 节点就近响应,免运维免扩容。",
	},
	{
		icon: Sparkles,
		title: "流式对话体验",
		description: "打字机式流式输出,断线自动恢复,空闲自动休眠节省资源。",
	},
];

export default async function Page() {
	const session = await auth();
	const user = session?.user ?? null;

	// 首页永远展示介绍(不强制跳转 /chat):登录用户按钮变为「进入工作台」。
	// 本站同时是 cloudflare-saas-stack 开源模板的在线示例。
	const loggedIn = Boolean(user);
	const isAdmin = isAdminEmail(user?.email);

	const userCount = await getDb()
		.select({ count: sql<number>`count(*)`.mapWith(Number) })
		.from(users);

	return (
		<div className="flex min-h-screen flex-col bg-background">
			<SiteHeader
				user={loggedIn && user ? { name: user.name, email: user.email } : null}
				isAdmin={isAdmin}
				logoutAction={logoutAction}
			/>

			{/* Hero */}
			<main className="flex-1">
				<section className="relative overflow-hidden">
					<div
						aria-hidden
						className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(139,92,246,0.15),transparent)]"
					/>
					<div className="mx-auto max-w-6xl px-4 pb-20 pt-24 text-center sm:pt-32">
						<span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-600 dark:text-violet-300">
							<Globe className="h-3.5 w-3.5" />
							Cloudflare Workers · 全球边缘驱动
						</span>
						<h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
							你的专属
							<span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">
								{" "}
								AI Agent
							</span>
							,一步到位
						</h1>
						<p className="mx-auto mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
							登录即获得一个带持久记忆的个人 AI 助手:支持流式对话、工具调用、
							人工审批,数据安全保存在你自己的 Cloudflare D1 数据库中。
						</p>
						<div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
							<Button
								size="lg"
								asChild
								className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/25 hover:opacity-90"
							>
								<a href="/chat">
									<Sparkles className="h-4 w-4" />
									{loggedIn ? "进入工作台" : "立即开始"}
								</a>
							</Button>
							<Button size="lg" variant="outline" asChild>
								<a href="/docs">
									<BookOpen className="h-4 w-4" />
									模板文档
								</a>
							</Button>
							<Button size="lg" variant="outline" asChild>
								<a href="#features">了解功能</a>
							</Button>
						</div>
						<p className="mt-4 text-xs text-muted-foreground">
							{loggedIn
								? `欢迎回来,${user?.name ?? "朋友"} · 今日额度可在工作台顶栏查看`
								: "免费计划即可运行 · 无需信用卡 · 开源模板可一键自建"}
						</p>
					</div>
				</section>

				{/* Stats */}
				<section className="border-y border-border/60 bg-muted/40">
					<div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-10 text-center sm:grid-cols-3">
						<div>
							<div className="text-3xl font-bold">{userCount[0]?.count ?? 0}</div>
							<div className="mt-1 text-sm text-muted-foreground">注册用户</div>
						</div>
						<div>
							<div className="text-3xl font-bold">1 : 1</div>
							<div className="mt-1 text-sm text-muted-foreground">用户与 Agent 实例</div>
						</div>
						<div>
							<div className="text-3xl font-bold">300+</div>
							<div className="mt-1 text-sm text-muted-foreground">全球边缘节点</div>
						</div>
					</div>
				</section>

				{/* Features */}
				<section id="features" className="mx-auto max-w-6xl px-4 py-24">
					<div className="mx-auto max-w-2xl text-center">
						<h2 className="text-3xl font-bold tracking-tight">为 SaaS 而生的完整底座</h2>
						<p className="mt-3 text-muted-foreground">
							认证、数据库、AI Agent、边缘部署,开箱即用。
						</p>
					</div>
					<div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
						{features.map(({ icon: Icon, title, description }) => (
							<div
								key={title}
								className="group rounded-xl border border-border/60 bg-card p-6 transition-all hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-lg hover:shadow-violet-500/10"
							>
								<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 transition-colors group-hover:bg-violet-500 group-hover:text-white dark:text-violet-300">
									<Icon className="h-5 w-5" />
								</div>
								<h3 className="mt-4 font-semibold">{title}</h3>
								<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
									{description}
								</p>
							</div>
						))}
					</div>
					</section>

					{/* 开源模板 cloudflare-saas-stack */}
					<section id="template" className="border-t border-border/60 bg-muted/40">
						<div className="mx-auto max-w-6xl px-4 py-24">
							<div className="mx-auto max-w-2xl text-center">
								<h2 className="text-3xl font-bold tracking-tight">
									开源模板:cloudflare-saas-stack
								</h2>
								<p className="mt-3 text-muted-foreground">
									本站就是它跑出来的在线示例。克隆仓库、填上自己的密钥,
									就能在 Cloudflare 免费计划上搭建属于你自己的 AI SaaS。
								</p>
							</div>
							<div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
								<Link
									href="/docs"
									className="group rounded-xl border border-border/60 bg-card p-6 transition-all hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-lg hover:shadow-violet-500/10"
								>
									<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-300">
										<BookOpen className="h-5 w-5" />
									</div>
									<h3 className="mt-4 font-semibold">模板总览</h3>
									<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
										这是什么、包含哪些功能模块、用到了哪些 Cloudflare 产品。
									</p>
								</Link>
								<Link
									href="/docs/architecture"
									className="group rounded-xl border border-border/60 bg-card p-6 transition-all hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-lg hover:shadow-violet-500/10"
								>
									<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-300">
										<Bot className="h-5 w-5" />
									</div>
									<h3 className="mt-4 font-semibold">架构与核心流程</h3>
									<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
										双 Worker 架构、每用户一个 Durable Object、HMAC 身份桥与一次聊天请求的完整链路。
									</p>
								</Link>
								<Link
									href="/docs/quickstart"
									className="group rounded-xl border border-border/60 bg-card p-6 transition-all hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-lg hover:shadow-violet-500/10"
								>
									<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-300">
										<Rocket className="h-5 w-5" />
									</div>
									<h3 className="mt-4 font-semibold">快速开始</h3>
									<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
										从 fork 仓库到双 Worker 上线、自定义域名与 OAuth 回调的完整步骤。
									</p>
								</Link>
								<Link
									href="/docs/agent"
									className="group rounded-xl border border-border/60 bg-card p-6 transition-all hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-lg hover:shadow-violet-500/10"
								>
									<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-300">
										<Bot className="h-5 w-5" />
									</div>
									<h3 className="mt-4 font-semibold">Agent 制作入门</h3>
									<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
										配套项目 cloudflare-agent:七个可运行 Agent 案例(chat / voice / email / browser / slack / rag / opc)。
									</p>
								</Link>
							</div>
							<div className="mt-10 flex flex-wrap items-center justify-center gap-3">
								<Button
									asChild
									className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/25 hover:opacity-90"
								>
									<a href="/docs">查看模板文档</a>
								</Button>
								<Button variant="outline" asChild>
									<a
										href="https://github.com/liangdabiao/cloudflare-saas-stack"
										target="_blank"
										rel="noreferrer"
									>
										cloudflare-saas-stack 仓库
									</a>
								</Button>
								<Button variant="outline" asChild>
									<a
										href="https://github.com/liangdabiao/cloudflare-agent"
										target="_blank"
										rel="noreferrer"
									>
										cloudflare-agent 仓库
									</a>
								</Button>
							</div>
						</div>
					</section>
				</main>

				{/* Footer */}
				<footer className="border-t border-border/60 py-8">
					<div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-muted-foreground sm:flex-row">
						<span>© 2026 Cloudflare SaaS Stack</span>
						<div className="flex gap-4">
							<Link href="/docs" className="transition-colors hover:text-foreground">
								模板文档
							</Link>
							<a
								href="https://github.com/liangdabiao/cloudflare-saas-stack"
								target="_blank"
								rel="noreferrer"
								className="transition-colors hover:text-foreground"
							>
								GitHub
							</a>
							<Link href="/chat" className="transition-colors hover:text-foreground">
								AI 聊天
							</Link>
						</div>
					</div>
				</footer>
			</div>
		);
}

function isAdminEmail(email?: string | null): boolean {
	const list = (process.env.ADMIN_EMAILS ?? "")
		.split(",")
		.map((e) => e.trim().toLowerCase())
		.filter(Boolean);
	return Boolean(email) && list.includes(email!.toLowerCase());
}
