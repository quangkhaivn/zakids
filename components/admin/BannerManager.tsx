"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Loader2,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
  Trash2,
  Plus,
} from "lucide-react";
import {
  saveBannerAction,
  toggleBannerAction,
  deleteBannerAction,
} from "@/app/actions/content";

export type BannerRow = {
  id: string;
  title: string;
  image: string;
  link: string | null;
  position: string;
  order: number;
  isActive: boolean;
};

const VI_TRI_LABEL: Record<string, string> = {
  HERO: "Đầu trang chủ",
  SIDEBAR: "Cột bên",
  FOOTER: "Chân trang",
};

const O = "w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500";

export default function BannerManager({ banners }: { banners: BannerRow[] }) {
  const router = useRouter();
  const [dangSua, setDangSua] = useState<BannerRow | null>(null);
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [pending, startTransition] = useTransition();

  function ketQua(result: { ok: boolean; message?: string; error?: string }) {
    if (result.ok) {
      setMessage({ type: "ok", text: result.message ?? "Đã lưu." });
      setDangSua(null);
      router.refresh();
    } else {
      setMessage({ type: "error", text: result.error ?? "Có lỗi xảy ra." });
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;
    setMessage(null);

    startTransition(async () => {
      const result = await saveBannerAction(formData);
      if (result.ok && !dangSua) form.reset();
      ketQua(result);
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        {banners.map((banner) => (
          <article
            key={banner.id}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white p-3"
          >
            <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-surface">
              <Image
                src={banner.image}
                alt=""
                fill
                sizes="112px"
                className="object-cover"
              />
            </div>

            <div className="min-w-40 flex-1">
              <p className="text-sm font-bold">{banner.title}</p>
              <p className="text-xs text-muted">
                {VI_TRI_LABEL[banner.position] ?? banner.position} · thứ tự{" "}
                {banner.order}
              </p>
              {banner.link && (
                <p className="truncate text-xs text-muted">→ {banner.link}</p>
              )}
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setDangSua(banner)}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-brand-500"
              >
                Sửa
              </button>

              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(async () =>
                    ketQua(await toggleBannerAction(banner.id)),
                  )
                }
                className="flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-brand-500 disabled:opacity-50"
              >
                {banner.isActive ? (
                  <Eye className="size-3.5" aria-hidden />
                ) : (
                  <EyeOff className="size-3.5" aria-hidden />
                )}
                {banner.isActive ? "Đang hiện" : "Đang ẩn"}
              </button>

              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(async () =>
                    ketQua(await deleteBannerAction(banner.id)),
                  )
                }
                className="rounded-lg border border-line px-2.5 py-1.5 text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
                aria-label={`Xoá banner ${banner.title}`}
              >
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </div>
          </article>
        ))}

        {banners.length === 0 && (
          <div className="rounded-xl border border-line bg-white p-10 text-center">
            <p className="text-sm font-bold">Chưa có banner nào</p>
            <p className="mt-1 text-xs text-muted">
              Thêm banner ở form bên cạnh để hiện lên đầu trang chủ.
            </p>
          </div>
        )}
      </div>

      <form
        onSubmit={submit}
        key={dangSua?.id ?? "moi"}
        className="h-fit space-y-3 rounded-xl border border-line bg-white p-5"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
          {dangSua ? "Sửa banner" : <Plus className="size-4" aria-hidden />}
          {dangSua ? "" : "Thêm banner"}
        </h2>

        {dangSua && <input type="hidden" name="id" value={dangSua.id} />}

        <label className="block">
          <span className="text-xs font-semibold text-muted">Tiêu đề</span>
          <input
            name="title"
            required
            defaultValue={dangSua?.title}
            className={`mt-1 ${O}`}
            placeholder="Khuyến mãi tháng 10"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Đường dẫn ảnh
          </span>
          <input
            name="image"
            required
            defaultValue={dangSua?.image}
            className={`mt-1 ${O}`}
            placeholder="/banners/hero-1.svg"
          />
          <span className="mt-1 block text-xs text-muted">
            Chép file ảnh vào thư mục public/banners/ rồi ghi đường dẫn như ví
            dụ. Ảnh đầu trang chủ nên rộng 1200×400.
          </span>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Bấm vào banner thì đi đâu (không bắt buộc)
          </span>
          <input
            name="link"
            defaultValue={dangSua?.link ?? ""}
            className={`mt-1 ${O}`}
            placeholder="/danh-muc/vay-dam"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold text-muted">Vị trí</span>
            <select
              name="position"
              defaultValue={dangSua?.position ?? "HERO"}
              className={`mt-1 ${O}`}
            >
              <option value="HERO">Đầu trang chủ</option>
              <option value="SIDEBAR">Cột bên</option>
              <option value="FOOTER">Chân trang</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-muted">Thứ tự</span>
            <input
              name="order"
              type="number"
              min={0}
              defaultValue={dangSua?.order ?? 0}
              className={`mt-1 ${O}`}
            />
          </label>
        </div>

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

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {dangSua ? "Lưu thay đổi" : "Thêm banner"}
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
