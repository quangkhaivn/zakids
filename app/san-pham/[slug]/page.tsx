import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ChevronRight,
  ShieldCheck,
  Truck,
  RefreshCw,
  Ruler,
  BadgeCheck,
  Sparkles,
  Shirt,
  Droplets,
  MessageCircle,
  Zap,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getSettings, zaloHref, BRAND } from "@/lib/settings";
import {
  formatPrice,
  formatDate,
  discountPercent,
  effectivePrice,
} from "@/lib/format";
import {
  asSizeChart,
  sortSizes,
  ageGroupLabel,
  genderLabel,
  occasionLabel,
  fitLabel,
  FIT_OPTIONS,
} from "@/lib/kids";
import { layMuaKem } from "@/lib/bought-together";
import { layDealTheoSanPham } from "@/lib/flash-sale";
import { PRODUCT_CARD_SELECT } from "@/lib/product-card";
import ProductGallery from "@/components/product/ProductGallery";
import ProductPurchase from "@/components/product/ProductPurchase";
import ProductCard from "@/components/product/ProductCard";
import ReviewForm from "@/components/product/ReviewForm";
import SizeChartTable from "@/components/product/SizeChartTable";
import Stars from "@/components/product/Stars";
import WishlistButton from "@/components/product/WishlistButton";

export async function generateMetadata(
  props: PageProps<"/san-pham/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  // generateMetadata không được ném lỗi, nếu không khách nhận trang trắng
  // thay vì trang báo lỗi.
  const product = await prisma.product
    .findUnique({
      where: { slug },
      select: { name: true, shortDescription: true, images: true },
    })
    .catch(() => null);

  if (!product) return { title: "Không tìm thấy sản phẩm" };

  return {
    title: product.name,
    description: product.shortDescription ?? undefined,
    alternates: { canonical: `/san-pham/${slug}` },
    openGraph: { images: product.images.slice(0, 1) },
  };
}

