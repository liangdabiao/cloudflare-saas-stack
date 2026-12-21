import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
	title: "Agent 制作入门:cloudflare-agent — cloudflare-saas-stack",
	description:
		"cloudflare-agent:基于 Cloudflare Agents SDK 的七个可运行 Agent 案例合集(chat / voice / email / browser / slack / rag / opc),全部 Free 计划实测部署,教你怎么做一个 Agent。",
};

const GITHUB_URL = "https://github.com/liangdabiao/cloudflare-agent";

const CASES = [
	{
		name: "chat-agent",
		ability: "流式聊天 + 服务端 / 客户端 / 人工审批 三种 tool + SQLite 消息持久化",
		url: "https://chat-agent.348349.xyz",
	},
	{
		name: "voice-agent",
		ability: "实时语音对话:STT(自动断句)→ LLM(含工具)→ TTS 逐句合成",
		url: "https://voice-agent.348349.xyz",
	},
	{
		name: "email-agent",
		ability: "邮件收发:出站签名路由、入站解析、自动回复、防死循环、安全回复验签",
		url: "https://email-agent.348349.xyz",
	},
	{
		name: "browser-agent",
		ability: "真实浏览器自动化:打开网页 / 读正文 / 页内 JS 求值",
		url: "https://browser-agent.348349.xyz",
	},
	{
		name: "slack-agent",
		ability: "多租户 Slack bot:私信 + @提及线程回复 + OAuth + 验签",
		url: "https://slack-agent.348349.xyz",
	},
	{
		name: "rag-agent",
		ability: "Agentic RAG:bge-m3 嵌入 + Vectorize 检索(做成 Agent 工具)+ 知识库管理面板",
		url: "https://rag-agent.348349.xyz",
	},
	{
		name: "opc-agent",
		ability: "接单交付经营系统:把一套人类 SOP 改造成 Agent(阶段流程 + 风险规则 + 模板 + 工作台)",
		url: "https://opc-agent.348349.xyz",
	},
];

const LEARN = [
	"Agents SDK / Durable Object:每个 Agent 一个有状态实例",
	"SQLite 持久化:消息 / 对话 / 收件记录 / 知识库 / 项目档案",
	"Agent 控制循环:streamText + tool + stopWhen",
	"三种 tool:服务端自动执行 / 客户端浏览器作答 / 人工审批(human-in-the-loop)",
	"withVoice mixin:STT、分句、TTS、打断检测、延迟指标",
	"真实浏览器自动化:Browser Rendering 绑定 + Puppeteer 工具编排",
	"邮件路由 resolver:地址路由 / 安全回复验签 / 兜底",
	"Slack 集成:OAuth 2.0、HMAC-SHA256 验签、team_id 多租户路由",
	"RAG:bge-m3 嵌入 + Vectorize 相似度检索 + 引用作答",
	"把人类 SOP 变成 Agent:哪些该做成确定性工具,哪些必须留给模型判断",
	"渐进式加载(模型驱动):起步只注入一份资料,其余由模型按需自取",
	"routeAgentRequest / routeAgentEmail:请求 → Agent 实例的路由",
];

const PITFALLS = [
	"workers-ai-provider 的流式重复 bug(每个 delta 发两次)→ 改用官方 agents/models/ai-sdk 的 createAI({ binding })",
	"模型付费墙:文档示例里的 kimi-k2.6、glm-5.3-flash 在 Free 计划直接报错;Free 可用对话模型:glm-4.7-flash、llama-4-scout-17b、llama-3.3-70b-instruct-fp8-fast",
	"全新 Agent 实例的 this.state 是 undefined → 永远写 this.state?.xxx ?? 默认值",
	"Agent 路由路径是 kebab-case:绑定名 ChatAgent → URL /agents/chat-agent/default",
	"send_email 只能发给已验证的收件地址(Email Routing → Destination addresses)",
	"入站邮件无法在本地测试,Email Service 只能把真实邮件路由到已部署的 Worker",
	"本地开发必须 wrangler login(Workers AI / send_email 绑定在本地也连远程)",
	"推理模型的 reasoning 不会进语音:TTS 只读 content,语音场景优先选非推理 fast 模型",
	"Code Mode 浏览器沙箱需要付费计划(错误 10195)→ Free 改走 @cloudflare/puppeteer + browser 绑定",
	"Browser Rendering Free 额度很紧(10 分钟/天、每 20 秒 1 个新浏览器、3 并发)→ 加重试且换 domcontentloaded 等待",
	"llama-4-scout 多步工具循环会把工具调用写进正文 → 多步工具场景用 glm-4.7-flash",
	"wrangler.jsonc 的 vars 会覆盖同名 secret(错误码 10053)→ 凭据一律走 secret,类型用接口合并补齐",
	"客户端 tool 的自动续跑会绕过 stopWhen 形成死循环 → 客户端 onToolCall 做续跑计数护栏",
	"Workers AI Free 每日 10,000 Neurons 烧完即 429,次日 UTC 0 点重置",
	"把 SOP 做成 Agent 时别把「判断」规则化:算术与字符串操作确定性化,语义判断留给模型",
	"LLM 的回答必须渲染 Markdown:marked(GFM)+ DOMPurify 白名单,并给表格/引用/代码块补样式",
];

