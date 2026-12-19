// Secrets (wrangler secret put / .dev.vars) are invisible to `wrangler types`,
// so declare them here. This merges into the generated Cloudflare.Env.
declare namespace Cloudflare {
	interface Env {
		AUTH_SECRET: string;
		/** "1" = accept unauthenticated connections (LOCAL DEV ONLY — never set in production). */
		ALLOW_DEV_AUTH?: string;
	}
}
