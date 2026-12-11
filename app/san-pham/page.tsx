import type { Metadata } from "next";
import { catalogCanonical } from "@/lib/seo";
import CatalogView from "@/components/catalog/CatalogView";
import { parseCatalogParams, type CatalogFilters } from "@/lib/catalog";
import { AGE_GROUPS, GENDERS, OCCASIONS } from "@/lib/kids";
import { getSettings, zaloHref } from "@/lib/settings";

/**
 * Tiêu đề theo bộ lọc chính, để link menu "Bé gái", "Sơ sinh", "Đồ Tết"...
 * dẫn tới một trang có tên đàng hoàng chứ không phải "Tất cả sản phẩm".
 */
function tieuDe(filters: CatalogFilters): { title: string; description: string } {
  const phan: string[] = [];

  const soSinh =
    filters.tuoi.length === 2 &&
    filters.tuoi.includes("0-6m") &&
    filters.tuoi.includes("6-12m");

  if (filters.dip.length === 1) {
    phan.push(OCCASIONS.find((item) => item.code === filters.dip[0])?.label ?? "");
  }
  if (filters.gioi.length === 1) {
    const gioi = GENDERS.find((item) => item.slug === filters.gioi[0])?.label ?? "";
    phan.push(phan.length > 0 ? `cho ${gioi.toLowerCase()}` : `Đồ ${gioi.toLowerCase()}`);
  }
  if (soSinh) {
    phan.push(phan.length > 0 ? "sơ sinh" : "Đồ sơ sinh");
  } else if (filters.tuoi.length === 1) {
    phan.push(AGE_GROUPS.find((item) => item.code === filters.tuoi[0])?.label ?? "");
  }
  if (filters.khuyenMai && phan.length === 0) phan.push("Đang khuyến mãi");

  if (phan.length === 0) {
    return {
      title: "Tất cả quần áo trẻ em",
      description:
        "Quần áo cho bé từ sơ sinh đến 12 tuổi: chọn theo tuổi, size, màu, chất liệu và dịp mặc.",
    };
  }

  const title = phan.filter(Boolean).join(" ");
  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    description: `${title.charAt(0).toUpperCase() + title.slice(1)} — vải mềm an toàn, bảng size đo thực tế, đổi size miễn phí.`,
  };
}

export async function generateMetadata(
  props: PageProps<"/san-pham">,
): Promise<Metadata> {
  const filters = parseCatalogParams(await props.searchParams);
  const { title, description } = tieuDe(filters);
  return { title, description, alternates: { canonical: catalogCanonical(filters) } };
}

export default async function ProductsPage(props: PageProps<"/san-pham">) {
  const filters = parseCatalogParams(await props.searchParams);
  const { title, description } = tieuDe(filters);
  const settings = await getSettings();

  return (
    <CatalogView
      basePath="/san-pham"
      filters={filters}
      title={title}
      description={description}
      crumbs={[{ label: "Sản phẩm" }]}
      zaloLink={settings.zalo ? zaloHref(settings.zalo) : null}
    />
  );
}
