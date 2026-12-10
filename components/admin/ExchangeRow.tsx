"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Phone, MapPin, Clock, ArrowRight } from "lucide-react";
import { capNhatDoiSizeAction } from "@/app/actions/support";
import { EXCHANGE_STATUS_LABEL } from "@/lib/kids";
import { telHref } from "@/lib/site-config";

export type ExchangeRowData = {
  id: string;
  code: string;
  orderId: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  productName: string;
  productImage: string | null;
  from: string;
  to: string;
  reason: string;
  note: string | null;
  pickupAddress: string;
  pickupTime: string | null;
  status: string;
  staffNote: string | null;
  createdAt: string;
};

const MAU: Record<string, string> = {
  MOI: "bg-amber-50 text-amber-700",
  DA_HEN: "bg-sky-50 text-sky-700",
  DA_LAY_HANG: "bg-violet-50 text-violet-700",
  HOAN_TAT: "bg-green-50 text-green-700",
  TU_CHOI: "bg-red-50 text-red-700",
};

export default function ExchangeRow({ request }: { request: ExchangeRowData }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    data.set("id", request.id);
    setError(null);
    startTransition(async () => {
      const result = await capNhatDoiSizeAction(data);
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return (
    <article className="rounded-xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-cream-50">
            {request.productImage && (
              <Image src={request.productImage} alt="" fill sizes="56px" className="object-cover" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold">
              {request.code}{" "}
              <span className="font-normal text-muted">
                · đơn{" "}
                <Link href={`/admin/don-hang/${request.orderId}`} className="text-brand-600 hover:underline">
                  {request.orderCode}
                </Link>{" "}
                · {request.createdAt}
              </span>
            </p>
            <p className="line-clamp-1 text-sm">{request.productName}</p>
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              {request.from || "—"} <ArrowRight className="size-3.5" aria-hidden /> {request.to}
              <span className="font-normal text-muted">({request.reason})</span>
            </p>
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${MAU[request.status] ?? ""}`}>
          {EXCHANGE_STATUS_LABEL[request.status]}
        </span>
      </div>

      <div className="mt-3 grid gap-1 rounded-lg bg-surface p-3 text-sm sm:grid-cols-2">
        <p className="flex items-center gap-1.5">
          <Phone className="size-3.5 text-muted" aria-hidden />
          {request.customerName} ·{" "}
          <a href={telHref(request.customerPhone)} className="font-semibold text-brand-600 hover:underline">
            {request.customerPhone}
          </a>
        </p>
        <p className="flex items-center gap-1.5">
          <Clock className="size-3.5 text-muted" aria-hidden />
          {request.pickupTime ?? "Giờ nào cũng được"}
        </p>
        <p className="flex items-start gap-1.5 sm:col-span-2">
          <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden />
          {request.pickupAddress}
        </p>
        {request.note && <p className="text-muted sm:col-span-2">Khách ghi chú: {request.note}</p>}
      </div>

      <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-2">
        <label className="block">
          <span className="text-xs font-semibold text-muted">Trạng thái</span>
          <select
            name="status"
            defaultValue={request.status}
            className="mt-1 block rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
          >
            {Object.entries(EXCHANGE_STATUS_LABEL).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-48 flex-1">
          <span className="text-xs font-semibold text-muted">Ghi chú nội bộ</span>
          <input
            name="staffNote"
            defaultValue={request.staffNote ?? ""}
            placeholder="Đã hẹn 15h thứ 6, mã vận đơn..."
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-bold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Lưu
        </button>
      </form>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </article>
  );
}
