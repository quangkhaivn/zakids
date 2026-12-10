"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2, AlertCircle, CheckCircle2, ArrowLeft } from "lucide-react";
import {
  layDonDoiSizeAction,
  guiDoiSizeAction,
  type ExchangeOrder,
} from "@/app/actions/support";
import { EXCHANGE_REASONS, sizeInfo, variantLabel } from "@/lib/kids";
import { formatDate } from "@/lib/format";

const KHUNG_GIO = ["Sáng 8h – 12h", "Chiều 13h – 17h", "Tối 18h – 21h", "Giờ nào cũng được"];

export default function ExchangeForm({ defaultCode }: { defaultCode: string }) {
  const [credentials, setCredentials] = useState<{ code: string; phone: string } | null>(null);
  const [order, setOrder] = useState<ExchangeOrder | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  const [newSize, setNewSize] = useState("");
  const [newColor, setNewColor] = useState("");
  const [doneCode, setDoneCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const item = order?.items.find((it) => it.id === itemId) ?? null;
  const colors = useMemo(
    () => (item ? [...new Set(item.options.map((o) => o.color))] : []),
    [item],
  );
  const sizesOfColor = item
    ? item.options.filter((o) => o.color === (newColor || item.color || ""))
    : [];

  function lookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const creds = { code: String(data.get("code") ?? ""), phone: String(data.get("phone") ?? "") };
    setError(null);
    startTransition(async () => {
      const result = await layDonDoiSizeAction(creds);
      if (result.ok) {
        setCredentials(creds);
        setOrder(result.order);
        const first = result.order.items.find((it) => !it.pendingCode);
        chonMon(first?.id ?? null, result.order);
      } else {
        setError(result.error);
      }
    });
  }

  function chonMon(id: string | null, source = order) {
    setItemId(id);
    const chosen = source?.items.find((it) => it.id === id);
    setNewColor(chosen?.color ?? "");
    setNewSize("");
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!credentials || !item) return;
    if (!newSize) {
      setError("Chọn size muốn đổi nhé.");
      return;
    }
    const data = new FormData(event.currentTarget);
    data.set("code", credentials.code);
    data.set("phone", credentials.phone);
    data.set("orderItemId", item.id);
    data.set("newSize", newSize);
    data.set("newColor", newColor);
    setError(null);
    startTransition(async () => {
      const result = await guiDoiSizeAction(data);
      if (result.ok) setDoneCode(result.code);
      else setError(result.error);
    });
  }

  const input =
    "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500";
  const errorBox = error && (
    <p role="alert" className="mt-3 flex items-start gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {error}
    </p>
  );

  if (doneCode) {
    return (
      <div className="mt-6 rounded-2xl bg-mint-50 p-6 text-center">
        <CheckCircle2 className="mx-auto size-12 text-brand-600" aria-hidden />
        <p className="mt-3 text-lg font-extrabold">Shop đã nhận yêu cầu đổi size</p>
        <p className="mt-1 text-sm">
          Mã phiếu: <strong className="font-mono">{doneCode}</strong>
        </p>
        <p className="mt-2 text-sm text-muted">
          Nhân viên sẽ gọi hoặc nhắn Zalo để hẹn giờ qua lấy hàng trong 24 giờ làm việc.
          Mẹ chuẩn bị sẵn món cần đổi, còn tem mác giúp shop nhé.
        </p>
        <Link
          href={`/tra-cuu-don?ma=${order?.code ?? ""}`}
          className="mt-4 inline-block rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-white"
        >
          Theo dõi đơn hàng
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <>
        <form onSubmit={lookup} className="mt-6 space-y-3 rounded-2xl border border-line bg-white p-4">
          <p className="text-sm font-bold">Bước 1: Tìm đơn hàng</p>
          <label className="block">
            <span className="text-xs font-semibold text-muted">Mã đơn hàng</span>
            <input name="code" required defaultValue={defaultCode} placeholder="ZK2612..." className={`${input} uppercase`} autoComplete="off" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-muted">Số điện thoại đặt hàng</span>
            <input name="phone" required inputMode="tel" placeholder="0912 345 678" className={input} autoComplete="tel" />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-500 py-3 text-sm font-bold text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Tìm đơn
          </button>
        </form>
        {errorBox}
      </>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-5 rounded-2xl border border-line bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">
          Đơn {order.code} · hạn đổi đến {formatDate(order.deadline)}
        </p>
        <button
          type="button"
          onClick={() => {
            setOrder(null);
            setCredentials(null);
            setError(null);
          }}
          className="flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Đơn khác
        </button>
      </div>

      <fieldset>
        <legend className="text-sm font-bold">Bước 2: Chọn món muốn đổi</legend>
        <div className="mt-2 space-y-2">
          {order.items.map((it) => (
            <label
              key={it.id}
              className={`flex items-center gap-3 rounded-xl border p-2.5 ${
                it.pendingCode
                  ? "cursor-not-allowed border-line opacity-60"
                  : "cursor-pointer border-line has-[:checked]:border-brand-500 has-[:checked]:bg-mint-50"
              }`}
            >
              <input
                type="radio"
                name="item"
                value={it.id}
                checked={itemId === it.id}
                disabled={Boolean(it.pendingCode)}
                onChange={() => chonMon(it.id)}
                className="accent-brand-500"
              />
              <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-cream-50">
                {it.image && <Image src={it.image} alt="" fill sizes="48px" className="object-cover" />}
              </div>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-sm font-semibold">{it.name}</span>
                <span className="text-xs text-muted">
                  {variantLabel(it.size, it.color)}
                  {it.pendingCode && ` · đang đổi (${it.pendingCode})`}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {item && (
        <>
          {colors.length > 1 && (
            <fieldset>
              <legend className="text-sm font-bold">Màu</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setNewColor(color);
                      setNewSize("");
                    }}
                    aria-pressed={newColor === color}
                    className={`rounded-full border px-3 py-1.5 text-sm ${
                      newColor === color ? "border-brand-500 bg-mint-50 font-semibold" : "border-line"
                    }`}
                  >
                    {color || "Mặc định"}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend className="text-sm font-bold">Size muốn đổi sang</legend>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {sizesOfColor.map((option) => {
                const hienTai = option.size === item.size && option.color === (item.color ?? "");
                const het = option.stock <= 0;
                return (
                  <button
                    key={option.size}
                    type="button"
                    disabled={het || hienTai}
                    onClick={() => setNewSize(option.size)}
                    aria-pressed={newSize === option.size}
                    className={`rounded-xl border py-2 text-sm ${
                      newSize === option.size
                        ? "border-brand-500 bg-brand-500 font-bold text-white"
                        : het || hienTai
                          ? "border-line text-muted line-through"
                          : "border-line hover:border-brand-300"
                    }`}
                  >
                    {option.size}
                    <span className="block text-[10px] no-underline">
                      {hienTai ? "đang có" : het ? "hết" : sizeInfo(option.size)?.ageLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="block">
            <span className="text-sm font-bold">Lý do đổi</span>
            <select name="reason" required defaultValue="" className={input}>
              <option value="" disabled>
                Chọn lý do
              </option>
              {EXCHANGE_REASONS.map((reason) => (
                <option key={reason.code} value={reason.code}>
                  {reason.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-bold">Địa chỉ lấy hàng</span>
            <textarea name="pickupAddress" required rows={2} defaultValue={order.defaultAddress} className={input} />
          </label>

          <label className="block">
            <span className="text-sm font-bold">Giờ tiện cho shipper qua</span>
            <select name="pickupTime" defaultValue={KHUNG_GIO[3]} className={input}>
              {KHUNG_GIO.map((gio) => (
                <option key={gio}>{gio}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-bold">Ghi chú (không bắt buộc)</span>
            <textarea
              name="note"
              rows={2}
              maxLength={500}
              placeholder="Ví dụ: bé cao 98 cm, 15 kg, áo bị chật vai"
              className={input}
            />
          </label>
        </>
      )}

      {errorBox}

      <button
        type="submit"
        disabled={pending || !item}
        className="flex w-full items-center justify-center gap-1.5 rounded-full bg-accent-500 py-3 text-sm font-bold text-white hover:bg-accent-600 disabled:opacity-60"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Gửi yêu cầu đổi size
      </button>
    </form>
  );
}
