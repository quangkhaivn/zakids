"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Check,
  AlertCircle,
  Zap,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  saveFlashSaleAction,
  toggleFlashSaleAction,
  addFlashSaleItemAction,
  removeFlashSaleItemAction,
} from "@/app/actions/flash-sale";
import { formatPrice } from "@/lib/format";

export type FlashSaleView = {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  dangChay: boolean;
  items: {
    id: string;
    productName: string;
    giaDangBan: number;
    dealPrice: number;
    soLuong: number;
    daBan: number;
  }[];
};

const O = "w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500";

export default function FlashSaleManager({
  dot,
  sanPham,
}: {
  dot: FlashSaleView[];
  sanPham: { id: string; name: string; gia: number; stock: number }[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [pending, startTransition] = useTransition();

  function ketQua(result: { ok: boolean; message?: string; error?: string }) {
    if (result.ok) {
      setMessage({ type: "ok", text: result.message ?? "Đã lưu." });
      router.refresh();
    } else {
      setMessage({ type: "error", text: result.error ?? "Có lỗi xảy ra." });
    }
  }

  function guiForm(
    event: React.FormEvent<HTMLFormElement>,
    action: (fd: FormData) => Promise<{ ok: boolean; message?: string; error?: string }>,
    resetKhiXong = false,
  ) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;
    setMessage(null);

    startTransition(async () => {
      const result = await action(formData);
      if (result.ok && resetKhiXong) form.reset();
      ketQua(result);
    });
  }

  return (
    <div className="space-y-4">
      {message && (
        <p
          className={`flex items-start gap-1.5 rounded-lg px-3 py-2.5 text-sm ${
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

      <form
        onSubmit={(e) => guiForm(e, saveFlashSaleAction, true)}
        className="rounded-xl border border-line bg-white p-5"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
          <Zap className="size-4 text-accent-500" aria-hidden />
          Tạo đợt giờ vàng
        </h2>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="text-xs font-semibold text-muted">Tên đợt</span>
            <input
              name="name"
              required
              className={`mt-1 ${O}`}
              placeholder="Giờ vàng trưa thứ 6"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-muted">Bắt đầu</span>
            <input
              name="startsAt"
              type="datetime-local"
              required
              className={`mt-1 ${O}`}
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-muted">Kết thúc</span>
            <input
              name="endsAt"
              type="datetime-local"
              required
              className={`mt-1 ${O}`}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="mt-3 flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Tạo đợt
        </button>
      </form>

      {dot.map((item) => (
        <section
          key={item.id}
          className={`rounded-xl border bg-white p-5 ${
            item.dangChay ? "border-accent-500" : "border-line"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
                {item.name}
                {item.dangChay && (
                  <span className="rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-white">
                    Đang chạy
                  </span>
                )}
                {!item.isActive && (
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted">
                    Đã tắt
                  </span>
                )}
              </h3>
              <p className="text-xs text-muted">
                {item.startsAt} → {item.endsAt}
              </p>
            </div>

            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () =>
                  ketQua(await toggleFlashSaleAction(item.id)),
                )
              }
              className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-brand-500 disabled:opacity-50"
            >
              {item.isActive ? (
                <Eye className="size-3.5" aria-hidden />
              ) : (
                <EyeOff className="size-3.5" aria-hidden />
              )}
              {item.isActive ? "Đang bật" : "Đang tắt"}
            </button>
          </div>

          {item.items.length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-2xl text-xs">
                <thead className="bg-surface text-left text-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">Sản phẩm</th>
                    <th className="px-3 py-2 text-right font-medium">
                      Giá đang bán
                    </th>
                    <th className="px-3 py-2 text-right font-medium">
                      Giá giờ vàng
                    </th>
                    <th className="px-3 py-2 text-center font-medium">
                      Đã bán / suất
                    </th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {item.items.map((sp) => (
                    <tr key={sp.id}>
                      <td className="px-3 py-2">{sp.productName}</td>
                      <td className="px-3 py-2 text-right text-muted line-through">
                        {formatPrice(sp.giaDangBan)}
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-accent-600">
                        {formatPrice(sp.dealPrice)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {sp.daBan} / {sp.soLuong}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() =>
                            startTransition(async () =>
                              ketQua(await removeFlashSaleItemAction(sp.id)),
                            )
                          }
                          aria-label={`Bỏ ${sp.productName} khỏi đợt`}
                          className="rounded p-1 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form
            onSubmit={(e) => guiForm(e, addFlashSaleItemAction, true)}
            className="mt-3 flex flex-wrap items-end gap-2"
          >
            <input type="hidden" name="flashSaleId" value={item.id} />

            <label className="min-w-56 flex-1">
              <span className="text-xs font-semibold text-muted">Sản phẩm</span>
              <select name="productId" required className={`mt-1 ${O}`}>
                <option value="">— Chọn sản phẩm —</option>
                {sanPham.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} — {formatPrice(sp.gia)} (còn {sp.stock})
                  </option>
                ))}
              </select>
            </label>

            <label className="w-36">
              <span className="text-xs font-semibold text-muted">
                Giá giờ vàng
              </span>
              <input
                name="dealPrice"
                type="number"
                min={1}
                required
                className={`mt-1 ${O}`}
              />
            </label>

            <label className="w-24">
              <span className="text-xs font-semibold text-muted">Số suất</span>
              <input
                name="soLuong"
                type="number"
                min={1}
                required
                className={`mt-1 ${O}`}
              />
            </label>

            <button
              type="submit"
              disabled={pending}
              className="rounded-lg border border-line px-4 py-2 text-sm font-semibold transition hover:border-brand-500 disabled:opacity-50"
            >
              Thêm vào đợt
            </button>
          </form>
        </section>
      ))}

      {dot.length === 0 && (
        <p className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">
          Chưa có đợt giờ vàng nào. Tạo đợt ở form phía trên rồi thêm sản phẩm
          vào đợt.
        </p>
      )}
    </div>
  );
}
