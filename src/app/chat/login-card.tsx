"use client";

import { Button } from "@/components/ui/button";
import { Turnstile } from "@/components/turnstile";
import { Mail, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { credentialsSignIn, githubSignIn, googleSignIn, registerAndSignIn } from "./actions";

type LoginCardProps = {
	githubEnabled: boolean;
	turnstileSiteKey?: string;
};

type Mode = "signin" | "register";

// 登录/注册卡片:OAuth 按钮 + 邮箱密码(登录与注册共用一张卡)。
// turnstileSiteKey 配置后,邮箱表单需要先通过 Turnstile 人机验证。
export function LoginCard({ githubEnabled, turnstileSiteKey }: LoginCardProps) {
	const router = useRouter();
	const [mode, setMode] = useState<Mode>("signin");
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [tsToken, setTsToken] = useState<string | null>(null);
	const [tsReset, setTsReset] = useState(0);

	async function submit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		setError(null);
		setPending(true);
		try {
			const formData = new FormData(e.currentTarget);
			if (turnstileSiteKey) formData.set("turnstileToken", tsToken ?? "");
			const res =
				mode === "register"
					? await registerAndSignIn(formData)
					: await credentialsSignIn(formData);
			if (res?.error) {
				setError(res.error);
				setPending(false);
				// server consumed the one-time token → force a fresh challenge
				if (turnstileSiteKey) setTsReset((n) => n + 1);
				return;
			}
			// 成功时 server action 内部已完成跳转
			router.push("/chat");
			router.refresh();
		} catch {
			setPending(false);
		}
	}

	const emailButtonDisabled =
		pending || Boolean(turnstileSiteKey && !tsToken);

	return (
		<div className="w-full max-w-sm rounded-2xl border border-border/60 bg-card p-8 shadow-sm">
			<div className="text-center">
				<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/25">
					<User className="h-7 w-7" />
				</div>
				<h1 className="mt-5 text-lg font-semibold">
					{mode === "signin" ? "登录后开始对话" : "创建你的账号"}
				</h1>
				<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
					每位用户拥有一个独立、带持久记忆的 AI Agent。
				</p>
			</div>

			{/* OAuth */}
			<div className="mt-6 space-y-2">
				<form action={googleSignIn}>
					<Button variant="outline" className="w-full" type="submit">
						<svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
							<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z" />
							<path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
							<path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18A10.97 10.97 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84Z" />
							<path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
						</svg>
						使用 Google 登录
					</Button>
				</form>
				{githubEnabled && (
					<form action={githubSignIn}>
						<Button variant="outline" className="w-full" type="submit">
							<svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
								<path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.26.8-.58v-2.04c-3.34.73-4.04-1.6-4.04-1.6-.55-1.4-1.34-1.77-1.34-1.77-1.1-.75.08-.73.08-.73 1.2.08 1.85 1.24 1.85 1.24 1.08 1.85 2.83 1.31 3.52 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.9 1.23 3.22 0 4.61-2.8 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.2.7.82.58A12 12 0 0 0 12 .3Z" />
							</svg>
							使用 GitHub 登录
						</Button>
					</form>
				)}
			</div>

			<div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
				<span className="h-px flex-1 bg-border" />
				或使用邮箱{mode === "signin" ? "登录" : "注册"}
				<span className="h-px flex-1 bg-border" />
			</div>

			<form className="space-y-3" onSubmit={submit}>
				{mode === "register" && (
					<input
						className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-violet-500/60"
						placeholder="昵称"
						name="name"
						maxLength={50}
					/>
				)}
				<input
					className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-violet-500/60"
					placeholder="邮箱"
					type="email"
					name="email"
					required
				/>
				<input
					className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-violet-500/60"
					placeholder={mode === "register" ? "密码(至少 8 位)" : "密码"}
					type="password"
					name="password"
					required
					minLength={mode === "register" ? 8 : undefined}
				/>
				{turnstileSiteKey && (
					<Turnstile
						siteKey={turnstileSiteKey}
						onToken={setTsToken}
						resetSignal={tsReset}
					/>
				)}
				{error && <p className="text-xs text-destructive">{error}</p>}
				<Button
					className="w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white hover:opacity-90"
					type="submit"
					disabled={emailButtonDisabled}
				>
					<Mail className="h-4 w-4" />
					{pending ? "处理中…" : mode === "signin" ? "邮箱登录" : "注册并登录"}
				</Button>
			</form>

			<p className="mt-4 text-center text-xs text-muted-foreground">
				{mode === "signin" ? (
					<>
						还没有账号?{" "}
						<button
							type="button"
							className="text-violet-500 hover:underline"
							onClick={() => { setMode("register"); setError(null); }}
						>
							免费注册
						</button>
					</>
				) : (
					<>
						已有账号?{" "}
						<button
							type="button"
							className="text-violet-500 hover:underline"
							onClick={() => { setMode("signin"); setError(null); }}
						>
							直接登录
						</button>
					</>
				)}
			</p>
		</div>
	);
}
