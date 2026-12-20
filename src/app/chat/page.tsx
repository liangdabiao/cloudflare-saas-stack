import { eq } from "drizzle-orm";
import { auth } from "@/server/auth";
import { getDb } from "@/server/db";
import { chatUsage, users } from "@/server/db/schema";
import { signAgentToken } from "@/lib/agent-token";
import { SiteHeader } from "@/components/site-header";
import { logoutAction } from "./actions";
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
		const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY || undefined;
		return (
			<div className="flex min-h-screen flex-col bg-background">
				<SiteHeader />
				<main className="flex flex-1 items-center justify-center px-4 py-10">
					<LoginCard githubEnabled={githubEnabled} turnstileSiteKey={turnstileSiteKey} />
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

	const userId = session.user.id;
	const isAdmin = isAdminEmail(session.user?.email);

	// fresh profile + today's usage straight from D1 (session JWT may be stale
	// after profile edits)
	const db = getDb();
	const [user] = await db
		.select({ name: users.name, image: users.image })
		.from(users)
		.where(eq(users.id, userId))
		.limit(1);

	const day = new Date().toISOString().slice(0, 10);
	const [usage] = await db
		.select({ count: chatUsage.count })
		.from(chatUsage)
		.where(eq(chatUsage.userId, userId))
		.limit(1);
	const usedToday = usage?.count ?? 0;
	const quotaDaily = Number(process.env.QUOTA_DAILY ?? "50");

	const { getBalance } = await import("@/server/points");
	const pointsBalance = await getBalance(userId);

	// Short-lived proof that this browser may talk to the agent instance
	// named after this user's id (verified by the agent worker).
	const token = await signAgentToken(userId, secret);

	return (
		<div className="flex h-screen flex-col bg-background">
			<SiteHeader
				user={{ name: user?.name, email: session.user.email }}
				isAdmin={isAdmin}
				logoutAction={logoutAction}
			/>
			<ChatClient
				userId={userId}
				userName={user?.name ?? session.user.email ?? "friend"}
				avatarUrl={user?.image ?? null}
				agentUrl={agentUrl}
				token={token}
				usage={{ used: usedToday, quota: quotaDaily }}
				pointsBalance={pointsBalance}
			/>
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
