import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db";
import { users } from "@/server/db/schema";
import { hashPassword } from "@/lib/password";

const registerSchema = z.object({
	name: z.string().trim().min(1, "昵称不能为空").max(50),
	email: z.string().trim().toLowerCase().email("邮箱格式不正确"),
	password: z.string().min(8, "密码至少 8 位").max(100),
});

export async function POST(request: Request) {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return Response.json({ error: "请求格式错误" }, { status: 400 });
	}

	const parsed = registerSchema.safeParse(body);
	if (!parsed.success) {
		return Response.json(
			{ error: parsed.error.issues[0]?.message ?? "输入不合法" },
			{ status: 400 },
		);
	}
	const { name, email, password } = parsed.data;

	const db = getDb();
	const [existing] = await db
		.select({ id: users.id })
		.from(users)
		.where(eq(users.email, email))
		.limit(1);

	if (existing) {
		return Response.json(
			{ error: "该邮箱已被注册,请直接登录" },
			{ status: 409 },
		);
	}

	const passwordHash = await hashPassword(password);
	await db.insert(users).values({ name, email, passwordHash });

	return Response.json({ ok: true }, { status: 201 });
}
