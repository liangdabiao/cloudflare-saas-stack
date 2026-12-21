"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
	{ href: "/docs", label: "模板总览" },
	{ href: "/docs/architecture", label: "架构与核心流程" },
	{ href: "/docs/quickstart", label: "快速开始" },
	{ href: "/docs/customize", label: "二次开发" },
];

/** 模板文档侧边导航(高亮当前页) */
export function DocsNav() {
	const pathname = usePathname();
	return (
		<nav className="flex flex-col gap-1 text-sm">
			{ITEMS.map((item) => {
				const active = pathname === item.href;
				return (
					<Link
						key={item.href}
						href={item.href}
						className={`rounded-lg px-3 py-2 transition-colors ${
							active
								? "bg-violet-500/10 font-medium text-violet-600 dark:text-violet-300"
								: "text-muted-foreground hover:bg-muted hover:text-foreground"
						}`}
					>
						{item.label}
					</Link>
				);
			})}
			<a
				href="https://github.com/liangdabiao/cloudflare-saas-stack"
				target="_blank"
				rel="noreferrer"
				className="mt-2 rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
			>
				GitHub 仓库 ↗
			</a>
		</nav>
	);
}
