"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Repeat,
  Zap,
  Settings,
  Sparkles,
  Tag,
  FileText,
  Mail,
  MessageSquare,
  BarChart3,
  Users,
  FolderTree,
} from "lucide-react";
import { coQuyen, type KhuVuc } from "@/lib/permissions";
import type { Role } from "@/lib/generated/prisma/client";

const LINKS: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  khuVuc: KhuVuc;
  exact?: boolean;
}[] = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, khuVuc: "tong-quan", exact: true },
  { href: "/admin/san-pham", label: "Sản phẩm", icon: Package, khuVuc: "san-pham" },
  { href: "/admin/danh-muc", label: "Danh mục", icon: FolderTree, khuVuc: "danh-muc" },
  { href: "/admin/don-hang", label: "Đơn hàng", icon: ShoppingBag, khuVuc: "don-hang" },
  { href: "/admin/doi-size", label: "Đổi size", icon: Repeat, khuVuc: "doi-size" },
  { href: "/admin/khuyen-mai", label: "Mã giảm giá", icon: Tag, khuVuc: "khuyen-mai" },
  { href: "/admin/gio-vang", label: "Giờ vàng", icon: Zap, khuVuc: "gio-vang" },
  { href: "/admin/noi-dung", label: "Nội dung", icon: FileText, khuVuc: "noi-dung" },
  { href: "/admin/danh-gia", label: "Đánh giá", icon: MessageSquare, khuVuc: "danh-gia" },
  { href: "/admin/lien-he", label: "Hộp thư", icon: Mail, khuVuc: "lien-he" },
  { href: "/admin/thong-ke", label: "Thống kê", icon: BarChart3, khuVuc: "thong-ke" },
  { href: "/admin/tu-van-ai", label: "Nhật ký AI", icon: Sparkles, khuVuc: "tu-van-ai" },
  { href: "/admin/nhan-vien", label: "Nhân viên", icon: Users, khuVuc: "nhan-vien" },
  { href: "/admin/thiet-lap", label: "Thiết lập", icon: Settings, khuVuc: "thiet-lap" },
];

/**
 * Thanh điều hướng chỉ hiện những mục vai trò này vào được.
 *
 * Đây thuần là chuyện gọn mắt, không phải chặn truy cập — mỗi trang và mỗi
 * hành động đều tự kiểm tra quyền lại ở phía máy chủ.
 */
export default function AdminNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const links = LINKS.filter((link) => coQuyen(role, link.khuVuc));

  return (
    <nav className="mx-auto max-w-7xl px-2 sm:px-4">
      <div className="no-scrollbar flex gap-1 overflow-x-auto">
        {links.map((link) => {
          const active = link.exact
            ? pathname === link.href
            : pathname.startsWith(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "border-brand-500 text-brand-500"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              <link.icon className="size-4" aria-hidden />
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
