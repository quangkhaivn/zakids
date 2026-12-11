import type { Prisma } from "@/lib/generated/prisma/client";
import { AGE_GROUPS, GENDERS, OCCASIONS, sortSizes } from "@/lib/kids";
import { boDau, searchTokenPattern, tachTuKhoa } from "@/lib/text";

/**
 * Bộ lọc danh sách sản phẩm — dùng chung cho /san-pham, /danh-muc/[slug] và
 * /tim-kiem.
 *
 * Mọi lựa chọn nằm trên URL (?tuoi=1-3y,4-6y&gioi=be-gai&size=100) để mẹ gửi
 * link cho nhau được, bấm quay lại không mất bộ lọc, và Google đọc được.
 *
 * Trong một nhóm, chọn nhiều giá trị nghĩa là "hoặc" (size 90 hoặc 100);
 * giữa các nhóm là "và" (bé gái và size 100).
 */

export const PAGE_SIZE = 24;

export const MATERIALS = [
  { code: "cotton", label: "Cotton", keywords: ["cotton"] },
  { code: "xo-muslin", label: "Vải xô, muslin", keywords: ["xô", "muslin"] },
  { code: "soi-tre", label: "Sợi tre", keywords: ["sợi tre", "bamboo"] },
  { code: "dui-linen", label: "Đũi, linen", keywords: ["đũi", "linen"] },
  { code: "ni-len", label: "Nỉ, len", keywords: ["nỉ", "len"] },
  { code: "jean-kaki", label: "Jean, kaki", keywords: ["jean", "denim", "kaki"] },
] as const;

export const PRICE_RANGES = [
  { code: "duoi-150k", label: "Dưới 150.000₫", min: 0, max: 150_000 },
  { code: "150k-300k", label: "150.000₫ – 300.000₫", min: 150_000, max: 300_000 },
  { code: "300k-500k", label: "300.000₫ – 500.000₫", min: 300_000, max: 500_000 },
  { code: "tren-500k", label: "Trên 500.000₫", min: 500_000, max: null },
] as const;

export const SORTS = [
  { code: "noi-bat", label: "Nổi bật" },
  { code: "moi-nhat", label: "Mới về" },
  { code: "ban-chay", label: "Bán chạy" },
  { code: "gia-tang", label: "Giá thấp → cao" },
  { code: "gia-giam", label: "Giá cao → thấp" },
] as const;

export type CatalogFilters = {
  q: string;
  tuoi: string[];
  gioi: string[];
  dip: string[];
  size: string[];
  mau: string[];
  chatLieu: string[];
  gia: string | null;
  khuyenMai: boolean;
  sapXep: string;
  trang: number;
};

export type FilterKey = "tuoi" | "gioi" | "dip" | "size" | "mau" | "chatLieu";

/** Tên tham số trên URL của từng nhóm lọc */
const PARAM: Record<FilterKey, string> = {
  tuoi: "tuoi",
  gioi: "gioi",
  dip: "dip",
  size: "size",
  mau: "mau",
  chatLieu: "chat-lieu",
};

type RawParams = Record<string, string | string[] | undefined>;

function list(value: string | string[] | undefined, allowed?: readonly string[]): string[] {
  const raw = Array.isArray(value) ? value.join(",") : (value ?? "");
  const items = [...new Set(raw.split(",").map((item) => item.trim()).filter(Boolean))];
  // Giới hạn độ dài để URL lạ không đẩy cả nghìn điều kiện vào câu truy vấn
  return (allowed ? items.filter((item) => allowed.includes(item)) : items)
    .slice(0, 20)
    .map((item) => item.slice(0, 40));
}

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export function parseCatalogParams(params: RawParams): CatalogFilters {
  const sapXep = one(params["sap-xep"]);
  const gia = one(params.gia);
  return {
    q: one(params.q).slice(0, 100),
    tuoi: list(params.tuoi, AGE_GROUPS.map((item) => item.code)),
    gioi: list(params.gioi, ["be-gai", "be-trai"]),
    dip: list(params.dip, OCCASIONS.map((item) => item.code)),
    size: list(params.size),
    mau: list(params.mau),
    chatLieu: list(params["chat-lieu"], MATERIALS.map((item) => item.code)),
    gia: PRICE_RANGES.some((item) => item.code === gia) ? gia : null,
    khuyenMai: one(params["khuyen-mai"]) === "1",
    sapXep: SORTS.some((item) => item.code === sapXep) ? sapXep : "noi-bat",
    trang: Math.min(500, Math.max(1, Number(one(params.trang)) || 1)),
  };
}

