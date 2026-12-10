"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { User, LogOut, Package, LayoutDashboard, Baby, Heart } from "lucide-react";
import { laNhanVien } from "@/lib/permissions";
import { logoutAction } from "@/app/actions/auth";
import type { SessionUser } from "@/lib/auth";

export default function AccountMenu({ user }: { user: SessionUser | null }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Đóng menu khi bấm ra ngoài hoặc nhấn Esc
  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!user) {
    return (
      <Link
        href="/tai-khoan/dang-nhap"
        className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-ink transition hover:bg-brand-50"
      >
        <User className="size-5" aria-hidden />
        <span className="hidden sm:inline">Đăng nhập</span>
      </Link>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-ink transition hover:bg-brand-50"
      >
        <User className="size-5" aria-hidden />
        <span className="hidden max-w-24 truncate sm:inline">{user.name}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-2xl border border-line bg-white py-1 shadow-xl"
        >
          <div className="border-b border-line px-4 py-2">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>

          {laNhanVien(user.role) && (
            <Link
              href="/admin"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-surface"
            >
              <LayoutDashboard className="size-4" aria-hidden />
              Trang quản trị
            </Link>
          )}

          <Link
            href="/tai-khoan/don-hang"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-surface"
          >
            <Package className="size-4" aria-hidden />
            Đơn hàng của tôi
          </Link>

          <Link
            href="/tai-khoan/ho-so-be"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-surface"
          >
            <Baby className="size-4" aria-hidden />
            Hồ sơ của bé
          </Link>

          <Link
            href="/tai-khoan/yeu-thich"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-surface"
          >
            <Heart className="size-4" aria-hidden />
            Sản phẩm yêu thích
          </Link>

          <form action={logoutAction}>
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut className="size-4" aria-hidden />
              Đăng xuất
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
