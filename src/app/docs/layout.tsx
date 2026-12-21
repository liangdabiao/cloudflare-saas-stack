import { SiteHeader } from "@/components/site-header";
import { DocsNav } from "@/components/docs-nav";

export default function DocsLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<div className="flex min-h-screen flex-col bg-background">
			<SiteHeader />
			<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 md:flex-row">
				<aside className="md:w-52 md:shrink-0">
					<div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
						cloudflare-saas-stack 文档
					</div>
					<DocsNav />
				</aside>
				<main className="min-w-0 flex-1">{children}</main>
			</div>
		</div>
	);
}
