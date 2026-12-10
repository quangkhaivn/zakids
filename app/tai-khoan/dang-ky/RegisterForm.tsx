"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { registerAction, type AuthFormState } from "@/app/actions/auth";

export default function RegisterForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    registerAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <label className="block">
        <span className="text-xs font-semibold text-muted">Họ và tên</span>
        <input
          name="name"
          required
          autoComplete="name"
          placeholder="Nguyễn Văn A"
          className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand-500"
        />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-muted">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="ban@example.com"
          className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand-500"
        />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-muted">Số điện thoại</span>
        <input
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          placeholder="0912345678"
          className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand-500"
        />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-muted">Mật khẩu</span>
        <input
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="Tối thiểu 6 ký tự"
          className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand-500"
        />
      </label>

      {state?.error && (
        <p className="flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Tạo tài khoản
      </button>

      <p className="text-center text-sm text-muted">
        Đã có tài khoản?{" "}
        <Link
          href="/tai-khoan/dang-nhap"
          className="font-semibold text-brand-500 hover:underline"
        >
          Đăng nhập
        </Link>
      </p>
    </form>
  );
}
