"use client";

import Image from "next/image";
import Link from "next/link";
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from "lucide-react";
import FreeshipProgress from "@/components/product/FreeshipProgress";
import { variantLabel } from "@/lib/kids";
import { useCart, cartSubtotal } from "@/store/cart";
import { formatPrice } from "@/lib/format";

export default function CartView({
  phiGiaoHang,
  nguongMienPhiGiaoHang,
}: {
  phiGiaoHang: number;
  nguongMienPhiGiaoHang: number;
}) {
  const items = useCart((state) => state.items);
  const hydrated = useCart((state) => state.hydrated);
  const setQuantity = useCart((state) => state.setQuantity);
  const removeItem = useCart((state) => state.removeItem);
  const clear = useCart((state) => state.clear);

  // Trước khi đọc xong localStorage thì giữ khung trống để nội dung không nhảy
  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-xl bg-white" />;
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-white p-10 text-center">
        <ShoppingBag className="mx-auto size-10 text-brand-200" aria-hidden />
        <p className="mt-3 text-base font-bold">Giỏ hàng đang trống</p>
        <p className="mt-1 text-sm text-muted">
          Bé nhà mình đang cần đồ gì? Chọn theo tuổi cho nhanh nhé.
        </p>
        <Link
          href="/san-pham"
          className="mt-4 inline-flex rounded-full bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Tiếp tục mua sắm
        </Link>
      </div>
    );
  }

  const subtotal = cartSubtotal(items);
  const shippingFee = subtotal >= nguongMienPhiGiaoHang ? 0 : phiGiaoHang;

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {items.map((item) => (
            <li key={item.variantId} className="flex gap-3 p-4">
              <Link
                href={`/san-pham/${item.slug}`}
                className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-surface"
              >
                <Image
                  src={item.image ?? "/products/placeholder.svg"}
                  alt={item.name}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <Link
                  href={`/san-pham/${item.slug}`}
                  className="line-clamp-2 text-sm font-semibold transition hover:text-brand-500"
                >
                  {item.name}
                </Link>
                <p className="mt-1 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                  {variantLabel(item.size, item.color)}
                </p>
                <p className="mt-1 text-base font-extrabold text-accent-600">
                  {formatPrice(item.price)}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <div className="flex items-center rounded-lg border border-line">
                    <button
                      type="button"
                      onClick={() => setQuantity(item.variantId, item.quantity - 1)}
                      aria-label="Giảm số lượng"
                      className="grid size-8 place-items-center text-muted transition hover:text-ink"
                    >
                      <Minus className="size-3.5" aria-hidden />
                    </button>
                    <span className="w-9 text-center text-sm font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(item.variantId, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      aria-label="Tăng số lượng"
                      className="grid size-8 place-items-center text-muted transition hover:text-ink disabled:opacity-40"
                    >
                      <Plus className="size-3.5" aria-hidden />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    className="flex items-center gap-1 text-xs text-muted transition hover:text-red-600"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    Xoá
                  </button>

                  {item.quantity >= item.stock && (
                    <span className="text-xs text-accent-600">
                      Chỉ còn {item.stock} sản phẩm
                    </span>
                  )}
                </div>
              </div>

              <p className="hidden shrink-0 text-sm font-bold sm:block">
                {formatPrice(item.price * item.quantity)}
              </p>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={clear}
          className="mt-3 text-xs text-muted transition hover:text-red-600"
        >
          Xoá toàn bộ giỏ hàng
        </button>
      </div>

      <aside className="lg:sticky lg:top-44 lg:h-fit">
        <div className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-base font-extrabold">Tóm tắt đơn hàng</h2>

          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Tạm tính</dt>
              <dd className="font-semibold">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Phí giao hàng</dt>
              <dd className="font-semibold">
                {shippingFee === 0 ? "Miễn phí" : formatPrice(shippingFee)}
              </dd>
            </div>
          </dl>

          <div className="mt-3">
            <FreeshipProgress amount={subtotal} threshold={nguongMienPhiGiaoHang} />
          </div>

          <div className="mt-3 flex items-end justify-between border-t border-line pt-3">
            <span className="text-sm font-semibold">Tổng cộng</span>
            <span className="text-xl font-extrabold text-accent-600">
              {formatPrice(subtotal + shippingFee)}
            </span>
          </div>
          <p className="mt-1 text-right text-xs text-muted">
            Chưa gồm mã giảm giá và gói quà (chọn ở bước thanh toán)
          </p>

          <Link
            href="/thanh-toan"
            className="mt-4 flex items-center justify-center gap-1.5 rounded-full bg-accent-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-accent-600"
          >
            Tiến hành đặt hàng
            <ArrowRight className="size-4" aria-hidden />
          </Link>

          <Link
            href="/san-pham"
            className="mt-2 block text-center text-sm text-muted transition hover:text-brand-500"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </aside>
    </div>
  );
}
