import { auth } from "@/server/auth";
import { signAgentToken } from "@/lib/agent-token";
import { SiteHeader } from "@/components/site-header";
import { LoginCard } from "./login-card";
import { ChatClient } from "./chat-client";

// request-dependent (session + D1) — never prerender at build time
export const dynamic = "force-dynamic";

export default async function ChatPage() {
	const session = await auth();

	if (!session?.user?.id) {
		const githubEnabled = Boolean(
			process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET,
		);
		return (
			<div className="flex min-h-screen flex-col bg-background">
				<SiteHeader />
				<main className="flex flex-1 items-center justify-center px-4 py-10">
					<LoginCard githubEnabled={githubEnabled} />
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
