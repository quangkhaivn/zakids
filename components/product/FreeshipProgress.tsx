import { Truck } from "lucide-react";
import { formatPrice } from "@/lib/format";

/** Thanh "Còn X₫ để được freeship" — lý do để bố mẹ thêm đôi tất vào giỏ. */
export default function FreeshipProgress({
  amount,
  threshold,
}: {
  amount: number;
  threshold: number;
}) {
  const remaining = Math.max(0, threshold - amount);
  const percent = threshold > 0 ? Math.min(100, Math.round((amount / threshold) * 100)) : 100;

  return (
    <div className="rounded-2xl bg-mint-50 p-3">
      <p className="flex items-center gap-1.5 text-xs font-bold text-brand-700">
        <Truck className="size-4" aria-hidden />
        {remaining > 0 ? (
          <span>
            Còn <span className="text-accent-600">{formatPrice(remaining)}</span> nữa để được
            miễn phí giao hàng
          </span>
        ) : (
          <span>Đơn của bạn đã được miễn phí giao hàng 🎉</span>
        )}
      </p>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-white"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="Tiến độ miễn phí giao hàng"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-300 to-brand-500 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
