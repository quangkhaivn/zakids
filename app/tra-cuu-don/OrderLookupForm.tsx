"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { Loader2, Search, AlertCircle, Check, RefreshCw } from "lucide-react";
import { traCuuDonAction, type OrderLookup } from "@/app/actions/support";
import { formatPrice, formatDate, PAYMENT_METHOD_LABEL } from "@/lib/format";

const BUOC = [
  { status: "PENDING", label: "Đã đặt" },
  { status: "CONFIRMED", label: "Đã xác nhận" },
  { status: "PACKING", label: "Đóng gói" },
  { status: "SHIPPING", label: "Đang giao" },
  { status: "COMPLETED", label: "Đã nhận" },
];

export default function OrderLookupForm({ defaultCode }: { defaultCode: string }) {
  const [order, setOrder] = useState<OrderLookup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await traCuuDonAction({
        code: String(data.get("code") ?? ""),
        phone: String(data.get("phone") ?? ""),
      });
      if (result.ok) setOrder(result.order);
      else {
        setOrder(null);
        setError(result.error);
      }
    });
  }

  const buocHienTai = order ? BUOC.findIndex((b) => b.status === order.status) : -1;
  const input =
    "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm uppercase outline-none focus:border-brand-500";

  return (
    <>
      <form onSubmit={submit} className="mt-5 grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block">
          <span className="text-xs font-semibold text-muted">Mã đơn hàng</span>
          <input name="code" required defaultValue={defaultCode} placeholder="ZK2612..." className={input} autoComplete="off" />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-muted">Số điện thoại đặt hàng</span>
          <input name="phone" required inputMode="tel" placeholder="0912 345 678" className={input.replace(" uppercase", "")} autoComplete="tel" />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="flex items-center justify-center gap-1.5 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}
          Tra cứu
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 flex items-start gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      {order && (
        <section className="mt-5 rounded-2xl border border-line bg-white p-5" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs text-muted">Đơn hàng</p>
              <p className="text-lg font-extrabold">{order.code}</p>
              <p className="text-xs text-muted">Đặt ngày {formatDate(order.createdAt)} · Giao tới {order.area}</p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                order.status === "CANCELLED" ? "bg-red-50 text-red-700" : "bg-mint-100 text-brand-700"
              }`}
            >
              {order.statusLabel}
            </span>
          </div>

          {order.status !== "CANCELLED" && (
            <ol className="mt-5 grid grid-cols-5 gap-1">
              {BUOC.map((buoc, index) => {
                const xong = index <= buocHienTai;
                return (
                  <li key={buoc.status} className="flex flex-col items-center text-center">
                    <span
                      className={`grid size-8 place-items-center rounded-full text-xs font-bold ${
                        xong ? "bg-brand-500 text-white" : "bg-surface text-muted"
                      }`}
                    >
                      {xong ? <Check className="size-4" aria-hidden /> : index + 1}
                    </span>
                    <span className={`mt-1 text-[11px] ${xong ? "font-bold" : "text-muted"}`}>{buoc.label}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <ul className="mt-5 divide-y divide-line">
            {order.items.map((item, index) => (
              <li key={index} className="flex items-center gap-3 py-2.5">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-cream-50">
                  {item.image && <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  {item.slug ? (
                    <Link href={`/san-pham/${item.slug}`} className="line-clamp-1 text-sm font-semibold hover:text-brand-600">
                      {item.name}
                    </Link>
                  ) : (
                    <p className="line-clamp-1 text-sm font-semibold">{item.name}</p>
                  )}
                  <p className="text-xs text-muted">
                    {item.variant} · SL {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold">{formatPrice(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
            <span className="text-muted">
              {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod} ·{" "}
              {order.paid ? "Đã thanh toán" : "Chưa thanh toán"}
            </span>
            <span className="text-base font-extrabold text-accent-600">{formatPrice(order.total)}</span>
          </div>

          {order.exchanges.length > 0 && (
            <div className="mt-4 rounded-xl bg-cream-50 p-3">
              <p className="text-xs font-bold">Yêu cầu đổi size</p>
              <ul className="mt-1 space-y-1 text-sm">
                {order.exchanges.map((ex) => (
                  <li key={ex.code} className="flex justify-between gap-2">
                    <span>
                      {ex.code} → {ex.label}
                    </span>
                    <span className="font-semibold">{ex.statusLabel}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {order.status === "COMPLETED" && (
            <Link
              href={`/doi-size?ma=${order.code}`}
              className="mt-4 flex items-center justify-center gap-1.5 rounded-full border border-brand-500 px-4 py-2.5 text-sm font-bold text-brand-700 hover:bg-mint-50"
            >
              <RefreshCw className="size-4" aria-hidden />
              Bé mặc không vừa? Đổi size
            </Link>
          )}
        </section>
      )}
    </>
  );
}
