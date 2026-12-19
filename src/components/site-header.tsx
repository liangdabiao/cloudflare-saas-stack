import Link from "next/link";
import { LogIn, LogOut, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/lib/theme/theme-toggle";

type SiteHeaderProps = {
	user?: { name?: string | null; email?: string | null } | null;
	logoutAction?: () => Promise<void>;
};

// 顶部导航:未登录展示"登录"按钮;登录后展示用户与退出入口。
export function SiteHeader({ user, logoutAction }: SiteHeaderProps) {
	return (
		<header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur">
			<div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
				<Link href="/" className="flex items-center gap-2 font-semibold">
					<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-sm">
						<Sparkles className="h-4.5 w-4.5" size={18} />
					</span>
					<span className="tracking-tight">Cloudflare SaaS</span>
				</Link>

				<nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
					<Link href="/#features" className="transition-colors hover:text-foreground">
						功能
					</Link>
					<Link href="/chat" className="transition-colors hover:text-foreground">
						AI 聊天
					</Link>
					<a
						href="https://github.com/liangdabiao/cloudflare-saas-stack"
						target="_blank"
						rel="noreferrer"
						className="transition-colors hover:text-foreground"
					>
						GitHub
					</a>
				</nav>

				<div className="flex items-center gap-2">
					<ThemeToggle />
					{user ? (
						<>
							<span className="hidden max-w-[160px] truncate text-sm text-muted-foreground sm:inline">
								{user.name ?? user.email}
							</span>
							{logoutAction && (
								<form action={logoutAction}>
									<Button variant="ghost" size="sm" type="submit">
										<LogOut className="h-4 w-4" />
										退出
									</Button>
								</form>
							)}
						</>
					) : (
						<Button size="sm" asChild>
							<Link href="/chat">
								<LogIn className="h-4 w-4" />
								登录
							</Link>
						</Button>
					)}
				</div>
			</div>
		</header>
	);
}
