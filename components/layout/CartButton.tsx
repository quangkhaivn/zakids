"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart, cartItemCount } from "@/store/cart";

export default function CartButton() {
  const items = useCart((state) => state.items);
  const hydrated = useCart((state) => state.hydrated);
  const count = cartItemCount(items);

  return (
    <Link
      href="/gio-hang"
      className="relative flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-ink transition hover:bg-brand-50"
    >
      <span className="relative">
        <ShoppingBag className="size-5" aria-hidden />
        {hydrated && count > 0 && (
          <span className="absolute -right-2 -top-2 grid min-w-4.5 place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
            {count}
          </span>
        )}
      </span>
      <span className="hidden sm:inline">Giỏ hàng</span>
    </Link>
  );
}
