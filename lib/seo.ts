import { AGE_GROUPS, GENDERS, OCCASIONS } from "@/lib/kids";
import { catalogHref, parseCatalogParams, type CatalogFilters } from "@/lib/catalog";

/**
 * Địa chỉ gốc của website, ví dụ https://zakids.vn (không có dấu / ở cuối).
 * Lấy từ NEXT_PUBLIC_SITE_URL — nhớ đặt đúng tên miền thật khi chạy thật,
 * vì sitemap và robots.txt đều ghi đường dẫn tuyệt đối theo giá trị này.
 */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

/** Biến đường dẫn tương đối (/products/a.svg) thành tuyệt đối; link https giữ nguyên. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${siteUrl()}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

const EMPTY = parseCatalogParams({});

/**
 * Các trang lọc đáng để Google lập chỉ mục riêng: "Đồ bé gái", "Đồ sơ sinh",
 * "Đồ đi biển"... — đúng những cụm mẹ hay tìm.
 *
 * Mọi tổ hợp lọc khác (size + màu + giá...) có hàng nghìn kiểu kết hợp và nội
 * dung gần trùng nhau, nên khai canonical về /san-pham để không bị Google
 * coi là trang trùng lặp.
 */
export const CATALOG_LANDINGS: CatalogFilters[] = [
  EMPTY,
  ...GENDERS.filter((gender) => gender.code !== "UNISEX").map((gender) => ({
    ...EMPTY,
    gioi: [gender.slug],
  })),
  // Mục "Sơ sinh" trên menu gộp hai nhóm tuổi đầu
  { ...EMPTY, tuoi: ["0-6m", "6-12m"] },
  ...AGE_GROUPS.map((group) => ({ ...EMPTY, tuoi: [group.code] })),
  ...OCCASIONS.map((occasion) => ({ ...EMPTY, dip: [occasion.code] })),
  { ...EMPTY, khuyenMai: true },
];

/** Đường dẫn chuẩn hoá của bộ lọc, bỏ qua thứ tự lựa chọn, kiểu sắp xếp và số trang. */
function landingKey(filters: CatalogFilters): string {
  // Giữ dấu phẩy nguyên dạng ("?tuoi=0-6m,6-12m") cho khớp link trên menu
  return catalogHref("/san-pham", {
    ...filters,
    tuoi: [...filters.tuoi].sort(),
    gioi: [...filters.gioi].sort(),
    dip: [...filters.dip].sort(),
    sapXep: "noi-bat",
    trang: 1,
  }).replace(/%2C/gi, ",");
}

const LANDING_KEYS = new Set(CATALOG_LANDINGS.map(landingKey));

/** Đường dẫn trang lọc dùng trong sitemap. */
export function catalogLandingPaths(): string[] {
  return [...LANDING_KEYS];
}

/**
 * Canonical cho trang /san-pham theo bộ lọc đang chọn: trang lọc chính thì
 * trỏ về chính nó (giữ số trang), còn lại trỏ về /san-pham.
 */
export function catalogCanonical(filters: CatalogFilters): string {
  const key = landingKey(filters);
  if (!LANDING_KEYS.has(key)) return "/san-pham";
  if (filters.trang <= 1) return key;
  return `${key}${key.includes("?") ? "&" : "?"}trang=${filters.trang}`;
}