const QUICKSTART = `# 0. 登录 Cloudflare(Workers AI 免 API key,但需要账号身份)
npx wrangler login

# 1. 聊天 Agent(最简单,从这里开始)
git clone https://github.com/liangdabiao/cloudflare-agent
cd cloudflare-agent/chat-agent && npm install && npx wrangler types && npm run dev
# 依次试试:
#   "What is the weather in Tokyo?"  → 服务端 tool
#   "What timezone am I in?"         → 客户端 tool
#   "What is 5000 times 3?"          → 人工审批 UI

# 2. 语音 Agent
cd ../voice-agent && npm install && npx wrangler types && npm run dev

# 3. 浏览器 Agent(Free 计划用 @cloudflare/puppeteer)
cd ../browser-agent && npm install && npx wrangler types && npm run dev

# 4. RAG Agent(需先建 Vectorize 索引)
cd ../rag-agent && npx wrangler vectorize create rag-knowledge-base --dimensions=1024 --metric=cosine

# 5. OPC 经营 Agent(不消耗 Workers AI 额度就能验证逻辑)
cd ../opc-agent && npm install && npx wrangler types && npm run dev && npm run test:logic`;

export default function AgentDocsPage() {
	return (
		<article className="max-w-none space-y-10">
			<header>
				<div className="text-xs font-medium uppercase tracking-wider text-violet-600 dark:text-violet-300">
					配套开源项目 · Agent 制作
				</div>
				<h1 className="mt-2 text-3xl font-bold tracking-tight">Agent 制作入门:cloudflare-agent</h1>
				<p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
					基于 Cloudflare Agents 官方文档实现的 <span className="font-medium text-foreground">七个可运行 Agent 案例合集</span>
					(chat / voice / email / browser / slack / rag / opc),用来学习和快速上手 Cloudflare Agents SDK。
					全部在 Cloudflare 免费计划实测部署、端到端验证过,全程不需要任何 LLM API key(用 Workers AI)。
				</p>
				<div className="mt-6 flex flex-wrap gap-3">
					<a
						href={GITHUB_URL}
						target="_blank"
						rel="noreferrer"
						className="inline-flex h-9 items-center rounded-md bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-4 text-sm font-medium text-white shadow hover:opacity-90"
					>
						GitHub 仓库:cloudflare-agent
					</a>
					<a
						href="#quickstart"
						className="inline-flex h-9 items-center rounded-md border border-border px-4 text-sm font-medium hover:bg-muted"
					>
						快速开始
					</a>
				</div>
			</header>

			<section className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-5 text-sm leading-relaxed">
				<strong className="text-violet-600 dark:text-violet-300">和 cloudflare-saas-stack 是什么关系?</strong>
				<br />
				<Link href="/docs" className="font-medium text-violet-600 hover:underline dark:text-violet-300">
					cloudflare-saas-stack
				</Link>
				解决的是「<span className="font-medium text-foreground">怎样做一个 AI SaaS</span>」——登录、配额、积分、管理后台、专属 Agent 工作台;
				cloudflare-agent 解决的是「<span className="font-medium text-foreground">怎样做一个 Agent</span>」——不同形态的 Agent 怎么接模型、调工具、记状态、上线。
				本站点 /chat 聊天页里的那个 ChatAgent,本质上就是 cloudflare-agent 的 chat-agent 案例 + SaaS 外壳;
				想给产品加语音、邮件、浏览器、知识库能力时,照着对应案例改即可。
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">七个案例一览</h2>
				<div className="mt-4 overflow-x-auto rounded-xl border border-border/60">
					<table className="w-full min-w-[640px] text-left text-sm">
						<thead>
							<tr className="border-b border-border/40 bg-muted/40">
								<th className="px-4 py-2 text-xs font-semibold">项目</th>
								<th className="px-4 py-2 text-xs font-semibold">能力</th>
								<th className="px-4 py-2 text-xs font-semibold">在线演示</th>
							</tr>
						</thead>
						<tbody>
							{CASES.map((c) => (
								<tr key={c.name} className="border-b border-border/40 last:border-0">
									<td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-medium text-foreground">
										{c.name}
									</td>
									<td className="px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">
										{c.ability}
									</td>
									<td className="whitespace-nowrap px-4 py-2.5 text-xs">
										<a
											href={c.url}
											target="_blank"
											rel="noreferrer"
											className="text-violet-600 hover:underline dark:text-violet-300"
										>
											{c.name}.348349.xyz ↗
										</a>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<p className="mt-3 text-xs leading-relaxed text-muted-foreground">
					每个子目录都有自己的 README,包含架构说明、核心概念速查表与常见问题。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">你会学到什么</h2>
				<ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
					{LEARN.map((item) => (
						<li key={item} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
							<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
							<span>{item}</span>
						</li>
					))}
				</ul>
			</section>

			<section id="quickstart">
				<h2 className="text-2xl font-bold tracking-tight">快速开始</h2>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					前置要求:Node.js 18+、Cloudflare 账号(Free 计划即可)。
				</p>
				<pre className="mt-3 overflow-x-auto rounded-xl bg-[#1f2329] p-4 text-xs leading-relaxed text-[#e6e6e6]">
					{QUICKSTART}
				</pre>
				<p className="mt-3 text-xs leading-relaxed text-muted-foreground">
					部署:带前端的案例(chat / voice / browser)用 <code className="rounded bg-muted px-1.5 py-0.5">npm run deploy</code>;
					纯 Worker(email / slack)用 <code className="rounded bg-muted px-1.5 py-0.5">npx wrangler deploy</code>。
					workers.dev 在部分网络不可达,建议用自定义域名(仓库 README 有 API 一条命令绑定方法)。
				</p>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">Free 计划实测踩坑精选</h2>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					官方文档不会告诉你、但实测一定会撞上的坑(完整 18 条见仓库 README):
				</p>
				<ul className="mt-4 space-y-2">
					{PITFALLS.map((p) => (
						<li key={p} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
							<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
							<span>{p}</span>
						</li>
					))}
				</ul>
			</section>

			<section>
				<h2 className="text-2xl font-bold tracking-tight">官方参考(收录在仓库内)</h2>
				<ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">
					<li>
						<span className="font-medium text-foreground">agents-starter-main:</span>
						Cloudflare 官方 Agents 入门模板,含流式聊天、服务端/客户端工具、审批、任务调度的完整接线方式。
					</li>
					<li>
						<span className="font-medium text-foreground">agentic-inbox-main:</span>
						Cloudflare 官方「Agentic Inbox」完整示例:自托管 AI 邮件客户端(Email Routing + Durable Object + R2 附件 + AI 回复草稿)。
					</li>
					<li className="text-xs">两者版权归 Cloudflare 官方所有,收录仅作学习对照。</li>
				</ul>
			</section>

			<div className="rounded-xl border border-border/60 bg-card p-5 text-sm">
				仓库地址:
				<a
					href={GITHUB_URL}
					target="_blank"
					rel="noreferrer"
					className="ml-1 font-medium text-violet-600 hover:underline dark:text-violet-300"
				>
					https://github.com/liangdabiao/cloudflare-agent
				</a>
				<div className="mt-2 text-xs text-muted-foreground">
					回到
					<Link href="/docs" className="mx-1 text-violet-600 hover:underline dark:text-violet-300">
						模板总览
					</Link>
					或
					<Link
						href="/docs/architecture"
						className="mx-1 text-violet-600 hover:underline dark:text-violet-300"
					>
						架构与核心流程
					</Link>
				</div>
			</div>
		</article>
	);
}
