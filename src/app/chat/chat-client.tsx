"use client";

import { Button } from "@/components/ui/button";
import { useAgent } from "agents/react";
import { useAgentChat, getToolApproval } from "@cloudflare/ai-chat/react";
import { Bot, Send, Sparkles, Trash2, User, Wrench } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";

type ChatClientProps = {
	userId: string;
	userName: string;
	/** Agent worker origin, e.g. http://localhost:8787 or https://xxx.workers.dev */
	agentUrl: string;
	/** Short-lived HMAC token authorizing this user's connection */
	token: string;
};

const suggestions = [
	"现在几点了?我是什么时区?",
	"查一下巴黎现在的天气",
	"帮我计算 5000 × 3",
];

export function ChatClient({ userId, userName, agentUrl, token }: ChatClientProps) {
	const [input, setInput] = useState("");
	const bottomRef = useRef<HTMLDivElement>(null);

	// PartySocket wants a bare host (no protocol); ws/wss is inferred from
	// the page's own protocol (http→ws, https→wss).
	const host = useMemo(
		() => agentUrl.replace(/^https?:\/\//, "").replace(/\/+$/, ""),
		[agentUrl],
	);

	const agent = useAgent({
		agent: "chat-agent",
		name: userId,
		host,
		query: { token },
	});

	const {
		messages,
		sendMessage,
		clearHistory,
		addToolApprovalResponse,
		status,
	} = useAgentChat({
		agent,
		// Client-side tools (tools with no server execute function)
		onToolCall: async ({ toolCall, addToolOutput }) => {
			if (toolCall.toolName === "getUserTimezone") {
				addToolOutput({
					toolCallId: toolCall.toolCallId,
					output: {
						timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
						localTime: new Date().toLocaleTimeString(),
					},
				});
			}
		},
	});

	const streaming = status === "streaming" || status === "submitted";

	function submit(text: string) {
		const trimmed = text.trim();
		if (!trimmed || streaming) return;
		sendMessage({ text: trimmed });
		setInput("");
		requestAnimationFrame(() =>
			bottomRef.current?.scrollIntoView({ behavior: "smooth" }),
		);
	}

	return (
		<>
			{/* App bar */}
			<div className="flex h-14 shrink-0 items-center justify-between border-b border-border/60 px-4">
				<div className="flex items-center gap-3">
					<Button variant="ghost" size="sm" asChild>
						<Link href="/">← 返回</Link>
					</Button>
					<div className="flex items-center gap-2">
						<span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white">
							<Bot className="h-4.5 w-4.5" size={18} />
							<span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
						</span>
						<div>
							<div className="text-sm font-semibold leading-none">AI 助手</div>
							<div className="mt-0.5 text-[11px] text-muted-foreground">
								持久记忆 · 工具调用 · {userName}
							</div>
						</div>
					</div>
				</div>
				<Button variant="ghost" size="sm" onClick={clearHistory}>
					<Trash2 className="h-4 w-4" />
					清空对话
				</Button>
			</div>

			{/* Messages */}
			<div className="flex-1 overflow-y-auto">
				<div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
					{messages.length === 0 && (
						<div className="my-auto flex flex-col items-center pb-16 pt-10 text-center">
							<div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/25">
								<Sparkles className="h-8 w-8" />
							</div>
							<h2 className="mt-5 text-xl font-semibold">
								开始与你的专属 Agent 对话
							</h2>
							<p className="mt-2 max-w-md text-sm text-muted-foreground">
								对话历史会持久保存在 Cloudflare Durable Objects 中,随时回来继续。
							</p>
							<div className="mt-6 flex flex-wrap items-center justify-center gap-2">
								{suggestions.map((s) => (
									<button
										key={s}
										type="button"
										onClick={() => submit(s)}
										className="rounded-full border border-border/60 bg-card px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-violet-500/40 hover:text-foreground"
									>
										{s}
									</button>
								))}
							</div>
						</div>
					)}

					{messages.map((msg) => {
						const isUser = msg.role === "user";
						return (
							<div
								key={msg.id}
								className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}
							>
								<span
									className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${
										isUser
											? "bg-zinc-700 dark:bg-zinc-300 dark:text-zinc-900"
											: "bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500"
									}`}
								>
									{isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
								</span>
								<div
									className={`max-w-[80%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed ${
										isUser
											? "rounded-tr-sm bg-gradient-to-br from-indigo-500 to-violet-600 text-white"
											: "rounded-tl-sm border border-border/60 bg-card"
									}`}
								>
									{msg.parts.map((part, i) => {
										if (part.type === "text") {
											return (
												<span key={i} className="whitespace-pre-wrap">
													{part.text}
												</span>
											);
										}

										const partState = (part as { state?: string }).state;
										const toolCallId = (part as { toolCallId?: string }).toolCallId;
										const toolName = (part as { toolName?: string }).toolName;

										// Approval UI for tools that need confirmation
										if (partState === "approval-requested") {
											const approval = getToolApproval(part);
											if (!approval) return null;
											return (
												<div
													key={toolCallId ?? i}
													className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3"
												>
													<div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
														<Wrench className="h-3.5 w-3.5" />
														请求执行:{toolName}
													</div>
													<pre className="my-2 overflow-x-auto rounded-lg bg-background/60 p-2 text-[11px]">
														{JSON.stringify((part as { input?: unknown }).input, null, 2)}
													</pre>
													<div className="flex gap-2">
														<Button
															size="sm"
															className="h-7 bg-gradient-to-r from-indigo-500 to-violet-600 text-white"
															onClick={() =>
																addToolApprovalResponse({ id: approval.id, approved: true })
															}
														>
															允许执行
														</Button>
														<Button size="sm" variant="outline" className="h-7" onClick={() =>
															addToolApprovalResponse({ id: approval.id, approved: false })
														}>
															拒绝
														</Button>
													</div>
												</div>
											);
										}

										// Completed tool results
										if (partState === "output-available") {
											return (
												<details
													key={toolCallId ?? i}
													className="rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs"
												>
													<summary className="cursor-pointer text-muted-foreground">
														🛠 {toolName} 执行结果
													</summary>
													<pre className="mt-1.5 overflow-x-auto text-[11px]">
														{JSON.stringify((part as { output?: unknown }).output, null, 2)}
													</pre>
												</details>
											);
										}

										return null;
									})}
									{!isUser && streaming && iAmLast(messages, msg.id) && (
										<span className="inline-flex gap-1 pt-1">
											<span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:0ms]" />
											<span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:150ms]" />
											<span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:300ms]" />
										</span>
									)}
								</div>
							</div>
						);
					})}
					<div ref={bottomRef} />
				</div>
			</div>

			{/* Composer */}
			<div className="shrink-0 border-t border-border/60 bg-background/80 px-4 py-3 backdrop-blur">
				<form
					className="mx-auto flex w-full max-w-3xl items-center gap-2"
					onSubmit={(e) => {
						e.preventDefault();
						submit(input);
					}}
				>
					<input
						className="h-11 flex-1 rounded-xl border border-input bg-card px-4 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-violet-500/60 focus-visible:ring-2 focus-visible:ring-violet-500/20"
						placeholder="给 Agent 发送消息…"
						value={input}
						onChange={(e) => setInput(e.target.value)}
						disabled={streaming}
					/>
					<Button
						type="submit"
						size="icon"
						className="h-11 w-11 shrink-0 bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-500/25 hover:opacity-90"
						disabled={streaming || !input.trim()}
					>
						<Send className="h-4 w-4" />
					</Button>
				</form>
				<p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-muted-foreground">
					会话由 Cloudflare Durable Objects 持久化保存
				</p>
			</div>
		</>
	);
}

// show the typing dots only while the newest assistant message is still empty
function iAmLast(
	messages: { id: string; role: string }[],
	id: string,
): boolean {
	const last = messages[messages.length - 1];
	return last?.id === id;
}