/** Đếm số điều kiện đang bật (không tính từ khoá, sắp xếp, trang) */
export function activeFilterCount(filters: CatalogFilters): number {
  return (
    filters.tuoi.length +
    filters.gioi.length +
    filters.dip.length +
    filters.size.length +
    filters.mau.length +
    filters.chatLieu.length +
    (filters.gia ? 1 : 0) +
    (filters.khuyenMai ? 1 : 0)
  );
}

export function toSearchParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  for (const key of Object.keys(PARAM) as FilterKey[]) {
    if (filters[key].length > 0) params.set(PARAM[key], filters[key].join(","));
  }
  if (filters.gia) params.set("gia", filters.gia);
  if (filters.khuyenMai) params.set("khuyen-mai", "1");
  if (filters.sapXep !== "noi-bat") params.set("sap-xep", filters.sapXep);
  if (filters.trang > 1) params.set("trang", String(filters.trang));
  return params;
}

export function catalogHref(basePath: string, filters: CatalogFilters): string {
  const query = toSearchParams(filters).toString();
  return query ? `${basePath}?${query}` : basePath;
}

/** Đường dẫn khi bật/tắt một lựa chọn. Đổi bộ lọc thì quay về trang 1. */
export function toggleHref(
  basePath: string,
  filters: CatalogFilters,
  key: FilterKey,
  value: string,
): string {
  const current = filters[key];
  const next = current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
  return catalogHref(basePath, { ...filters, [key]: next, trang: 1 });
}

export function withHref(
  basePath: string,
  filters: CatalogFilters,
  change: Partial<CatalogFilters>,
): string {
  return catalogHref(basePath, { ...filters, trang: 1, ...change });
}

export function clearHref(basePath: string, filters: CatalogFilters): string {
  return catalogHref(basePath, {
    ...parseCatalogParams({}),
    q: filters.q,
    sapXep: filters.sapXep,
  });
}

// ---------------------------------------------------------------------------
// Hiểu từ khoá tìm kiếm
// ---------------------------------------------------------------------------

/**
 * Tách "váy 2 tuổi" thành từ khoá "vay" + nhóm tuổi 1–3 tuổi.
 *
 * Nếu để nguyên, chữ "2" sẽ khớp với mọi sản phẩm có size 120 hay mã ZK-2...,
 * và "tuoi" khớp với mọi sản phẩm — kết quả vô nghĩa.
 */
export function parseSearchQuery(q: string): { tokens: string[]; ageGroups: string[] } {
  const ageGroups = new Set<string>();
  let rest = boDau(q);

  rest = rest.replace(
    /(\d{1,2})\s*(tuoi|thang|t\b|m\b)/g,
    (_match, so: string, donVi: string) => {
      const n = Number(so);
      const months = donVi === "thang" || donVi === "m" ? n : n * 12;
      const group = AGE_GROUPS.find(
        (item) => months >= item.fromMonths && months < item.toMonths,
      );
      if (group) ageGroups.add(group.code);
      return " ";
    },
  );

  if (/\bso sinh\b/.test(rest)) {
    ageGroups.add("0-6m");
    ageGroups.add("6-12m");
    rest = rest.replace(/\bso sinh\b/g, " ");
  }

  return { tokens: tachTuKhoa(rest), ageGroups: [...ageGroups] };
}

// ---------------------------------------------------------------------------
// Dựng điều kiện truy vấn
// ---------------------------------------------------------------------------

function genderCodes(slugs: string[]): string[] {
  const codes = new Set<string>();
  for (const slug of slugs) {
    const gender = GENDERS.find((item) => item.slug === slug);
    if (gender) codes.add(gender.code);
  }
  // Đồ dùng chung trai gái luôn hợp với cả hai
  if (codes.size > 0) codes.add("UNISEX");
  return [...codes];
}

