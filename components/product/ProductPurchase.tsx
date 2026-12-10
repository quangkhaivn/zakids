"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, ShoppingBag, Ruler, ChevronDown } from "lucide-react";
import { useCart } from "@/store/cart";
import { sortSizes, sizeInfo } from "@/lib/kids";
import SizeAdvisor from "@/components/product/SizeAdvisor";
import { trackAddToCart } from "@/lib/analytics";

export type PurchaseVariant = {
  id: string;
  size: string;
  color: string;
  stock: number;
};

/**
 * Chọn màu → chọn size → số lượng → thêm vào giỏ.
 *
 * Size hết hàng vẫn hiện (gạch chéo) để mẹ biết mẫu có size đó, chỉ là đang
 * hết — giấu đi thì mẹ tưởng mẫu không may size của con.
 */
export default function ProductPurchase({
  product,
  variants,
}: {
  product: {
    id: string;
    name: string;
    slug: string;
    image: string | null;
    price: number;
  };
  variants: PurchaseVariant[];
}) {
  const router = useRouter();
  const addItem = useCart((state) => state.addItem);

  const colors = useMemo(
    () => [...new Set(variants.map((v) => v.color))],
    [variants],
  );
  const hasColors = colors.some(Boolean);

  // Mặc định chọn màu đầu tiên còn hàng
  const [color, setColor] = useState(
    () => colors.find((c) => variants.some((v) => v.color === c && v.stock > 0)) ?? colors[0] ?? "",
  );
  const [size, setSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [needSize, setNeedSize] = useState(false);
  const [showAdvisor, setShowAdvisor] = useState(false);

  const sizesOfColor = sortSizes(
    variants.filter((v) => v.color === color).map((v) => v.size),
  );
  const current = variants.find((v) => v.color === color && v.size === size);
  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const availableSizes = sortSizes(
    variants.filter((v) => v.color === color && v.stock > 0).map((v) => v.size),
  );

  function pickColor(next: string) {
    setColor(next);
    // Size đang chọn không có ở màu mới thì bỏ chọn
    if (size && !variants.some((v) => v.color === next && v.size === size && v.stock > 0)) {
      setSize(null);
    }
    setQuantity(1);
  }

  function add(buyNow: boolean) {
    if (!current) {
      setNeedSize(true);
      return;
    }
    addItem(
      {
        variantId: current.id,
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: product.image,
        size: current.size,
        color: current.color,
        price: product.price,
        stock: current.stock,
      },
      quantity,
    );
    trackAddToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      quantity,
      variant: [current.size, current.color].filter(Boolean).join(" / "),
    });
    if (buyNow) {
      router.push("/thanh-toan");
      return;
    }
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  if (totalStock === 0) {
    return (
      <p className="rounded-xl bg-accent-50 px-4 py-3 text-sm font-semibold text-accent-600">
        Mẫu này tạm hết hàng tất cả các size. Nhắn Zalo để shop báo ngay khi về
        hàng nhé.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {hasColors && (
        <div>
          <p className="text-sm font-bold">
            Màu: <span className="font-semibold text-muted">{color}</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {colors.map((c) => {
              const out = !variants.some((v) => v.color === c && v.stock > 0);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => pickColor(c)}
                  aria-pressed={c === color}
                  className={`rounded-full border-2 px-4 py-1.5 text-sm font-semibold transition ${
                    c === color
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-line bg-white hover:border-brand-300"
                  } ${out ? "opacity-50" : ""}`}
                >
                  {c}
                  {out && " (hết)"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold">
            Size:{" "}
            <span className="font-semibold text-muted">
              {size ? `${size} — bé cao ${sizeInfo(size)?.heightFrom}–${sizeInfo(size)?.heightTo} cm` : "chọn theo chiều cao của bé"}
            </span>
          </p>
          <button
            type="button"
            onClick={() => setShowAdvisor((value) => !value)}
            aria-expanded={showAdvisor}
            className="flex items-center gap-1 text-sm font-bold text-brand-600 hover:underline"
          >
            <Ruler className="size-4" aria-hidden />
            Gợi ý size cho bé
            <ChevronDown className={`size-4 transition ${showAdvisor ? "rotate-180" : ""}`} aria-hidden />
          </button>
        </div>

        {showAdvisor && (
          <div className="mt-2">
            <SizeAdvisor
              availableSizes={availableSizes}
              onPick={(picked) => {
                setSize(picked);
                setNeedSize(false);
              }}
            />
          </div>
        )}

        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Chọn size">
          {sizesOfColor.map((code) => {
            const variant = variants.find((v) => v.color === color && v.size === code);
            const out = !variant || variant.stock === 0;
            const low = variant && variant.stock > 0 && variant.stock <= 3;
            return (
              <button
                key={code}
                type="button"
                role="radio"
                aria-checked={size === code}
                disabled={out}
                onClick={() => {
                  setSize(code);
                  setNeedSize(false);
                  setQuantity(1);
                }}
                title={sizeInfo(code)?.ageLabel}
                className={`relative min-w-14 rounded-xl border-2 px-3 py-2 text-sm font-bold transition ${
                  size === code
                    ? "border-brand-500 bg-brand-500 text-white"
                    : out
                      ? "cursor-not-allowed border-line bg-surface text-muted line-through"
                      : "border-line bg-white hover:border-brand-300"
                }`}
              >
                {code}
                <span className={`block text-[10px] font-semibold ${size === code ? "text-white/85" : "text-muted"}`}>
                  {sizeInfo(code)?.ageLabel ?? ""}
                </span>
                {low && size !== code && (
                  <span className="absolute -right-1.5 -top-2 rounded-full bg-accent-500 px-1.5 text-[10px] text-white">
                    còn {variant.stock}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {needSize && (
          <p className="mt-2 text-sm font-semibold text-accent-600" role="alert">
            Bạn chọn size cho bé trước nhé. Chưa chắc size nào? Bấm “Gợi ý size
            cho bé”.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-full border border-line bg-white">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label="Giảm số lượng"
            className="grid size-10 place-items-center text-muted hover:text-ink"
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <span className="w-8 text-center text-sm font-bold" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(current?.stock ?? 20, q + 1))}
            disabled={current ? quantity >= current.stock : false}
            aria-label="Tăng số lượng"
            className="grid size-10 place-items-center text-muted hover:text-ink disabled:opacity-40"
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        {current && (
          <span className="text-xs text-muted">Còn {current.stock} chiếc size {current.size}</span>
        )}
      </div>

      {/* Trên điện thoại hai nút dính đáy màn hình để luôn trong tầm tay */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 flex gap-2 border-t border-line bg-white p-3 lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <button
          type="button"
          onClick={() => add(false)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-brand-500 bg-white px-5 py-3 text-sm font-extrabold text-brand-600 transition hover:bg-brand-50"
        >
          {added ? <Check className="size-4" aria-hidden /> : <ShoppingBag className="size-4" aria-hidden />}
          {added ? "Đã thêm vào giỏ" : "Thêm vào giỏ"}
        </button>
        <button
          type="button"
          onClick={() => add(true)}
          className="flex-1 rounded-full bg-accent-500 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-accent-600"
        >
          Mua ngay
        </button>
      </div>
    </div>
  );
}
