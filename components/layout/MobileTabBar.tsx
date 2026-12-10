"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, LayoutGrid, ShoppingBag, MessageCircle, User } from "lucide-react";
import { useCart, cartItemCount } from "@/store/cart";
import { zaloHref } from "@/lib/site-config";

/**
 * Thanh cố định ở đáy màn hình điện thoại — phần lớn bố mẹ mua bằng điện
 * thoại, một tay bế con, nên năm việc hay làm nhất phải nằm trong tầm ngón cái.
 */
export default function MobileTabBar({ zalo }: { zalo: string }) {
  const pathname = usePathname();
  const items = useCart((state) => state.items);
  const hydrated = useCart((state) => state.hydrated);
  const count = cartItemCount(items);

  if (pathname.startsWith("/admin")) return null;

  const tab = (active: boolean) =>
    `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold transition ${
      active ? "text-brand-600" : "text-muted"
    }`;

  return (
    <nav
      aria-label="Thanh điều hướng nhanh"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <Link href="/tim-kiem" className={tab(pathname === "/tim-kiem")}>
        <Search className="size-5" aria-hidden />
        Tìm kiếm
      </Link>
      <Link href="/danh-muc" className={tab(pathname.startsWith("/danh-muc") || pathname === "/san-pham")}>
        <LayoutGrid className="size-5" aria-hidden />
        Danh mục
      </Link>
      <Link href="/gio-hang" className={tab(pathname === "/gio-hang")}>
        <span className="relative">
          <ShoppingBag className="size-5" aria-hidden />
          {hydrated && count > 0 && (
            <span className="absolute -right-2.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-[10px] text-white">
              {count}
            </span>
          )}
        </span>
        Giỏ hàng
      </Link>
      <a href={zaloHref(zalo)} target="_blank" rel="noopener noreferrer" className={tab(false)}>
        <MessageCircle className="size-5 text-[#0068ff]" aria-hidden />
        Chat Zalo
      </a>
      <Link href="/tai-khoan/don-hang" className={tab(pathname.startsWith("/tai-khoan"))}>
        <User className="size-5" aria-hidden />
        Tài khoản
      </Link>
    </nav>
  );
}
