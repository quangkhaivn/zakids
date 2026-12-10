import Link from "next/link";
import { ChevronLeft, ChevronRight, X, Search, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import {
  PAGE_SIZE,
  SORTS,
  MATERIALS,
  PRICE_RANGES,
  FACET_SELECT,
  activeFilterCount,
  buildCatalogOrderBy,
  buildCatalogWhere,
  catalogHref,
  clearHref,
  countFacets,
  toggleHref,
  withHref,
  type CatalogFilters,
  type FilterKey,
} from "@/lib/catalog";
import { AGE_GROUPS, GENDERS, OCCASIONS } from "@/lib/kids";
import { PRODUCT_CARD_SELECT } from "@/lib/product-card";
import ProductCard from "@/components/product/ProductCard";
import FilterPanel from "@/components/catalog/FilterPanel";
import FilterDrawer from "@/components/catalog/FilterDrawer";
import SortSelect from "@/components/catalog/SortSelect";

export type Crumb = { label: string; href?: string };

/** Nhãn hiển thị cho từng lựa chọn đang bật, để vẽ các "chip" bỏ lọc */
function activeChips(basePath: string, filters: CatalogFilters) {
  const chips: { label: string; href: string }[] = [];
  const add = (key: FilterKey, label: (code: string) => string) => {
    for (const code of filters[key]) {
      chips.push({ label: label(code), href: toggleHref(basePath, filters, key, code) });
    }
  };

  add("tuoi", (code) => AGE_GROUPS.find((item) => item.code === code)?.label ?? code);
  add("gioi", (code) => GENDERS.find((item) => item.slug === code)?.label ?? code);
  add("size", (code) => `Size ${code}`);
  add("mau", (code) => code);
  add("chatLieu", (code) => MATERIALS.find((item) => item.code === code)?.label ?? code);
  add("dip", (code) => OCCASIONS.find((item) => item.code === code)?.label ?? code);

  const gia = PRICE_RANGES.find((item) => item.code === filters.gia);
  if (gia) chips.push({ label: gia.label, href: withHref(basePath, filters, { gia: null }) });
  if (filters.khuyenMai) {
    chips.push({ label: "Đang giảm giá", href: withHref(basePath, filters, { khuyenMai: false }) });
  }
  return chips;
}

export default async function CatalogView({
  basePath,
  filters,
  base = {},
  title,
  description,
  crumbs,
  lockGender = false,
  zaloLink,
}: {
  basePath: string;
  filters: CatalogFilters;
  /** Phạm vi cố định của trang, vd. một danh mục */
  base?: Prisma.ProductWhereInput;
  title: string;
  description?: string | null;
  crumbs: Crumb[];
  lockGender?: boolean;
  /** Link Zalo cho ô "không tìm thấy" */
  zaloLink?: string | null;
}) {
  const where = buildCatalogWhere(filters, base);
  // Phạm vi để đếm: trang + từ khoá, chưa áp các lựa chọn lọc
  const scope = buildCatalogWhere({ ...filters, tuoi: [], gioi: [], dip: [], size: [], mau: [], chatLieu: [], gia: null, khuyenMai: false }, base);

  const [products, total, facetRows] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: buildCatalogOrderBy(filters.sapXep),
      skip: (filters.trang - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: PRODUCT_CARD_SELECT,
    }),
    prisma.product.count({ where }),
    prisma.product.findMany({ where: scope, select: FACET_SELECT, take: 3000 }),
  ]);

  const facets = countFacets(facetRows);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const chips = activeChips(basePath, filters);
  const soLoc = activeFilterCount(filters);

  const panel = (
    <FilterPanel basePath={basePath} filters={filters} facets={facets} lockGender={lockGender} />
  );

  const pageHref = (trang: number) => catalogHref(basePath, { ...filters, trang });
  // Chỉ hiện vài trang quanh trang hiện tại, không bày ra 40 nút
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - filters.trang) <= 1,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1 text-xs text-muted">
        <Link href="/" className="hover:text-brand-600">
          Trang chủ
        </Link>
        {crumbs.map((crumb) => (
          <span key={crumb.label} className="flex items-center gap-1">
            <ChevronRight className="size-3" aria-hidden />
            {crumb.href ? (
              <Link href={crumb.href} className="hover:text-brand-600">
                {crumb.label}
              </Link>
            ) : (
              <span className="text-ink">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>

      <header className="mt-3">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-muted">{description}</p>}
      </header>

      {/* Lọc nhanh theo tuổi: thao tác đầu tiên của hầu hết bố mẹ */}
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4">
        {AGE_GROUPS.map((item) => {
          const active = filters.tuoi.includes(item.code);
          return (
            <Link
              key={item.code}
              href={toggleHref(basePath, filters, "tuoi", item.code)}
              scroll={false}
              aria-current={active ? "true" : undefined}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                active ? "bg-brand-500 text-white" : "bg-cream-100 text-ink hover:bg-cream-200"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-36 max-h-[calc(100vh-10rem)] overflow-y-auto rounded-2xl border border-line bg-white p-4">
            {panel}
          </div>
        </aside>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">
              <strong className="text-ink">{total}</strong> sản phẩm
            </p>
            <div className="flex items-center gap-2">
              <FilterDrawer activeCount={soLoc} total={total}>
                {panel}
              </FilterDrawer>
              <SortSelect
                value={filters.sapXep}
                options={SORTS.map((sort) => ({
                  ...sort,
                  href: withHref(basePath, filters, { sapXep: sort.code }),
                }))}
              />
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {chips.map((chip) => (
                <Link
                  key={chip.label}
                  href={chip.href}
                  scroll={false}
                  className="flex items-center gap-1 rounded-full bg-mint-50 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-mint-100"
                  aria-label={`Bỏ lọc ${chip.label}`}
                >
                  {chip.label}
                  <X className="size-3" aria-hidden />
                </Link>
              ))}
              <Link
                href={clearHref(basePath, filters)}
                scroll={false}
                className="px-2 text-xs font-semibold text-accent-600 hover:underline"
              >
                Xoá tất cả
              </Link>
            </div>
          )}

          {products.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-line bg-white p-8 text-center">
              <Search className="mx-auto size-9 text-line" aria-hidden />
              <p className="mt-3 text-base font-bold">Chưa có mẫu nào khớp</p>
              <p className="mt-1 text-sm text-muted">
                Mẹ thử bỏ bớt điều kiện lọc, hoặc nhắn shop — mẫu mới về mỗi tuần.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {soLoc > 0 && (
                  <Link
                    href={clearHref(basePath, filters)}
                    className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold hover:border-brand-500"
                  >
                    Bỏ bộ lọc
                  </Link>
                )}
                {zaloLink && (
                  <a
                    href={zaloLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
                  >
                    <MessageCircle className="size-4" aria-hidden />
                    Nhắn Zalo shop
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {products.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 4} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav aria-label="Phân trang" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
              {filters.trang > 1 && (
                <Link href={pageHref(filters.trang - 1)} className="grid size-10 place-items-center rounded-full border border-line bg-white hover:border-brand-500" aria-label="Trang trước">
                  <ChevronLeft className="size-4" aria-hidden />
                </Link>
              )}
              {pages.map((n, index) => (
                <span key={n} className="flex items-center gap-1.5">
                  {index > 0 && n - pages[index - 1] > 1 && <span className="px-1 text-muted">…</span>}
                  <Link
                    href={pageHref(n)}
                    aria-current={n === filters.trang ? "page" : undefined}
                    className={`grid size-10 place-items-center rounded-full border text-sm font-semibold transition ${
                      n === filters.trang
                        ? "border-brand-500 bg-brand-500 text-white"
                        : "border-line bg-white hover:border-brand-500"
                    }`}
                  >
                    {n}
                  </Link>
                </span>
              ))}
              {filters.trang < totalPages && (
                <Link href={pageHref(filters.trang + 1)} className="grid size-10 place-items-center rounded-full border border-line bg-white hover:border-brand-500" aria-label="Trang sau">
                  <ChevronRight className="size-4" aria-hidden />
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
