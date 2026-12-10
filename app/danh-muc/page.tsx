import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { iconCuaDanhMuc } from "@/lib/category-icons";
import { AGE_GROUPS, OCCASIONS } from "@/lib/kids";

export const metadata: Metadata = {
  title: "Danh mục",
  description: "Tìm đồ cho bé theo loại, theo tuổi hoặc theo dịp mặc.",
};

const NEN = ["bg-mint-50", "bg-pink-soft", "bg-cream-100", "bg-sky-soft"];

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    where: { isActive: true, parentId: null },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      icon: true,
      _count: { select: { products: { where: { status: "ACTIVE" } } } },
      children: {
        where: { isActive: true },
        orderBy: [{ position: "asc" }, { name: "asc" }],
        select: { id: true, name: true, slug: true },
      },
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      <nav aria-label="Đường dẫn" className="flex items-center gap-1 text-xs text-muted">
        <Link href="/" className="hover:text-brand-600">
          Trang chủ
        </Link>
        <ChevronRight className="size-3" aria-hidden />
        <span className="text-ink">Danh mục</span>
      </nav>

      <h1 className="mt-3 text-2xl font-extrabold">Mẹ tìm đồ cho bé theo…</h1>

      <section className="mt-5" aria-labelledby="theo-tuoi">
        <h2 id="theo-tuoi" className="text-lg font-extrabold">Theo tuổi</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {AGE_GROUPS.map((item, index) => (
            <Link
              key={item.code}
              href={`/san-pham?tuoi=${item.code}`}
              className={`rounded-2xl ${NEN[index % NEN.length]} px-4 py-4 text-center font-bold transition hover:-translate-y-0.5`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="theo-loai">
        <h2 id="theo-loai" className="text-lg font-extrabold">Theo loại đồ</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => {
            const Icon = iconCuaDanhMuc(category.icon);
            return (
              <div key={category.id} className="rounded-2xl border border-line bg-white p-4">
                <Link href={`/danh-muc/${category.slug}`} className="group flex items-center gap-3">
                  <span className={`grid size-12 place-items-center rounded-2xl ${NEN[index % NEN.length]}`}>
                    <Icon className="size-6 text-brand-700" aria-hidden />
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold group-hover:text-brand-600">{category.name}</span>
                    <span className="text-xs text-muted">{category._count.products} mẫu</span>
                  </span>
                  <ChevronRight className="size-4 text-muted" aria-hidden />
                </Link>
                {category.children.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {category.children.map((child) => (
                      <Link
                        key={child.id}
                        href={`/danh-muc/${child.slug}`}
                        className="rounded-full bg-surface px-3 py-1 text-xs font-semibold hover:bg-cream-100"
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section id="theo-dip" className="mt-8 scroll-mt-32" aria-labelledby="theo-dip-title">
        <h2 id="theo-dip-title" className="text-lg font-extrabold">Theo dịp</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {OCCASIONS.map((item, index) => (
            <Link
              key={item.code}
              href={`/san-pham?dip=${item.code}`}
              className={`flex items-center gap-2 rounded-2xl ${NEN[(index + 1) % NEN.length]} px-4 py-3.5 font-bold transition hover:-translate-y-0.5`}
            >
              <span className="text-2xl" aria-hidden>
                {item.emoji}
              </span>
              {item.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
