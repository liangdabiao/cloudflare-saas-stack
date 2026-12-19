"use server";

import { AuthError } from "next-auth";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { signIn } from "@/server/auth";
import { getDb } from "@/server/db";
import { users } from "@/server/db/schema";
import { hashPassword } from "@/lib/password";

const registerSchema = z.object({
	name: z.string().trim().min(1, "昵称不能为空").max(50),
	email: z.string().trim().toLowerCase().email("邮箱格式不正确"),
	password: z.string().min(8, "密码至少 8 位").max(100),
});

export async function googleSignIn(): Promise<void> {
	await signIn("google");
}

export async function githubSignIn(): Promise<void> {
	await signIn("github");
}

export async function credentialsSignIn(
	formData: FormData,
): Promise<{ error?: string }> {
	try {
		await signIn("credentials", {
			email: formData.get("email"),
			password: formData.get("password"),
			redirectTo: "/chat",
		});
	} catch (e) {
		// 登录失败(凭证错误)返回表单;NEXT_REDIRECT 必须继续抛出完成跳转
		if (e instanceof AuthError) return { error: "邮箱或密码不正确" };
		throw e;
	}
	return {};
}

export async function registerAndSignIn(
	formData: FormData,
): Promise<{ error?: string }> {
	const parsed = registerSchema.safeParse({
		name: formData.get("name"),
		email: formData.get("email"),
		password: formData.get("password"),
	});
	if (!parsed.success) {
		return { error: parsed.error.issues[0]?.message ?? "输入不合法" };
	}

	const db = getDb();
	const [existing] = await db
		.select({ id: users.id })
		.from(users)
		.where(eq(users.email, parsed.data.email))
		.limit(1);
	if (existing) {
		return { error: "该邮箱已被注册,请直接登录" };
	}

	const passwordHash = await hashPassword(parsed.data.password);
	await db.insert(users).values({
		name: parsed.data.name,
		email: parsed.data.email,
		passwordHash,
	});

	try {
		await signIn("credentials", {
			email: parsed.data.email,
			password: parsed.data.password,
			redirectTo: "/chat",
		});
	} catch (e) {
		if (e instanceof AuthError) return { error: "注册成功,但自动登录失败,请手动登录" };
		throw e;
	}
	return {};
}