/** Chuỗi JSON an toàn để nhúng trong thẻ <script>. */
function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default async function ProductDetailPage(
  props: PageProps<"/san-pham/[slug]">,
) {
  const { slug } = await props.params;

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: { select: { name: true, slug: true } },
      brand: { select: { name: true } },
      variants: {
        orderBy: [{ position: "asc" }],
        select: { id: true, size: true, color: true, stock: true },
      },
    },
  });

  if (!product || product.status !== "ACTIVE") notFound();

  // Đếm lượt xem; không chặn hiển thị nếu ghi thất bại
  prisma.product
    .update({
      where: { id: product.id },
      data: { viewCount: { increment: 1 } },
    })
    .catch(() => undefined);

  const session = await getSession();
  const reviewWhere = { productId: product.id, isApproved: true };

  const [
    reviews,
    tongDanhGia,
    doVua,
    anhKhach,
    related,
    muaKem,
    deals,
    settings,
    daThich,
  ] = await Promise.all([
    prisma.review.findMany({
      where: reviewWhere,
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.review.aggregate({
      where: reviewWhere,
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.review.groupBy({
      by: ["fit"],
      where: { ...reviewWhere, fit: { not: null } },
      _count: { _all: true },
    }),
    prisma.review.findMany({
      where: { ...reviewWhere, images: { isEmpty: false } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, images: true, authorName: true },
    }),
    prisma.product.findMany({
      where: {
        status: "ACTIVE",
        id: { not: product.id },
        OR: [
          { categoryId: product.categoryId },
          { ageGroups: { hasSome: product.ageGroups } },
        ],
        gender: { in: [product.gender, "UNISEX"] },
      },
      orderBy: { soldCount: "desc" },
      take: 8,
      select: PRODUCT_CARD_SELECT,
    }),
    layMuaKem(product.id),
    layDealTheoSanPham([product.id]),
    getSettings(),
    session
      ? prisma.wishlistItem
          .findUnique({
            where: {
              userId_productId: { userId: session.id, productId: product.id },
            },
            select: { id: true },
          })
          .then(Boolean)
      : Promise.resolve(false),
  ]);

  const deal = deals.get(product.id);
  const basePrice = effectivePrice(product);
  const price = deal ? Math.min(deal.dealPrice, basePrice) : basePrice;
  const discount = deal
    ? Math.floor(((product.price - price) / product.price) * 100)
    : discountPercent(product);

  const sizes = sortSizes(product.variants.map((item) => item.size));
  const chart = asSizeChart(product.sizeChart);
  const specs = Object.entries((product.specs ?? {}) as Record<string, string>);
  const soDanhGia = tongDanhGia._count._all;
  const diemTrungBinh = tongDanhGia._avg.rating ?? 0;
  const tongDoVua = doVua.reduce((sum, item) => sum + item._count._all, 0);
  const totalStock = product.variants.reduce((sum, item) => sum + item.stock, 0);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    image: product.images.map((src) =>
      src.startsWith("http") ? src : `${siteUrl}${src}`,
    ),
    description: product.shortDescription ?? undefined,
    brand: { "@type": "Brand", name: product.brand?.name ?? BRAND.name },
    material: product.material ?? undefined,
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/san-pham/${product.slug}`,
      priceCurrency: "VND",
      price,
      availability:
        totalStock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    ...(soDanhGia > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: diemTrungBinh.toFixed(1),
            reviewCount: soDanhGia,
          },
        }
      : {}),
  };

  const camKet = [
    { icon: ShieldCheck, text: "Vải an toàn, ghi rõ chất liệu" },
    { icon: Ruler, text: "Bảng size đo thực tế" },
    {
      icon: RefreshCw,
      text: `Đổi size ${settings.thoiGianDoiTra} ngày, lấy tận nhà`,
    },
    {
      icon: Truck,
      text: `Freeship từ ${formatPrice(settings.nguongMienPhiGiaoHang)}`,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 pb-28 md:pb-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(schema) }}
      />

      <nav
        aria-label="Đường dẫn"
        className="flex flex-wrap items-center gap-1 text-xs text-muted"
      >
        <Link href="/" className="hover:text-brand-600">
          Trang chủ
        </Link>
        <ChevronRight className="size-3" aria-hidden />
        <Link
          href={`/danh-muc/${product.category.slug}`}
          className="hover:text-brand-600"
        >
          {product.category.name}
        </Link>
        <ChevronRight className="size-3" aria-hidden />
        <span className="line-clamp-1 text-ink">{product.name}</span>
      </nav>

      <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-10">
        <ProductGallery
          images={product.images}
          name={product.name}
          videoUrl={product.videoUrl}
        />

        <div>
          <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
            <span className="rounded-full bg-pink-soft px-2.5 py-1 text-accent-600">
              {genderLabel(product.gender)}
            </span>
            {product.ageGroups.map((code) => (
              <Link
                key={code}
                href={`/san-pham?tuoi=${code}`}
                className="rounded-full bg-mint-50 px-2.5 py-1 text-brand-700 hover:bg-mint-100"
              >
                {ageGroupLabel(code)}
              </Link>
            ))}
          </div>

          <div className="mt-2 flex items-start gap-3">
            <h1 className="flex-1 text-xl font-extrabold leading-snug sm:text-2xl">
              {product.name}
            </h1>
            <WishlistButton
              productId={product.id}
              slug={product.slug}
              initialLiked={daThich}
            />
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {soDanhGia > 0 && (
              <a href="#danh-gia" className="flex items-center gap-1 hover:text-ink">
                <Stars value={diemTrungBinh} />
                <span className="font-semibold text-ink">
                  {diemTrungBinh.toFixed(1)}
                </span>
                ({soDanhGia} đánh giá)
              </a>
            )}
            {product.soldCount > 0 && <span>Đã bán {product.soldCount}</span>}
            <span>Mã: {product.sku}</span>
          </div>

          {deal && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-accent-500 px-3 py-2 text-sm font-bold text-white">
              <Zap className="size-4 fill-white" aria-hidden />
              {deal.tenDot} — còn {deal.conLai} suất giá này
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-1">
            <span className="text-3xl font-extrabold text-accent-600">
              {formatPrice(price)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-base text-muted line-through">
                  {formatPrice(product.price)}
                </span>
                <span className="rounded-full bg-accent-100 px-2 py-0.5 text-xs font-bold text-accent-600">
                  -{discount}%
                </span>
              </>
            )}
          </div>

          {product.shortDescription && (
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {product.shortDescription}
            </p>
          )}

          {(product.material || product.safetyBadges.length > 0) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {product.material && (
                <span className="flex items-center gap-1 rounded-full border border-brand-200 bg-white px-2.5 py-1 text-xs font-semibold text-brand-700">
                  <Shirt className="size-3.5" aria-hidden />
                  {product.material}
                </span>
              )}
              {product.safetyBadges.map((badge) => (
                <span
                  key={badge}
                  className="flex items-center gap-1 rounded-full border border-brand-200 bg-mint-50 px-2.5 py-1 text-xs font-semibold text-brand-700"
                >
                  <BadgeCheck className="size-3.5" aria-hidden />
                  {badge}
                </span>
              ))}
            </div>
          )}

          <div className="mt-4 rounded-2xl border border-line bg-white p-4">
            <ProductPurchase
              product={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                image: product.images[0] ?? null,
                price,
              }}
              variants={product.variants}
            />

            {settings.zalo && (
              <a
                href={zaloHref(settings.zalo)}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"
              >
                <MessageCircle className="size-4" aria-hidden />
                Chưa chắc size? Nhắn Zalo shop tư vấn ngay
              </a>
            )}
          </div>

          <ul className="mt-4 grid grid-cols-2 gap-2">
            {camKet.map((item) => (
              <li
                key={item.text}
                className="flex items-center gap-2 rounded-xl bg-cream-50 p-2.5 text-xs font-medium"
              >
                <item.icon
                  className="size-4 shrink-0 text-brand-600"
                  aria-hidden
                />
                {item.text}
              </li>
            ))}
          </ul>

          {product.occasions.length > 0 && (
            <p className="mt-3 text-xs text-muted">
              Hợp cho:{" "}
              {product.occasions.map((code, index) => (
                <span key={code}>
                  {index > 0 && ", "}
                  <Link
                    href={`/san-pham?dip=${code}`}
                    className="font-semibold text-ink hover:text-brand-600"
                  >
                    {occasionLabel(code)}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section
            id="bang-size"
            className="scroll-mt-28 rounded-2xl border border-line bg-white p-5"
          >
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <Ruler className="size-5 text-brand-600" aria-hidden />
              Bảng size {chart ? "đo thực tế mẫu này" : "tham khảo"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {chart
                ? "Số đo trải phẳng trên áo/quần thật, sai số ±1 cm."
                : "Chọn theo chiều cao của bé là chuẩn nhất; bé mũm mĩm thì lên 1 size."}
            </p>
            <div className="mt-3">
              <SizeChartTable chart={chart} sizes={sizes} />
            </div>
            <Link
              href="/goi-y-size"
              className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline"
            >
              Cách đo chiều cao, cân nặng cho bé →
            </Link>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <Sparkles className="size-5 text-accent-500" aria-hidden />
              Mô tả sản phẩm
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">
              {product.description ?? "Đang cập nhật mô tả chi tiết."}
            </p>

            {specs.length > 0 && (
              <dl className="mt-4 divide-y divide-line rounded-xl border border-line text-sm">
                {specs.map(([key, value]) => (
                  <div key={key} className="grid grid-cols-5 gap-2 px-3 py-2">
                    <dt className="col-span-2 text-muted">{key}</dt>
                    <dd className="col-span-3 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section
            id="danh-gia"
            className="scroll-mt-28 rounded-2xl border border-line bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold">Mẹ nói gì về mẫu này</h2>
              <ReviewForm
                productId={product.id}
                tenNguoiDung={session?.name}
                sizes={sizes}
              />
            </div>

            {soDanhGia > 0 ? (
              <>
                <div className="mt-4 grid gap-4 rounded-xl bg-cream-50 p-4 sm:grid-cols-2">
                  <div className="flex items-center gap-3">
                    <span className="text-4xl font-extrabold">
                      {diemTrungBinh.toFixed(1)}
                    </span>
                    <div>
                      <Stars value={diemTrungBinh} className="size-4" />
                      <p className="mt-0.5 text-xs text-muted">
                        {soDanhGia} đánh giá
                      </p>
                    </div>
                  </div>

                  {tongDoVua > 0 && (
                    <div>
                      <p className="text-xs font-bold">Độ vừa size</p>
                      <ul className="mt-1.5 space-y-1">
                        {FIT_OPTIONS.map((option) => {
                          const so =
                            doVua.find((item) => item.fit === option.code)
                              ?._count._all ?? 0;
                          const phanTram = Math.round((so / tongDoVua) * 100);
                          return (
                            <li
                              key={option.code}
                              className="flex items-center gap-2 text-xs"
                            >
                              <span className="w-24 shrink-0">{option.label}</span>
                              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                                <span
                                  className="block h-full rounded-full bg-brand-500"
                                  style={{ width: `${phanTram}%` }}
                                />
                              </span>
                              <span className="w-9 text-right text-muted">
                                {phanTram}%
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>

                {anhKhach.length > 0 && (
                  <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
                    {anhKhach.flatMap((review) =>
                      review.images.map((src) => (
                        <a
                          key={src}
                          href={src}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh khách gửi, phục vụ qua route riêng */}
                          <img
                            src={src}
                            alt={`Ảnh bé mặc thật của ${review.authorName}`}
                            loading="lazy"
                            className="size-24 rounded-xl object-cover"
                          />
                        </a>
                      )),
                    )}
                  </div>
                )}

                <ul className="mt-4 space-y-4">
                  {reviews.map((review) => (
                    <li
                      key={review.id}
                      className="border-b border-line pb-4 last:border-0 last:pb-0"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Stars value={review.rating} />
                        <span className="text-sm font-semibold">
                          {review.authorName}
                        </span>
                        {review.isVerifiedPurchase && (
                          <span className="flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
                            <BadgeCheck className="size-3.5" aria-hidden />
                            Đã mua hàng
                          </span>
                        )}
                        <span className="text-xs text-muted">
                          {formatDate(review.createdAt)}
                        </span>
                      </div>

                      {(review.sizeBought || review.fit) && (
                        <p className="mt-1 text-xs text-muted">
                          {review.sizeBought && `Mua size ${review.sizeBought}`}
                          {review.sizeBought && review.fit && " · "}
                          {fitLabel(review.fit)}
                        </p>
                      )}

                      <p className="mt-1.5 text-sm">{review.comment}</p>

                      {review.images.length > 0 && (
                        <div className="mt-2 flex gap-2">
                          {review.images.map((src) => (
                            <a
                              key={src}
                              href={src}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh khách gửi, phục vụ qua route riêng */}
                              <img
                                src={src}
                                alt="Ảnh khách gửi"
                                loading="lazy"
                                className="size-20 rounded-xl object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      )}

                      {review.reply && (
                        <div className="mt-2 rounded-xl bg-mint-50 p-3">
                          <p className="text-xs font-bold text-brand-700">
                            {BRAND.name} phản hồi
                          </p>
                          <p className="mt-1 text-sm">{review.reply}</p>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">
                Chưa có đánh giá nào. Mẹ đã mua thì chia sẻ size bé mặc và vài
                tấm ảnh để các mẹ sau chọn dễ hơn nhé.
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Shirt className="size-5 text-brand-600" aria-hidden />
              Chất liệu
            </h2>
            <p className="mt-2 text-sm">
              {product.material ?? "Đang cập nhật thành phần vải."}
            </p>
            {product.safetyBadges.length > 0 && (
              <ul className="mt-2 space-y-1 text-sm">
                {product.safetyBadges.map((badge) => (
                  <li key={badge} className="flex items-center gap-1.5">
                    <BadgeCheck className="size-4 text-brand-600" aria-hidden />
                    {badge}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {product.careGuide && (
            <section className="rounded-2xl border border-line bg-white p-5">
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <Droplets className="size-5 text-sky-600" aria-hidden />
                Giặt và bảo quản
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">
                {product.careGuide}
              </p>
            </section>
          )}

          <section className="rounded-2xl bg-pink-soft p-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <RefreshCw className="size-5 text-accent-600" aria-hidden />
              Mặc không vừa? Đổi liền
            </h2>
            <p className="mt-2 text-sm">
              Đổi size miễn phí trong {settings.thoiGianDoiTra} ngày, shop cho
              người đến lấy hàng tận nhà. Chỉ cần còn tem mác, chưa giặt.
            </p>
            <Link
              href="/doi-size"
              className="mt-2 inline-block text-sm font-semibold text-accent-600 hover:underline"
            >
              Gửi yêu cầu đổi size →
            </Link>
          </section>
        </aside>
      </div>

      {muaKem.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-extrabold">
            Mẹ mua mẫu này thường mua thêm
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {muaKem.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-extrabold">Có thể bé cũng thích</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
