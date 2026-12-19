"use client";

import { Button } from "@/components/ui/button";
import { useAgent } from "agents/react";
import { useAgentChat, getToolApproval } from "@cloudflare/ai-chat/react";
import Link from "next/link";
import { useMemo, useState } from "react";

type ChatClientProps = {
	userId: string;
	userName: string;
	/** Agent worker origin, e.g. http://localhost:8787 or https://xxx.workers.dev */
	agentUrl: string;
	/** Short-lived HMAC token authorizing this user's connection */
	token: string;
};

export function ChatClient({ userId, userName, agentUrl, token }: ChatClientProps) {
	const [input, setInput] = useState("");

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
	}

	return (
		<main className="flex min-h-screen flex-col items-center bg-background p-4">
			<div className="flex w-full max-w-2xl items-center justify-between pb-4">
				<div>
					<h1 className="text-lg font-semibold">AI Chat</h1>
					<p className="text-sm text-zinc-500">
						{userName} 的专属 Agent · 会话持久化在 Cloudflare Durable Objects
					</p>
				</div>
				<div className="flex gap-2">
					<Button variant="outline" size="sm" onClick={clearHistory}>
						Clear
					</Button>
					<Button variant="ghost" size="sm" asChild>
						<Link href="/">← Home</Link>
					</Button>
				</div>
			</div>

			<div className="flex w-full max-w-2xl flex-1 flex-col gap-3 overflow-y-auto rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
				{messages.length === 0 && (
					<p className="my-auto text-center text-sm text-zinc-500">
						Try: &quot;What&apos;s the weather in Paris?&quot; ·
						&quot;What timezone am I in?&quot; ·
						&quot;What is 5000 times 3?&quot; (needs approval)
					</p>
				)}
				{messages.map((msg) => (
					<div
						key={msg.id}
						className={
							msg.role === "user"
								? "self-end rounded-lg bg-zinc-800 px-3 py-2 text-white dark:bg-zinc-200 dark:text-zinc-900"
								: "self-start rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-800"
						}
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

							// Render approval UI for tools that need confirmation
							if (partState === "approval-requested") {
								const approval = getToolApproval(part);
								if (!approval) return null;
								return (
									<div key={toolCallId ?? i} className="mt-2 text-sm">
										<p>
										Approve <strong>{(part as { toolName?: string }).toolName}</strong>?
										</p>
										<pre className="my-1 overflow-x-auto rounded bg-zinc-100 p-2 text-xs dark:bg-zinc-900">
											{JSON.stringify((part as { input?: unknown }).input, null, 2)}
										</pre>
										<div className="flex gap-2">
											<Button
												size="sm"
												onClick={() =>
													addToolApprovalResponse({ id: approval.id, approved: true })
												}
											>
												Approve
											</Button>
											<Button
												size="sm"
												variant="destructive"
												onClick={() =>
													addToolApprovalResponse({ id: approval.id, approved: false })
												}
											>
												Reject
											</Button>
										</div>
									</div>
								);
							}

							// Show completed tool results
							if (partState === "output-available") {
								return (
									<details key={toolCallId ?? i} className="mt-2 text-xs">
										<summary className="cursor-pointer text-zinc-500">
											{(part as { toolName?: string }).toolName} result
										</summary>
										<pre className="mt-1 overflow-x-auto rounded bg-zinc-100 p-2 dark:bg-zinc-900">
											{JSON.stringify((part as { output?: unknown }).output, null, 2)}
										</pre>
									</details>
								);
							}

							return null;
						})}
					</div>
				))}
			</div>

			<form
				className="flex w-full max-w-2xl gap-2 pt-4"
				onSubmit={(e) => {
					e.preventDefault();
					submit(input);
				}}
			>
				<input
					className="h-9 flex-1 rounded-md border border-zinc-300 bg-transparent px-3 text-sm dark:border-zinc-700"
					placeholder="Say something to your agent…"
					value={input}
					onChange={(e) => setInput(e.target.value)}
					disabled={streaming}
				/>
				<Button type="submit" disabled={streaming || !input.trim()}>
					Send
				</Button>
			</form>
		</main>
	);
}
