import Link from "next/link";
import type { Metadata } from "next";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { boDau } from "@/lib/text";
import CatalogView from "@/components/catalog/CatalogView";
import SearchBox from "@/components/layout/SearchBox";
import { buildCatalogWhere, parseCatalogParams } from "@/lib/catalog";
import { getSettings, zaloHref } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Tìm kiếm",
  robots: { index: false },
};

const GOI_Y = [
  "đồ bộ bé gái",
  "váy 2 tuổi",
  "body sơ sinh",
  "áo thun bé trai",
  "đồ ngủ cotton",
  "đồ tết",
  "set đi biển",
  "quần jean",
];

export default async function SearchPage(props: PageProps<"/tim-kiem">) {
  const filters = parseCatalogParams(await props.searchParams);
  const keyword = filters.q;

  if (!keyword) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-extrabold">Mẹ đang tìm gì cho bé?</h1>
        <p className="mt-1 text-sm text-muted">
          Gõ có dấu hay không dấu đều được, ví dụ “vay 2 tuoi”.
        </p>
        <SearchBox className="mt-4" autoFocus />
        <p className="mt-6 text-sm font-bold">Mọi người hay tìm</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {GOI_Y.map((tu) => (
            <Link
              key={tu}
              href={`/tim-kiem?q=${encodeURIComponent(tu)}`}
              className="flex items-center gap-1.5 rounded-full bg-cream-100 px-3.5 py-2 text-sm hover:bg-cream-200"
            >
              <Search className="size-3.5 text-muted" aria-hidden />
              {tu}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  // Ghi lại từ khoá (chỉ trang đầu, chưa lọc) để trang quản trị biết khách
  // tìm gì mà shop chưa có. Ghi lỗi không được làm hỏng trang tìm kiếm.
  if (filters.trang === 1) {
    const soKetQua = await prisma.product
      .count({ where: buildCatalogWhere({ ...parseCatalogParams({}), q: keyword }) })
      .catch(() => 0);
    await prisma.searchLog
      .create({
        data: { keyword, normalized: boDau(keyword), resultCount: soKetQua },
      })
      .catch(() => null);
  }

  const settings = await getSettings();

  return (
    <CatalogView
      basePath="/tim-kiem"
      filters={filters}
      title={`Kết quả cho “${keyword}”`}
      crumbs={[{ label: "Tìm kiếm" }]}
      zaloLink={settings.zalo ? zaloHref(settings.zalo) : null}
    />
  );
}
