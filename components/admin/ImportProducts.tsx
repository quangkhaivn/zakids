"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Check,
  AlertCircle,
  Upload,
  FileSpreadsheet,
  Plus,
  RefreshCw,
} from "lucide-react";
import { previewImportAction, commitImportAction } from "@/app/actions/import";
import type { DongNhap, DongLoi } from "@/lib/product-import";
import { formatPrice } from "@/lib/format";

export default function ImportProducts() {
  const router = useRouter();
  const [hopLe, setHopLe] = useState<DongNhap[] | null>(null);
  const [loi, setLoi] = useState<DongLoi[]>([]);
  const [tenFile, setTenFile] = useState("");
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [docing, startDoc] = useTransition();
  const [ghiing, startGhi] = useTransition();

  function doc(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const file = formData.get("file");
    setMessage(null);
    setHopLe(null);
    setLoi([]);
    setTenFile(file instanceof File ? file.name : "");

    startDoc(async () => {
      const result = await previewImportAction(formData);

      if (result.ok) {
        setHopLe(result.ketQua.hopLe);
        setLoi(result.ketQua.loi);
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  function ghi() {
    if (!hopLe || hopLe.length === 0) return;

    startGhi(async () => {
      const result = await commitImportAction(hopLe);

      if (result.ok) {
        setMessage({ type: "ok", text: result.message });
        setHopLe(null);
        setLoi([]);
        router.refresh();
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  const soThem = hopLe?.filter((d) => d.hanhDong === "THEM").length ?? 0;
  const soCapNhat = hopLe?.filter((d) => d.hanhDong === "CAP_NHAT").length ?? 0;

  return (
    <div className="space-y-4">
      <form
        onSubmit={doc}
        className="rounded-xl border border-line bg-white p-5"
      >
        <h2 className="text-sm font-extrabold">Bước 1 — Chọn file</h2>
        <p className="mt-1 text-xs text-muted">
          File .xlsx, tối đa 5MB. Dòng đầu tiên phải là tên cột giống file mẫu.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="file"
            name="file"
            accept=".xlsx"
            required
            className="flex-1 rounded-lg border border-line px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-xs file:font-semibold"
          />

          <button
            type="submit"
            disabled={docing}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
          >
            {docing ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Upload className="size-4" aria-hidden />
            )}
            Đọc thử file
          </button>
        </div>

        <p className="mt-2 text-xs text-muted">
          Bước này chỉ đọc và soát lỗi, chưa ghi gì vào kho dữ liệu.
        </p>
      </form>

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

      {hopLe && (
        <div className="rounded-xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
            <FileSpreadsheet className="size-4" aria-hidden />
            Bước 2 — Xem trước {tenFile && `(${tenFile})`}
          </h2>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
              <Plus className="size-3.5" aria-hidden />
              {soThem} sản phẩm thêm mới
            </span>
            <span className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              <RefreshCw className="size-3.5" aria-hidden />
              {soCapNhat} sản phẩm cập nhật
            </span>
            {loi.length > 0 && (
              <span className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                <AlertCircle className="size-3.5" aria-hidden />
                {loi.length} dòng bị bỏ qua
              </span>
            )}
          </div>

          {loi.length > 0 && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-xs font-bold text-red-700">
                Những dòng dưới đây sẽ không được nhập:
              </p>
              <ul className="mt-1.5 space-y-1">
                {loi.slice(0, 20).map((item, i) => (
                  <li key={i} className="text-xs text-red-700">
                    Dòng {item.dong} ({item.sku}): {item.loi}
                  </li>
                ))}
                {loi.length > 20 && (
                  <li className="text-xs text-red-700">
                    … và {loi.length - 20} dòng nữa
                  </li>
                )}
              </ul>
            </div>
          )}

          {hopLe.length > 0 && (
            <div className="mt-3 max-h-96 overflow-auto rounded-lg border border-line">
              <table className="w-full min-w-3xl text-xs">
                <thead className="sticky top-0 bg-surface">
                  <tr className="text-left text-muted">
                    <th className="px-3 py-2 font-medium">Dòng</th>
                    <th className="px-3 py-2 font-medium">SKU</th>
                    <th className="px-3 py-2 font-medium">Tên sản phẩm</th>
                    <th className="px-3 py-2 text-right font-medium">Giá</th>
                    <th className="px-3 py-2 text-center font-medium">Tồn</th>
                    <th className="px-3 py-2 text-right font-medium">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {hopLe.map((dong) => (
                    <tr key={dong.sku}>
                      <td className="px-3 py-2 text-muted">{dong.dong}</td>
                      <td className="px-3 py-2 font-mono">{dong.sku}</td>
                      <td className="px-3 py-2">{dong.name}</td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        {formatPrice(dong.salePrice ?? dong.price)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {dong.variants.reduce((sum, v) => sum + v.stock, 0)}
                        <span className="block text-[10px] text-muted">
                          {dong.variants.length} size/màu
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            dong.hanhDong === "THEM"
                              ? "bg-green-50 text-green-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {dong.hanhDong === "THEM" ? "Thêm mới" : "Cập nhật"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button
            type="button"
            onClick={ghi}
            disabled={ghiing || hopLe.length === 0}
            className="mt-4 flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
          >
            {ghiing && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Nhận {hopLe.length} dòng vào kho dữ liệu
          </button>
        </div>
      )}
    </div>
  );
}
