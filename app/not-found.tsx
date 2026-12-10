import Link from "next/link";
import { SearchX, Home, Search, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";

export default async function NotFound() {
  // Gợi ý danh mục để khách đi tiếp thay vì thoát trang
  const categories = await prisma.category
    .findMany({
      where: { isActive: true, parentId: null },
      orderBy: { position: "asc" },
      select: { id: true, name: true, slug: true },
      take: 8,
    })
    .catch(() => []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-50 text-brand-500">
        <SearchX className="size-7" aria-hidden />
      </span>

      <h1 className="mt-4 text-xl font-extrabold sm:text-2xl">
        Không tìm thấy trang này
      </h1>
      <p className="mt-2 text-sm text-muted">
        Có thể đường dẫn đã thay đổi, hoặc sản phẩm bạn tìm đã ngừng kinh doanh.
      </p>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Link
          href="/"
          className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          <Home className="size-4" aria-hidden />
          Về trang chủ
        </Link>
        <Link
          href="/tim-kiem"
          className="flex items-center gap-1.5 rounded-lg border border-line px-5 py-2.5 text-sm font-semibold transition hover:border-brand-500"
        >
          <Search className="size-4" aria-hidden />
          Tìm sản phẩm
        </Link>
        <Link
          href="/tu-van-ai"
          className="flex items-center gap-1.5 rounded-lg border border-accent-500 px-5 py-2.5 text-sm font-semibold text-accent-600 transition hover:bg-accent-50"
        >
          <Sparkles className="size-4" aria-hidden />
          Nhờ AI tư vấn
        </Link>
      </div>

      {categories.length > 0 && (
        <div className="mt-8">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">
            Xem theo danh mục
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/danh-muc/${category.slug}`}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-sm transition hover:border-brand-500 hover:text-brand-500"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
