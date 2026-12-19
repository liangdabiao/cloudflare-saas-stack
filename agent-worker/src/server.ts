import { AIChatAgent } from "@cloudflare/ai-chat";
import { routeAgentRequest } from "agents";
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
	async onChatMessage() {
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
