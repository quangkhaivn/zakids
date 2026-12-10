import Link from "next/link";
import { Check } from "lucide-react";
import {
  MATERIALS,
  PRICE_RANGES,
  toggleHref,
  withHref,
  type CatalogFilters,
  type Facets,
  type FilterKey,
} from "@/lib/catalog";
import { AGE_GROUPS, GENDERS, OCCASIONS, colorSwatch } from "@/lib/kids";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-line py-4 first:pt-0 last:border-0">
      <legend className="mb-2 text-sm font-extrabold">{title}</legend>
      {children}
    </fieldset>
  );
}

/**
 * Các nhóm lọc. Mỗi lựa chọn là một đường dẫn thật — không cần JavaScript,
 * mở tab mới được, chia sẻ được.
 */
export default function FilterPanel({
  basePath,
  filters,
  facets,
  lockGender = false,
}: {
  basePath: string;
  filters: CatalogFilters;
  facets: Facets;
  /** Trang đã cố định giới tính (vd. danh mục "Bé gái") thì ẩn nhóm này */
  lockGender?: boolean;
}) {
  const chip = (active: boolean) =>
    `inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition ${
      active
        ? "border-brand-500 bg-mint-50 font-semibold text-brand-700"
        : "border-line bg-white hover:border-brand-300"
    }`;

  const link = (key: FilterKey, value: string) => ({
    href: toggleHref(basePath, filters, key, value),
    scroll: false,
    "aria-current": filters[key].includes(value) ? ("true" as const) : undefined,
  });

  const count = (map: Map<string, number>, key: string) => {
    const so = map.get(key) ?? 0;
    return <span className="text-xs text-muted">({so})</span>;
  };

  return (
    <div>
      <Group title="Độ tuổi">
        <div className="flex flex-wrap gap-1.5">
          {AGE_GROUPS.filter(
            (item) => facets.tuoi.has(item.code) || filters.tuoi.includes(item.code),
          ).map((item) => (
            <Link key={item.code} {...link("tuoi", item.code)} className={chip(filters.tuoi.includes(item.code))}>
              {item.label} {count(facets.tuoi, item.code)}
            </Link>
          ))}
        </div>
      </Group>

      {!lockGender && (
        <Group title="Dành cho">
          <div className="flex flex-wrap gap-1.5">
            {GENDERS.filter((item) => item.code !== "UNISEX").map((item) => (
              <Link key={item.slug} {...link("gioi", item.slug)} className={chip(filters.gioi.includes(item.slug))}>
                {item.label} {count(facets.gioi, item.slug)}
              </Link>
            ))}
          </div>
        </Group>
      )}

      {facets.sizeOrder.length > 0 && (
        <Group title="Size còn hàng">
          <div className="grid grid-cols-4 gap-1.5">
            {facets.sizeOrder.map((size) => {
              const active = filters.size.includes(size);
              return (
                <Link
                  key={size}
                  {...link("size", size)}
                  className={`rounded-xl border py-1.5 text-center text-sm transition ${
                    active
                      ? "border-brand-500 bg-brand-500 font-bold text-white"
                      : "border-line bg-white hover:border-brand-300"
                  }`}
                >
                  {size}
                </Link>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-muted">Size theo chiều cao của bé (cm)</p>
        </Group>
      )}

      {facets.colorOrder.length > 0 && (
        <Group title="Màu sắc">
          <div className="flex flex-wrap gap-1.5">
            {facets.colorOrder.map((color) => {
              const swatch = colorSwatch(color);
              return (
                <Link key={color} {...link("mau", color)} className={chip(filters.mau.includes(color))}>
                  <span
                    className="size-3.5 rounded-full border border-line"
                    style={{ background: swatch ?? "conic-gradient(#f7b3c6,#a8d1f0,#f9d96b,#bfe8d6,#f7b3c6)" }}
                    aria-hidden
                  />
                  {color}
                </Link>
              );
            })}
          </div>
        </Group>
      )}

      {facets.chatLieu.size > 0 && (
        <Group title="Chất liệu">
          <ul className="space-y-1">
            {MATERIALS.filter(
              (item) => facets.chatLieu.has(item.code) || filters.chatLieu.includes(item.code),
            ).map((item) => {
              const active = filters.chatLieu.includes(item.code);
              return (
                <li key={item.code}>
                  <Link {...link("chatLieu", item.code)} className="flex items-center gap-2 py-1 text-sm hover:text-brand-600">
                    <span
                      className={`grid size-4 place-items-center rounded border ${
                        active ? "border-brand-500 bg-brand-500 text-white" : "border-line bg-white"
                      }`}
                      aria-hidden
                    >
                      {active && <Check className="size-3" />}
                    </span>
                    {item.label} {count(facets.chatLieu, item.code)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Group>
      )}

      <Group title="Khoảng giá">
        <ul className="space-y-1">
          {PRICE_RANGES.map((item) => {
            const active = filters.gia === item.code;
            return (
              <li key={item.code}>
                <Link
                  href={withHref(basePath, filters, { gia: active ? null : item.code })}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className="flex items-center gap-2 py-1 text-sm hover:text-brand-600"
                >
                  <span
                    className={`size-4 rounded-full border ${
                      active ? "border-[5px] border-brand-500" : "border-line bg-white"
                    }`}
                    aria-hidden
                  />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </Group>

      {facets.dip.size > 0 && (
        <Group title="Theo dịp">
          <div className="flex flex-wrap gap-1.5">
            {OCCASIONS.filter(
              (item) => facets.dip.has(item.code) || filters.dip.includes(item.code),
            ).map((item) => (
              <Link key={item.code} {...link("dip", item.code)} className={chip(filters.dip.includes(item.code))}>
                <span aria-hidden>{item.emoji}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </Group>
      )}

      <Group title="Ưu đãi">
        <Link
          href={withHref(basePath, filters, { khuyenMai: !filters.khuyenMai })}
          scroll={false}
          aria-current={filters.khuyenMai ? "true" : undefined}
          className={chip(filters.khuyenMai)}
        >
          🏷️ Đang giảm giá
        </Link>
      </Group>
    </div>
  );
}
