import NextAuth from "next-auth";
import type { Session } from "next-auth";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { getDb } from "./db";

// NextAuth is initialized lazily on first use so that the D1 binding (which
// needs a request context via getCloudflareContext) is resolved at request
// time, not at module load. The beta's own types are strict/overloaded, so
// the thin wrappers below are typed pragmatically.
let cached: ReturnType<typeof init> | undefined;
function init() {
	return NextAuth({
		trustHost: true,
		adapter: DrizzleAdapter(getDb()),
		providers: [Google],
	});
}

function instance() {
	if (!cached) cached = init();
	return cached;
}

export const handlers = {
	GET: (...args: any[]) => (instance().handlers.GET as any)(...args),
	POST: (...args: any[]) => (instance().handlers.POST as any)(...args),
};

export const auth = (...args: any[]) =>
	(instance().auth as any)(...args) as Promise<Session | null>;

export const signIn = (...args: any[]) => (instance().signIn as any)(...args);

export const signOut = (...args: any[]) => (instance().signOut as any)(...args);
