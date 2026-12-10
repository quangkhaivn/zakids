import Image from "next/image";
import Link from "next/link";
import { formatPrice, discountPercent, effectivePrice } from "@/lib/format";
import { sortSizes } from "@/lib/kids";
import type { ProductCardData } from "@/lib/product-card";

export type { ProductCardData };

const NGAY_HANG_MOI = 21;

/** "80 · 90 · 100" khi ít size, "80 → 130" khi nhiều size. */
function moTaSize(sizes: string[]): string | null {
  if (sizes.length === 0) return null;
  if (sizes.length <= 4) return sizes.join(" · ");
  return `${sizes[0]} → ${sizes[sizes.length - 1]}`;
}

export default function ProductCard({
  product,
  priority = false,
}: {
  product: ProductCardData;
  priority?: boolean;
}) {
  const discount = discountPercent(product);
  const price = effectivePrice(product);
  const sizes = sortSizes(product.variants.map((item) => item.size));
  const soMau = new Set(
    product.variants.map((item) => item.color).filter(Boolean),
  ).size;
  const hetHang = sizes.length === 0;
  // Server component nên tính theo thời điểm dựng trang là đủ
  // eslint-disable-next-line react-hooks/purity -- chạy trên máy chủ, không render lại phía trình duyệt
  const tuoiNgay = (Date.now() - new Date(product.createdAt).getTime()) / 86_400_000;
  const hangMoi = tuoiNgay < NGAY_HANG_MOI;
  const href = `/san-pham/${product.slug}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgba(46,42,51,0.25)]">
      <Link
        href={href}
        className="relative block aspect-[4/5] overflow-hidden bg-cream-50"
      >
        <Image
          src={product.images[0] ?? "/products/placeholder.svg"}
          alt={product.name}
          fill
          priority={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className={`object-cover transition duration-500 group-hover:scale-105 ${hetHang ? "opacity-60" : ""}`}
        />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {discount > 0 && (
            <span className="rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-white">
              -{discount}%
            </span>
          )}
          {hangMoi && (
            <span className="rounded-full bg-mint-100 px-2 py-0.5 text-xs font-bold text-brand-700">
              Mới về
            </span>
          )}
        </div>
        {hetHang && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/70 py-1 text-center text-xs font-semibold text-white">
            Tạm hết hàng
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug">
          <Link href={href} className="transition hover:text-brand-600">
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto">
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-base font-extrabold text-accent-600">
              {formatPrice(price)}
            </span>
            {discount > 0 && (
              <span className="text-xs text-muted line-through">
                {formatPrice(product.price)}
              </span>
            )}
          </p>

          {sizes.length > 0 && (
            <p className="mt-1 truncate text-[11px] text-muted">
              <span className="font-semibold text-ink">Size</span>{" "}
              {moTaSize(sizes)}
              {soMau > 1 && ` · ${soMau} màu`}
            </p>
          )}

          {product.soldCount > 0 && (
            <p className="mt-0.5 text-[11px] text-muted">
              Đã bán {product.soldCount}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
