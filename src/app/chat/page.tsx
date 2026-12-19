import { Button } from "@/components/ui/button";
import { auth, signIn } from "@/server/auth";
import { signAgentToken } from "@/lib/agent-token";
import { ChatClient } from "./chat-client";

// request-dependent (session + D1) — never prerender at build time
export const dynamic = "force-dynamic";

export default async function ChatPage() {
	const session = await auth();

	if (!session?.user?.id) {
		return (
			<main className="flex min-h-screen flex-col items-center justify-center gap-4">
				<p>Login to get your own persistent AI Agent</p>
				<form
					action={async () => {
						"use server";
						await signIn("google");
					}}
				>
					<Button>Login with Google</Button>
				</form>
			</main>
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
		<ChatClient
			userId={session.user.id}
			userName={session.user.name ?? session.user.email ?? "friend"}
			agentUrl={agentUrl}
			token={token}
		/>
	);
}
