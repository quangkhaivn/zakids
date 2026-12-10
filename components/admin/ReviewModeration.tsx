"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, EyeOff, Trash2, Star, BadgeCheck } from "lucide-react";
import { moderateReviewAction } from "@/app/actions/reviews";
import { fitLabel } from "@/lib/kids";

export type ReviewRow = {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  images: string[];
  sizeBought: string | null;
  fit: string | null;
  reply: string | null;
  isApproved: boolean;
  isVerifiedPurchase: boolean;
  createdAt: string;
  productName: string;
  productSlug: string;
};

export default function ReviewModeration({ review }: { review: ReviewRow }) {
  const router = useRouter();
  const [loi, setLoi] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function chay(hanhDong: "DUYET" | "AN" | "XOA", reply?: string) {
    setLoi(null);
    const formData = new FormData();
    formData.set("id", review.id);
    formData.set("hanhDong", hanhDong);
    if (reply !== undefined) formData.set("reply", reply);

    startTransition(async () => {
      const result = await moderateReviewAction(formData);
      if (result.ok) router.refresh();
      else setLoi(result.error);
    });
  }

  function traLoi(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reply = new FormData(event.currentTarget).get("reply");
    chay("DUYET", typeof reply === "string" ? reply : "");
  }

  return (
    <article className="rounded-xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex" aria-label={`${review.rating} trên 5 sao`}>
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className={`size-3.5 ${
                    i < review.rating
                      ? "fill-amber-400 text-amber-400"
                      : "text-line"
                  }`}
                  aria-hidden
                />
              ))}
            </span>
            <span className="text-sm font-bold">{review.authorName}</span>
            {review.isVerifiedPurchase && (
              <span className="flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
                <BadgeCheck className="size-3.5" aria-hidden />
                Đã mua hàng
              </span>
            )}
            <span className="text-xs text-muted">{review.createdAt}</span>
          </div>

          <p className="mt-0.5 text-xs text-muted">
            Sản phẩm: {review.productName}
          </p>
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            review.isApproved
              ? "bg-green-50 text-green-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          {review.isApproved ? "Đang hiện" : "Chờ duyệt"}
        </span>
      </div>

      <p className="mt-3 rounded-lg bg-surface p-3 text-sm">{review.comment}</p>

      {(review.sizeBought || review.fit) && (
        <p className="mt-2 text-xs text-muted">
          {review.sizeBought && <>Size đã mua: {review.sizeBought}</>}
          {review.sizeBought && review.fit && " · "}
          {fitLabel(review.fit)}
        </p>
      )}

      {review.images.length > 0 && (
        <div className="mt-2">
          <p className="text-xs font-semibold text-amber-700">
            Có {review.images.length} ảnh — kiểm tra kỹ ảnh trẻ em trước khi
            duyệt (không lộ mặt rõ, địa chỉ, trường học).
          </p>
          <div className="mt-1.5 flex gap-2">
            {review.images.map((src) => (
              <a key={src} href={src} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh khách gửi, phục vụ qua route riêng */}
                <img
                  src={src}
                  alt="Ảnh khách gửi"
                  className="size-20 rounded-lg border border-line object-cover"
                />
              </a>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={traLoi} className="mt-3">
        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Phản hồi của cửa hàng (hiện công khai dưới đánh giá)
          </span>
          <textarea
            name="reply"
            rows={2}
            defaultValue={review.reply ?? ""}
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
            placeholder="Cảm ơn mẹ đã tin chọn Zakids cho bé..."
          />
        </label>

        {loi && <p className="mt-2 text-xs text-red-600">{loi}</p>}

        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
          >
            {pending ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Check className="size-3.5" aria-hidden />
            )}
            {review.isApproved ? "Lưu phản hồi" : "Duyệt và cho hiện"}
          </button>

          {review.isApproved && (
            <button
              type="button"
              disabled={pending}
              onClick={() => chay("AN")}
              className="flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 text-xs font-semibold transition hover:border-brand-500 disabled:opacity-50"
            >
              <EyeOff className="size-3.5" aria-hidden />
              Ẩn đi
            </button>
          )}

          <button
            type="button"
            disabled={pending}
            onClick={() => chay("XOA")}
            className="flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 text-xs font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Xoá
          </button>
        </div>
      </form>
    </article>
  );
}
