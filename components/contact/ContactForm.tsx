"use client";

import { useState, useTransition } from "react";
import { Loader2, Check, AlertCircle, Send } from "lucide-react";
import { sendContactAction } from "@/app/actions/contact";

const O = "w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand-500";

export default function ContactForm() {
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [daGui, setDaGui] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;
    setMessage(null);

    startTransition(async () => {
      const result = await sendContactAction(formData);

      if (result.ok) {
        setMessage({ type: "ok", text: result.message });
        setDaGui(true);
        form.reset();
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  if (daGui) {
    return (
      <div className="rounded-xl border border-line bg-white p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-green-50 text-green-700">
          <Check className="size-6" aria-hidden />
        </span>
        <p className="mt-3 text-base font-extrabold">Đã gửi thư cho cửa hàng</p>
        <p className="mt-1 text-sm text-muted">
          Nhân viên sẽ gọi lại cho bạn trong giờ làm việc. Cần gấp thì bạn gọi
          thẳng hotline nhé.
        </p>
        <button
          type="button"
          onClick={() => {
            setDaGui(false);
            setMessage(null);
          }}
          className="mt-4 rounded-lg border border-line px-5 py-2.5 text-sm font-semibold transition hover:border-brand-500"
        >
          Gửi thư khác
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-xl border border-line bg-white p-5"
    >
      <h2 className="text-sm font-extrabold">Gửi thư cho cửa hàng</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold text-muted">Họ tên</span>
          <input name="name" required className={`mt-1 ${O}`} placeholder="Nguyễn Văn A" />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">Số điện thoại</span>
          <input
            name="phone"
            required
            inputMode="tel"
            className={`mt-1 ${O}`}
            placeholder="0901234567"
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Email (không bắt buộc)
          </span>
          <input
            name="email"
            type="email"
            className={`mt-1 ${O}`}
            placeholder="ban@congty.vn"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">Về việc gì</span>
          <input
            name="subject"
            className={`mt-1 ${O}`}
            placeholder="Hỏi size cho bé 2 tuổi"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-xs font-semibold text-muted">Nội dung</span>
        <textarea
          name="content"
          required
          rows={5}
          className={`mt-1 ${O}`}
          placeholder="Mô tả nhu cầu, ngân sách dự kiến hoặc vấn đề bạn đang gặp"
        />
      </label>

      {message && (
        <p
          className={`flex items-start gap-1.5 rounded-lg px-3 py-2 text-sm ${
            message.type === "ok"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.type === "ok" ? (
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          {message.text}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Send className="size-4" aria-hidden />
        )}
        Gửi thư
      </button>
    </form>
  );
}
