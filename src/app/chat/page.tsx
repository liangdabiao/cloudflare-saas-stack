import { Bot, LogIn } from "lucide-react";
import { auth, signIn } from "@/server/auth";
import { signAgentToken } from "@/lib/agent-token";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { ChatClient } from "./chat-client";

// request-dependent (session + D1) — never prerender at build time
export const dynamic = "force-dynamic";

export default async function ChatPage() {
	const session = await auth();

	if (!session?.user?.id) {
		return (
			<div className="flex min-h-screen flex-col bg-background">
				<SiteHeader />
				<main className="flex flex-1 items-center justify-center px-4">
					<div className="w-full max-w-sm rounded-2xl border border-border/60 bg-card p-8 text-center shadow-sm">
						<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/25">
							<Bot className="h-7 w-7" />
						</div>
						<h1 className="mt-5 text-lg font-semibold">登录后开始对话</h1>
						<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
							每位用户拥有一个独立、带持久记忆的 AI Agent。
						</p>
						<form
							className="mt-6"
							action={async () => {
								"use server";
								await signIn("google");
							}}
						>
							<Button className="w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white hover:opacity-90">
								<LogIn className="h-4 w-4" />
								使用 Google 登录
							</Button>
						</form>
					</div>
				</main>
			</div>
		);
	}

	const secret = process.env.AUTH_SECRET;
	if (!secret) {
		throw new Error("AUTH_SECRET is not configured");
	}
	const agentUrl = process.env.AGENT_URL;
	if (!agentUrl) {
		throw new Error(
			"AGENT_URL is not configured (e.g. http://localhost:8787 in dev, or your deployed agent worker URL in production)",
		);
	}

	// Short-lived proof that this browser may talk to the agent instance
	// named after this user's id (verified by the agent worker).
	const token = await signAgentToken(session.user.id, secret);

	return (
		<div className="flex h-screen flex-col bg-background">
			<SiteHeader user={session.user} />
			<ChatClient
				userId={session.user.id}
				userName={session.user.name ?? session.user.email ?? "friend"}
				agentUrl={agentUrl}
				token={token}
			/>
		</div>
	);
}
