"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  destroySession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";

export type AuthFormState = { error?: string } | null;

const registerSchema = z.object({
  name: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.string().trim().toLowerCase().email("Email không hợp lệ"),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9,10}$/, "Số điện thoại không hợp lệ (ví dụ 0912345678)"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});

export async function registerAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { name, email, phone, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Email này đã được đăng ký. Bạn hãy đăng nhập." };
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone,
      passwordHash: await hashPassword(password),
      role: "CUSTOMER",
    },
    select: { id: true, name: true, email: true, role: true },
  });

  await createSession(user);
  redirect("/tai-khoan/don-hang");
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  // Báo lỗi chung cho cả hai trường hợp để không tiết lộ email nào đã tồn tại
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "Email hoặc mật khẩu không đúng." };
  }

  await createSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });

  const next = formData.get("next");
  redirect(
    // Chỉ cho quay về trang trong web: "//x.com" hay "/\x.com" trình duyệt
    // hiểu là sang tên miền khác, nên chặn luôn.
    typeof next === "string" && /^\/(?![/\\])/.test(next)
      ? next
      : user.role === "ADMIN"
        ? "/admin"
        : "/tai-khoan/don-hang",
  );
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