export function buildCatalogWhere(
  filters: CatalogFilters,
  base: Prisma.ProductWhereInput = {},
): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [base, { status: "ACTIVE" }];

  if (filters.q) {
    const { tokens, ageGroups } = parseSearchQuery(filters.q);
    for (const token of tokens) and.push({ searchText: { contains: searchTokenPattern(token) } });
    if (ageGroups.length > 0) and.push({ ageGroups: { hasSome: ageGroups } });
  }

  if (filters.tuoi.length > 0) and.push({ ageGroups: { hasSome: filters.tuoi } });
  if (filters.gioi.length > 0) {
    and.push({
      gender: { in: genderCodes(filters.gioi) as Prisma.EnumGenderFilter["in"] },
    });
  }
  if (filters.dip.length > 0) and.push({ occasions: { hasSome: filters.dip } });

  // Size và màu phải cùng nằm trên MỘT biến thể còn hàng: lọc "size 100, màu
  // hồng" không được ra mẫu chỉ còn size 100 màu xanh.
  if (filters.size.length > 0 || filters.mau.length > 0) {
    and.push({
      variants: {
        some: {
          stock: { gt: 0 },
          ...(filters.size.length > 0 ? { size: { in: filters.size } } : {}),
          ...(filters.mau.length > 0 ? { color: { in: filters.mau } } : {}),
        },
      },
    });
  }

  if (filters.chatLieu.length > 0) {
    const keywords = MATERIALS.filter((item) =>
      filters.chatLieu.includes(item.code),
    ).flatMap((item) => item.keywords);
    and.push({
      OR: keywords.map((keyword) => ({
        material: { contains: keyword, mode: "insensitive" as const },
      })),
    });
  }

  const range = PRICE_RANGES.find((item) => item.code === filters.gia);
  if (range) {
    // Lọc theo giá khách thật sự trả: có giá khuyến mãi thì theo giá đó
    const bound = { gte: range.min, ...(range.max ? { lt: range.max } : {}) };
    and.push({
      OR: [
        { salePrice: null, price: bound },
        { salePrice: bound },
      ],
    });
  }

  if (filters.khuyenMai) and.push({ salePrice: { not: null } });

  return { AND: and };
}

export function buildCatalogOrderBy(
  sapXep: string,
): Prisma.ProductOrderByWithRelationInput[] {
  switch (sapXep) {
    case "moi-nhat":
      return [{ createdAt: "desc" }];
    case "ban-chay":
      return [{ soldCount: "desc" }, { createdAt: "desc" }];
    case "gia-tang":
      return [{ price: "asc" }];
    case "gia-giam":
      return [{ price: "desc" }];
    default:
      // "Nổi bật": hàng nổi bật trước, rồi bán chạy
      return [{ isFeatured: "desc" }, { soldCount: "desc" }, { createdAt: "desc" }];
  }
}

// ---------------------------------------------------------------------------
// Đếm số sản phẩm cho từng lựa chọn
// ---------------------------------------------------------------------------

export type FacetRow = {
  gender: string;
  ageGroups: string[];
  occasions: string[];
  material: string | null;
  variants: { size: string; color: string }[];
};

export type Facets = {
  tuoi: Map<string, number>;
  gioi: Map<string, number>;
  dip: Map<string, number>;
  size: Map<string, number>;
  mau: Map<string, number>;
  chatLieu: Map<string, number>;
  /** Size theo thứ tự chuẩn, màu theo độ phổ biến */
  sizeOrder: string[];
  colorOrder: string[];
};

function bump(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

/**
 * Đếm trên toàn bộ phạm vi đang xem (danh mục hoặc từ khoá), chưa áp bộ lọc,
 * để lựa chọn nào cũng thấy được số lượng và không biến mất khi đã chọn.
 */
export function countFacets(rows: FacetRow[]): Facets {
  const facets: Facets = {
    tuoi: new Map(),
    gioi: new Map(),
    dip: new Map(),
    size: new Map(),
    mau: new Map(),
    chatLieu: new Map(),
    sizeOrder: [],
    colorOrder: [],
  };

  for (const row of rows) {
    row.ageGroups.forEach((code) => bump(facets.tuoi, code));
    row.occasions.forEach((code) => bump(facets.dip, code));
    if (row.gender === "BE_GAI" || row.gender === "UNISEX") bump(facets.gioi, "be-gai");
    if (row.gender === "BE_TRAI" || row.gender === "UNISEX") bump(facets.gioi, "be-trai");

    new Set(row.variants.map((item) => item.size)).forEach((size) =>
      bump(facets.size, size),
    );
    new Set(row.variants.map((item) => item.color).filter(Boolean)).forEach(
      (color) => bump(facets.mau, color),
    );

    const material = row.material?.toLowerCase() ?? "";
    for (const item of MATERIALS) {
      if (item.keywords.some((keyword) => material.includes(keyword))) {
        bump(facets.chatLieu, item.code);
      }
    }
  }

  facets.sizeOrder = sortSizes([...facets.size.keys()]);
  facets.colorOrder = [...facets.mau.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 16)
    .map(([color]) => color);

  return facets;
}

export const FACET_SELECT = {
  gender: true,
  ageGroups: true,
  occasions: true,
  material: true,
  variants: {
    where: { stock: { gt: 0 } },
    select: { size: true, color: true },
  },
} satisfies Prisma.ProductSelect;
