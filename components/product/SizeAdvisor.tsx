"use client";

import { useState, useSyncExternalStore } from "react";
import { Ruler, Sparkles } from "lucide-react";
import { adviseSize, sizeInfo, type SizeAdvice } from "@/lib/kids";

/**
 * Ô "Gợi ý size cho bé": nhập chiều cao, cân nặng → ra size nên mua.
 *
 * Chạy hoàn toàn trên trình duyệt, không gửi số đo của bé đi đâu cả. Nhớ số
 * đo lần trước trong máy để mẹ xem mẫu khác không phải gõ lại.
 */
type Props = {
  /** Size mẫu này đang có; bỏ trống để gợi ý theo bảng chuẩn */
  availableSizes?: string[];
  /** Gợi ý xong thì chọn luôn size đó trên trang sản phẩm */
  onPick?: (size: string) => void;
  compact?: boolean;
};

const STORAGE_KEY = "zakids-so-do";

/**
 * Số đo lưu trong máy chỉ đọc được ở trình duyệt. Đọc qua
 * useSyncExternalStore để lần dựng đầu khớp với HTML máy chủ gửi về (ô trống),
 * rồi mới điền số đo đã lưu — không bị lệch nội dung khi hydrate.
 */
export default function SizeAdvisor(props: Props) {
  const saved = useSyncExternalStore(
    () => () => {},
    () => localStorage.getItem(STORAGE_KEY) ?? "",
    () => "",
  );
  return <SizeAdvisorForm key={saved} saved={saved} {...props} />;
}

function SizeAdvisorForm({
  availableSizes,
  onPick,
  compact = false,
  saved,
}: Props & { saved: string }) {
  const [height, setHeight] = useState(() => parseSaved(saved).height);
  const [weight, setWeight] = useState(() => parseSaved(saved).weight);
  const [advice, setAdvice] = useState<SizeAdvice | null>(null);
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const h = Number(height.replace(",", "."));
    const w = weight ? Number(weight.replace(",", ".")) : null;
    const result = adviseSize({ heightCm: h, weightKg: w, availableSizes });
    if (!result) {
      setAdvice(null);
      setError("Chiều cao cần trong khoảng 40–175 cm. Bạn kiểm tra lại giúp shop nhé.");
      return;
    }
    setError(null);
    setAdvice(result);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ height, weight }));
    } catch {
      // Trình duyệt chặn lưu (chế độ ẩn danh) thì thôi, không ảnh hưởng gợi ý
    }
    if (result && onPick && availableSizes?.includes(result.size)) {
      onPick(result.size);
    }
  }

  const info = advice ? sizeInfo(advice.size) : undefined;

  return (
    <div className={compact ? "" : "rounded-2xl border border-brand-200 bg-mint-50 p-4"}>
      {!compact && (
        <p className="flex items-center gap-1.5 text-sm font-extrabold text-brand-700">
          <Ruler className="size-4" aria-hidden />
          Gợi ý size cho bé
        </p>
      )}
      <form onSubmit={submit} className="mt-2 flex flex-wrap items-end gap-2">
        <label className="w-28">
          <span className="text-xs font-semibold text-muted">Chiều cao (cm)</span>
          <input
            inputMode="decimal"
            required
            value={height}
            onChange={(event) => setHeight(event.target.value)}
            placeholder="85"
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </label>
        <label className="w-28">
          <span className="text-xs font-semibold text-muted">Cân nặng (kg)</span>
          <input
            inputMode="decimal"
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            placeholder="12"
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </label>
        <button
          type="submit"
          className="flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-600"
        >
          <Sparkles className="size-4" aria-hidden />
          Xem size
        </button>
      </form>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      {advice && (
        <div className="mt-3 rounded-xl bg-white p-3" aria-live="polite">
          <p className="text-sm">
            Bé nên mặc{" "}
            <strong className="rounded-full bg-accent-500 px-2.5 py-0.5 text-white">
              Size {advice.size}
            </strong>
            {info && <span className="ml-1 text-xs text-muted">(thường hợp bé {info.ageLabel})</span>}
          </p>
          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-muted">
            {advice.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          {advice.roomier && (
            <p className="mt-2 text-xs text-muted">
              Muốn mặc rộng rãi, dùng được lâu hơn: chọn size {advice.roomier}.
            </p>
          )}
          {availableSizes && !availableSizes.includes(advice.size) && (
            <p className="mt-2 text-xs font-semibold text-accent-600">
              Mẫu này tạm hết size phù hợp. Nhắn Zalo để shop báo khi có hàng.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function parseSaved(raw: string): { height: string; weight: string } {
  try {
    const value = JSON.parse(raw || "{}");
    return { height: String(value.height ?? ""), weight: String(value.weight ?? "") };
  } catch {
    return { height: "", weight: "" };
  }
}
