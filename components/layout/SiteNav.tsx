"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, Ruler } from "lucide-react";
import { OCCASIONS } from "@/lib/kids";

/**
 * Menu chính lọc theo cách bố mẹ thực sự nghĩ: tuổi và giới tính của con
 * trước, loại đồ sau. Mỗi mục là một bộ lọc sẵn trên trang danh sách sản phẩm.
 */
const ITEMS = [
  { label: "Sơ sinh", href: "/san-pham?tuoi=0-6m,6-12m", match: { tuoi: "0-6m,6-12m" } },
  { label: "Bé gái", href: "/san-pham?gioi=be-gai", match: { gioi: "be-gai" } },
  { label: "Bé trai", href: "/san-pham?gioi=be-trai", match: { gioi: "be-trai" } },
] as const;

export default function SiteNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isActive = (match: Record<string, string>) =>
    pathname === "/san-pham" &&
    Object.entries(match).every(([key, value]) => searchParams.get(key) === value);

  const linkClass = (active: boolean, extra = "") =>
    `flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-bold transition ${
      active ? "bg-brand-500 text-white" : "text-ink hover:bg-brand-50 hover:text-brand-600"
    } ${extra}`;

  const currentDip = pathname === "/san-pham" ? searchParams.get("dip") : null;

  return (
    <nav aria-label="Menu chính" className="border-t border-line bg-white">
      <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-2 py-1.5 sm:px-4 lg:overflow-visible">
        {ITEMS.map((item) => (
          <Link key={item.label} href={item.href} className={linkClass(isActive(item.match))}>
            {item.label}
          </Link>
        ))}

        {/* Màn hình lớn: menu thả xuống. Điện thoại: không có hover nên dẫn
            sang trang danh mục để chọn dịp */}
        <div className="group relative hidden lg:block">
          <button
            type="button"
            className={linkClass(Boolean(currentDip && currentDip !== "qua-tang"))}
            aria-haspopup="true"
          >
            Theo dịp
            <ChevronDown className="size-4 transition group-hover:rotate-180 group-focus-within:rotate-180" aria-hidden />
          </button>
          <div className="invisible absolute left-0 top-full z-50 w-64 pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
            <ul className="rounded-2xl border border-line bg-white p-2 shadow-xl">
              {OCCASIONS.filter((o) => o.code !== "qua-tang").map((occasion) => (
                <li key={occasion.code}>
                  <Link
                    href={`/san-pham?dip=${occasion.code}`}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-brand-50 hover:text-brand-600"
                  >
                    <span aria-hidden>{occasion.emoji}</span>
                    {occasion.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Link href="/danh-muc#theo-dip" className={linkClass(false, "lg:hidden")}>
          Theo dịp
        </Link>

        <Link href="/san-pham?dip=qua-tang" className={linkClass(currentDip === "qua-tang")}>
          🎁 Quà tặng
        </Link>
        <Link
          href="/san-pham?khuyen-mai=1"
          className={linkClass(pathname === "/san-pham" && searchParams.get("khuyen-mai") === "1", "text-accent-600")}
        >
          Khuyến mãi
        </Link>
        <Link href="/goc-cua-me" className={linkClass(pathname.startsWith("/goc-cua-me"))}>
          Góc của mẹ
        </Link>
        <Link
          href="/goi-y-size"
          className={`ml-auto ${linkClass(pathname === "/goi-y-size")} border border-brand-200 text-brand-600`}
        >
          <Ruler className="size-4" aria-hidden />
          Gợi ý size
        </Link>
      </div>
    </nav>
  );
}
