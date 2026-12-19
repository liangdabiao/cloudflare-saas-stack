import { AIChatAgent } from "@cloudflare/ai-chat";
import { callable, routeAgentRequest } from "agents";
import { createWorkersAI } from "workers-ai-provider";
import {
	convertToModelMessages,
	pruneMessages,
	stepCountIs,
	streamText,
	tool,
} from "ai";
import { z } from "zod";
import { verifyAgentToken } from "../../shared/agent-token";

export class ChatAgent extends AIChatAgent {
	// per-message delete from the chat UI (history management)
	@callable()
	async deleteChatMessages(ids: string[]) {
		if (!Array.isArray(ids) || ids.length === 0) return { deleted: 0 };
		await this.sessions.session().deleteMessages(ids);
		return { deleted: ids.length };
	}

	async onChatMessage() {
		// daily quota check — one unit per user message
		const quota = Number(this.env.QUOTA_DAILY ?? "50");
		try {
			const day = new Date().toISOString().slice(0, 10);
			const row = await this.env.DB.prepare(
				"SELECT count FROM chat_usage WHERE userId = ? AND day = ?",
			)
				.bind(this.name, day)
				.first<{ count: number }>();
			const used = row?.count ?? 0;
			if (used >= quota) {
				return quotaExceededStream(quota);
			}
			await this.env.DB.prepare(
				`INSERT INTO chat_usage (userId, day, count) VALUES (?, ?, 1)
				 ON CONFLICT(userId, day) DO UPDATE SET count = count + 1`,
			)
				.bind(this.name, day)
				.run();
		} catch (e) {
			// quota bookkeeping must never break chatting
			console.error("quota check failed:", e);
		}

		const workersai = createWorkersAI({ binding: this.env.AI });

		const result = streamText({
			model: workersai(this.env.MODEL || "@cf/meta/llama-4-scout-17b-16e-instruct"),
			system:
				"You are a helpful assistant. You can check the weather, " +
				"get the user's timezone, and run calculations. " +
				"Always reply in the same language the user writes in.",
			messages: pruneMessages({
				messages: await convertToModelMessages(this.messages),
				toolCalls: "before-last-2-messages",
			}),
			tools: {
				// Server-side tool: runs automatically on the server
				getWeather: tool({
					description: "Get the current weather for a city",
					inputSchema: z.object({
						city: z.string().describe("City name"),
					}),
					execute: async ({ city }) => {
						// Replace with a real weather API in production
						const conditions = ["sunny", "cloudy", "rainy"];
						const temp = Math.floor(Math.random() * 30) + 5;
						return {
							city,
							temperature: temp,
							condition:
								conditions[Math.floor(Math.random() * conditions.length)],
						};
					},
				}),

				// Client-side tool: no execute function — the browser handles it
				getUserTimezone: tool({
					description: "Get the user's timezone from their browser",
					inputSchema: z.object({}),
				}),

				// Approval tool: requires user confirmation before executing
				calculate: tool({
					description:
						"Perform a math calculation with two numbers. " +
						"Requires user approval for large numbers.",
					inputSchema: z.object({
						a: z.coerce.number().describe("First number"),
						b: z.coerce.number().describe("Second number"),
						operator: z
							.enum(["+", "-", "*", "/", "%"])
							.describe("Arithmetic operator"),
					}),
					needsApproval: async ({ a, b }) =>
						Math.abs(a) > 1000 || Math.abs(b) > 1000,
					execute: async ({ a, b, operator }) => {
						const ops = {
							"+": (x: number, y: number) => x + y,
							"-": (x: number, y: number) => x - y,
							"*": (x: number, y: number) => x * y,
							"/": (x: number, y: number) => x / y,
							"%": (x: number, y: number) => x % y,
						};
						if (operator === "/" && b === 0) {
							return { error: "Division by zero" };
						}
						return {
							expression: `${a} ${operator} ${b}`,
							result: ops[operator](a, b),
						};
					},
				}),
			},
			stopWhen: stepCountIs(5),
		});

		return result.toUIMessageStreamResponse();
	}
}

export default {
	async fetch(request, env) {
		const response = await routeAgentRequest<Cloudflare.Env>(request, env, {
			cors: true,
			// The instance name in the URL is the NextAuth user id; the token
			// must be signed for exactly that user (see shared/agent-token.ts).
			onBeforeRequest: async (request, route) => {
				if (await isAuthorized(request, env, route.name)) return;
				return new Response("Unauthorized", { status: 401 });
			},
			onBeforeConnect: async (request, route) => {
				if (await isAuthorized(request, env, route.name)) return;
				return new Response("Unauthorized", { status: 401 });
			},
		});
		return response || new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Cloudflare.Env>;

async function isAuthorized(
	request: Request,
	env: Cloudflare.Env,
	instanceName: string,
): Promise<boolean> {
	// Local-dev escape hatch only — never set ALLOW_DEV_AUTH in production.
	if (env.ALLOW_DEV_AUTH === "1") return true;
	const url = new URL(request.url);
	const token = url.searchParams.get("token");
	return verifyAgentToken(token, env.AUTH_SECRET, instanceName);
}

// Hand-rolled UI message stream telling the user their daily quota is used up
// (same wire format as `result.toUIMessageStreamResponse()`).
function quotaExceededStream(quota: number): Response {
	const delta =
		`⏰ 今日免费额度(${quota} 条消息)已用完,明天再来吧!` +
		`\n如需提升额度,请联系管理员调整 QUOTA_DAILY 配置。`;
	const parts = [
		{ type: "start", messageId: "quota-exceeded" },
		{ type: "text-start", id: "quota-text" },
		{ type: "text-delta", id: "quota-text", delta },
		{ type: "text-end", id: "quota-text" },
		{ type: "finish" },
	];
	const body =
		parts.map((p) => `data: ${JSON.stringify(p)}`).join("\n") + "\n\n";
	return new Response(body, {
		status: 200,
		headers: {
			"content-type": "text/event-stream",
			"x-vercel-ai-ui-message-stream": "v1",
			"cache-control": "no-cache",
		},
	});
}
