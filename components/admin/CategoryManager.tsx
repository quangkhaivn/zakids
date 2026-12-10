"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Loader2,
  Check,
  AlertCircle,
  Plus,
  Eye,
  EyeOff,
  Trash2,
  ChevronUp,
  ChevronDown,
  CornerDownRight,
  ArrowRightLeft,
} from "lucide-react";
import {
  saveCategoryAction,
  toggleCategoryAction,
  deleteCategoryAction,
  moveCategoryAction,
  moveProductsAction,
} from "@/app/actions/category";
import { DANH_SACH_ICON, iconCuaDanhMuc } from "@/lib/category-icons";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  position: number;
  isActive: boolean;
  parentId: string | null;
  soSanPham: number;
  soDanhMucCon: number;
};

const O = "w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500";

export default function CategoryManager({
  categories,
}: {
  categories: CategoryRow[];
}) {
  const router = useRouter();
  const [dangSua, setDangSua] = useState<CategoryRow | null>(null);
  const [moChuyen, setMoChuyen] = useState(false);
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [pending, startTransition] = useTransition();

  const goc = categories.filter((item) => item.parentId === null);
  const conCuaCha = (id: string) =>
    categories.filter((item) => item.parentId === id);

  function ketQua(result: { ok: boolean; message?: string; error?: string }) {
    if (result.ok) {
      setMessage({ type: "ok", text: result.message ?? "Đã lưu." });
      setDangSua(null);
      router.refresh();
    } else {
      setMessage({ type: "error", text: result.error ?? "Có lỗi xảy ra." });
    }
  }

  function luu(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;
    setMessage(null);

    startTransition(async () => {
      const result = await saveCategoryAction(formData);
      if (result.ok && !dangSua) form.reset();
      ketQua(result);
    });
  }

  function chuyenSanPham(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);

    startTransition(async () => {
      const result = await moveProductsAction(formData);
      if (result.ok) setMoChuyen(false);
      ketQua(result);
    });
  }

  function dong(item: CategoryRow, laCon: boolean) {
    const Icon = iconCuaDanhMuc(item.icon);

    return (
      <div
        key={item.id}
        className={`flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-0 ${
          laCon ? "bg-surface/50 pl-10" : ""
        }`}
      >
        {laCon && (
          <CornerDownRight className="size-4 shrink-0 text-line" aria-hidden />
        )}

        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-500">
          <Icon className="size-4.5" />
        </span>

        <div className="min-w-40 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
            {item.name}
            {!item.isActive && (
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted">
                Đang ẩn
              </span>
            )}
          </p>
          <p className="text-xs text-muted">
            /danh-muc/{item.slug} · {item.soSanPham} sản phẩm
            {item.soDanhMucCon > 0 && ` · ${item.soDanhMucCon} danh mục con`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={`/admin/san-pham?danh-muc=${item.slug}`}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-brand-500"
          >
            Xem sản phẩm
          </Link>

          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () =>
                ketQua(await moveCategoryAction(item.id, "len")),
              )
            }
            aria-label={`Đưa ${item.name} lên trên`}
            className="rounded-lg border border-line p-1.5 transition hover:border-brand-500 disabled:opacity-40"
          >
            <ChevronUp className="size-3.5" aria-hidden />
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () =>
                ketQua(await moveCategoryAction(item.id, "xuong")),
              )
            }
            aria-label={`Đưa ${item.name} xuống dưới`}
            className="rounded-lg border border-line p-1.5 transition hover:border-brand-500 disabled:opacity-40"
          >
            <ChevronDown className="size-3.5" aria-hidden />
          </button>

          <button
            type="button"
            onClick={() => {
              setDangSua(item);
              setMessage(null);
            }}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-brand-500"
          >
            Sửa
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () =>
                ketQua(await toggleCategoryAction(item.id)),
              )
            }
            className="flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-brand-500 disabled:opacity-50"
          >
            {item.isActive ? (
              <Eye className="size-3.5" aria-hidden />
            ) : (
              <EyeOff className="size-3.5" aria-hidden />
            )}
            {item.isActive ? "Đang hiện" : "Đang ẩn"}
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () =>
                ketQua(await deleteCategoryAction(item.id)),
              )
            }
            aria-label={`Xoá danh mục ${item.name}`}
            className="rounded-lg border border-line p-1.5 text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="size-3.5" aria-hidden />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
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

        <div className="overflow-hidden rounded-xl border border-line bg-white">
          {goc.map((item) => (
            <div key={item.id}>
              {dong(item, false)}
              {conCuaCha(item.id).map((con) => dong(con, true))}
            </div>
          ))}

          {categories.length === 0 && (
            <p className="p-10 text-center text-sm text-muted">
              Chưa có danh mục nào. Thêm danh mục ở form bên cạnh.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-line bg-white p-5">
          <button
            type="button"
            onClick={() => setMoChuyen(!moChuyen)}
            className="flex items-center gap-1.5 text-sm font-extrabold"
          >
            <ArrowRightLeft className="size-4" aria-hidden />
            Chuyển sản phẩm sang danh mục khác
          </button>
          <p className="mt-1 text-xs text-muted">
            Dùng khi muốn gộp hai danh mục, hoặc trước khi xoá một danh mục còn
            hàng.
          </p>

          {moChuyen && (
            <form
              onSubmit={chuyenSanPham}
              className="mt-3 flex flex-wrap items-end gap-2"
            >
              <label className="min-w-44 flex-1">
                <span className="text-xs font-semibold text-muted">
                  Chuyển tất cả sản phẩm từ
                </span>
                <select name="tuId" required className={`mt-1 ${O}`}>
                  <option value="">— Chọn danh mục —</option>
                  {categories
                    .filter((item) => item.soSanPham > 0)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.soSanPham} sản phẩm)
                      </option>
                    ))}
                </select>
              </label>

              <label className="min-w-44 flex-1">
                <span className="text-xs font-semibold text-muted">Sang</span>
                <select name="denId" required className={`mt-1 ${O}`}>
                  <option value="">— Chọn danh mục —</option>
                  {categories.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="submit"
                disabled={pending}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
              >
                Chuyển
              </button>
            </form>
          )}
        </div>
      </div>

      <form
        onSubmit={luu}
        key={dangSua?.id ?? "moi"}
        className="h-fit space-y-3 rounded-xl border border-line bg-white p-5"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
          {dangSua ? (
            `Sửa "${dangSua.name}"`
          ) : (
            <>
              <Plus className="size-4" aria-hidden />
              Thêm danh mục
            </>
          )}
        </h2>

        {dangSua && <input type="hidden" name="id" value={dangSua.id} />}

        <label className="block">
          <span className="text-xs font-semibold text-muted">Tên danh mục</span>
          <input
            name="name"
            required
            defaultValue={dangSua?.name}
            className={`mt-1 ${O}`}
            placeholder="Máy in và mực in"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Đường dẫn (để trống sẽ tự tạo)
          </span>
          <input
            name="slug"
            defaultValue={dangSua?.slug}
            className={`mt-1 ${O}`}
            placeholder="may-in"
          />
          <span className="mt-1 block text-xs text-muted">
            Đổi đường dẫn của danh mục đang chạy sẽ làm hỏng các liên kết cũ
            khách đã lưu.
          </span>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">Biểu tượng</span>
          <select
            name="icon"
            defaultValue={dangSua?.icon ?? ""}
            className={`mt-1 ${O}`}
          >
            <option value="">— Không chọn —</option>
            {DANH_SACH_ICON.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Danh mục cha (để trống là danh mục gốc)
          </span>
          <select
            name="parentId"
            defaultValue={dangSua?.parentId ?? ""}
            className={`mt-1 ${O}`}
          >
            <option value="">— Danh mục gốc —</option>
            {categories
              .filter(
                (item) =>
                  item.parentId === null &&
                  item.id !== dangSua?.id &&
                  item.id !== dangSua?.parentId,
              )
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            {dangSua?.parentId && (
              <option value={dangSua.parentId}>
                {categories.find((item) => item.id === dangSua.parentId)?.name ??
                  "Danh mục cha hiện tại"}
              </option>
            )}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Thứ tự hiển thị
          </span>
          <input
            name="position"
            type="number"
            min={0}
            defaultValue={dangSua?.position ?? categories.length}
            className={`mt-1 ${O}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Mô tả (hiện ở đầu trang danh mục)
          </span>
          <textarea
            name="description"
            rows={3}
            maxLength={500}
            defaultValue={dangSua?.description ?? ""}
            className={`mt-1 ${O}`}
            placeholder="Váy đầm cotton, váy công chúa cho bé gái 1–12 tuổi."
          />
        </label>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {dangSua ? "Lưu thay đổi" : "Thêm danh mục"}
          </button>

          {dangSua && (
            <button
              type="button"
              onClick={() => setDangSua(null)}
              className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold transition hover:border-brand-500"
            >
              Huỷ
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
