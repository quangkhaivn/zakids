"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, AlertCircle } from "lucide-react";
import { createCouponAction } from "@/app/actions/admin";

export default function CouponForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [type, setType] = useState<"PERCENT" | "FIXED">("FIXED");
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);

    startTransition(async () => {
      const result = await createCouponAction(formData);

      if (result.ok) {
        setMessage({ type: "ok", text: result.message });
        formRef.current?.reset();
        router.refresh();
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      className="h-fit rounded-xl border border-line bg-white p-5"
    >
      <h2 className="text-sm font-extrabold">Tạo mã mới</h2>

      <div className="mt-3 space-y-3">
        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Mã giảm giá <span className="text-red-500">*</span>
          </span>
          <input
            name="code"
            required
            placeholder="ZAKIDS50K"
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm uppercase outline-none focus:border-brand-500"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">Mô tả ngắn</span>
          <input
            name="description"
            placeholder="Giảm 200.000₫ cho đơn từ 3 triệu"
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">Kiểu giảm</span>
          <select
            name="type"
            value={type}
            onChange={(event) =>
              setType(event.target.value as "PERCENT" | "FIXED")
            }
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
          >
            <option value="FIXED">Giảm số tiền cố định</option>
            <option value="PERCENT">Giảm theo phần trăm</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            {type === "PERCENT" ? "Phần trăm giảm (%)" : "Số tiền giảm (₫)"}{" "}
            <span className="text-red-500">*</span>
          </span>
          <input
            name="value"
            type="number"
            required
            min={1}
            placeholder={type === "PERCENT" ? "5" : "200000"}
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </label>

        {type === "PERCENT" && (
          <label className="block">
            <span className="text-xs font-semibold text-muted">
              Giảm tối đa (₫)
            </span>
            <input
              name="maxDiscount"
              type="number"
              min={0}
              placeholder="500000"
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </label>
        )}

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Áp dụng cho đơn từ (₫)
          </span>
          <input
            name="minOrder"
            type="number"
            min={0}
            defaultValue={0}
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Giới hạn lượt dùng (để trống là không giới hạn)
          </span>
          <input
            name="usageLimit"
            type="number"
            min={0}
            placeholder="100"
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </label>
      </div>

      {message && (
        <p
          className={`mt-3 flex items-start gap-1.5 rounded-lg px-3 py-2 text-xs ${
            message.type === "ok"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.type === "ok" ? (
            <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          ) : (
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          )}
          {message.text}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Tạo mã
      </button>
    </form>
  );
}
