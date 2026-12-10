import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Ruler,
  ShieldCheck,
  RefreshCw,
  Truck,
  MessageCircle,
  BadgeCheck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import BannerSlider from "@/components/home/BannerSlider";
import ProductCard from "@/components/product/ProductCard";
import FlashSaleSection from "@/components/product/FlashSaleSection";
import Stars from "@/components/product/Stars";
import { dotDangChay } from "@/lib/flash-sale";
import { PRODUCT_CARD_SELECT } from "@/lib/product-card";
import { AGE_GROUPS, OCCASIONS } from "@/lib/kids";
import { getSettings, zaloHref, BRAND } from "@/lib/settings";
import { formatPrice, formatDate } from "@/lib/format";

const AGE_STYLE: Record<string, { emoji: string; bg: string }> = {
  "0-6m": { emoji: "👶", bg: "bg-pink-soft" },
  "6-12m": { emoji: "🍼", bg: "bg-cream-100" },
  "1-3y": { emoji: "🧸", bg: "bg-mint-100" },
  "4-6y": { emoji: "🎨", bg: "bg-sky-soft" },
  "7-12y": { emoji: "🎒", bg: "bg-cream-200" },
};

function SectionTitle({
  title,
  subtitle,
  href,
  linkText = "Xem tất cả",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkText?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-extrabold sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="flex shrink-0 items-center gap-1 text-sm font-bold text-brand-600 hover:underline"
        >
          {linkText}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [banners, newArrivals, bestSellers, reviews, posts, settings, gioVang] =
    await Promise.all([
      prisma.banner.findMany({
        where: { isActive: true, position: "HERO" },
        orderBy: { order: "asc" },
        select: { id: true, title: true, image: true, link: true },
      }),
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: PRODUCT_CARD_SELECT,
      }),
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        orderBy: [{ soldCount: "desc" }, { createdAt: "desc" }],
        take: 8,
        select: PRODUCT_CARD_SELECT,
      }),
      prisma.review.findMany({
        where: { isApproved: true, rating: { gte: 4 } },
        orderBy: [{ createdAt: "desc" }],
        take: 6,
        select: {
          id: true,
          authorName: true,
          rating: true,
          comment: true,
          images: true,
          sizeBought: true,
          isVerifiedPurchase: true,
          createdAt: true,
          product: { select: { name: true, slug: true, images: true } },
        },
      }),
      prisma.post.findMany({
        where: { isPublished: true, type: "BAI_VIET" },
        orderBy: { publishedAt: "desc" },
        take: 3,
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          coverImage: true,
          publishedAt: true,
        },
      }),
      getSettings(),
      dotDangChay().catch(() => null),
    ]);

  const commitments = [
    {
      icon: ShieldCheck,
      title: "Vải an toàn cho da bé",
      text: "Ghi rõ thành phần, không chất tẩy huỳnh quang",
      bg: "bg-mint-50",
    },
    {
      icon: Ruler,
      title: "Chọn đúng size",
      text: "Bảng size đo thật, gợi ý theo chiều cao cân nặng",
      bg: "bg-pink-soft",
    },
    {
      icon: RefreshCw,
      title: `Đổi size ${settings.thoiGianDoiTra} ngày`,
      text: "Miễn phí, shop qua tận nhà lấy hàng",
      bg: "bg-cream-100",
    },
    {
      icon: Truck,
      title: "Giao nhanh 1–3 ngày",
      text: `Freeship đơn từ ${formatPrice(settings.nguongMienPhiGiaoHang)}`,
      bg: "bg-sky-soft",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      {/* Banner + hai lối tắt quan trọng nhất: gợi ý size và nhắn Zalo */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {banners.length > 0 ? (
            <BannerSlider banners={banners} />
          ) : (
            <div className="flex aspect-[1200/520] flex-col justify-center rounded-3xl bg-gradient-to-br from-mint-100 via-cream-50 to-pink-soft p-8">
              <p className="text-sm font-bold text-accent-600">{BRAND.name}</p>
              <p className="mt-1 text-3xl font-extrabold sm:text-4xl">
                {BRAND.tagline}
              </p>
              <Link
                href="/san-pham"
                className="mt-5 w-fit rounded-full bg-brand-500 px-6 py-3 font-bold text-white"
              >
                Mua sắm ngay
              </Link>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Link
            href="/goi-y-size"
            className="group flex flex-col rounded-3xl bg-mint-100 p-5 transition hover:-translate-y-0.5"
          >
            <span className="text-3xl" aria-hidden>
              📏
            </span>
            <p className="mt-2 text-lg font-extrabold">
              Bé cao bao nhiêu, mặc size gì?
            </p>
            <p className="mt-1 text-sm text-muted">
              Nhập chiều cao và cân nặng — shop gợi ý size vừa vặn ngay, kèm
              size rộng hơn nếu muốn mặc lâu.
            </p>
            <span className="mt-auto flex items-center gap-1 pt-3 text-sm font-bold text-brand-700">
              Gợi ý size cho bé
              <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
            </span>
          </Link>

          <a
            href={zaloHref(settings.zalo)}
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col rounded-3xl bg-pink-soft p-5 transition hover:-translate-y-0.5"
          >
            <span className="text-3xl" aria-hidden>
              💬
            </span>
            <p className="mt-2 text-lg font-extrabold">Cần tư vấn nhanh?</p>
            <p className="mt-1 text-sm text-muted">
              Nhắn Zalo cho shop, gửi ảnh mẫu là có người trả lời trong vài
              phút ({settings.gioMoCua}).
            </p>
            <span className="mt-auto flex items-center gap-1 pt-3 text-sm font-bold text-accent-600">
              <MessageCircle className="size-4" aria-hidden />
              Chat Zalo với shop
            </span>
          </a>
        </div>
      </section>

      {/* Lọc nhanh theo tuổi — thao tác đầu tiên của hầu hết bố mẹ */}
      <section className="mt-8" aria-labelledby="theo-tuoi">
        <h2 id="theo-tuoi" className="text-xl font-extrabold sm:text-2xl">
          Bé nhà mình bao nhiêu tuổi?
        </h2>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0">
          {AGE_GROUPS.map((group) => {
            const style = AGE_STYLE[group.code];
            return (
              <Link
                key={group.code}
                href={`/san-pham?tuoi=${group.code}`}
                className={`flex w-32 shrink-0 flex-col items-center rounded-3xl ${style?.bg ?? "bg-cream-100"} px-3 py-5 text-center transition hover:-translate-y-1 sm:w-auto`}
              >
                <span className="text-4xl" aria-hidden>
                  {style?.emoji}
                </span>
                <span className="mt-2 font-extrabold">{group.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bốn cam kết */}
      <section className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Cam kết của shop">
        {commitments.map((item) => (
          <div key={item.title} className={`flex items-start gap-3 rounded-2xl ${item.bg} p-4`}>
            <item.icon className="mt-0.5 size-6 shrink-0 text-brand-700" aria-hidden />
            <div>
              <p className="text-sm font-extrabold">{item.title}</p>
              <p className="mt-0.5 text-xs text-muted">{item.text}</p>
            </div>
          </div>
        ))}
      </section>

      {gioVang && gioVang.items.length > 0 && (
        <FlashSaleSection
          tenDot={gioVang.name}
          ketThucISO={gioVang.endsAt.toISOString()}
          deals={gioVang.items.map((item) => ({
            id: item.id,
            productId: item.product.id,
            name: item.product.name,
            slug: item.product.slug,
            image: item.product.images[0] ?? null,
            giaGoc: item.product.salePrice ?? item.product.price,
            dealPrice: item.dealPrice,
            soLuong: item.soLuong,
            daBan: item.daBan,
            stock: item.product.stock,
          }))}
        />
      )}

      {newArrivals.length > 0 && (
        <section className="mt-10">
          <SectionTitle
            title="Hàng mới về"
            subtitle="Mẫu mới cập nhật mỗi tuần"
            href="/san-pham?sap-xep=moi-nhat"
          />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {newArrivals.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        </section>
      )}

      {/* Bé gái / bé trai */}
      <section className="mt-10 grid gap-4 sm:grid-cols-2">
        <Link
          href="/san-pham?gioi=be-gai"
          className="group relative overflow-hidden rounded-3xl bg-pink-soft p-6 sm:p-8"
        >
          <p className="text-sm font-bold text-accent-600">Váy xinh · Đồ bộ · Áo len</p>
          <p className="mt-1 text-3xl font-extrabold">Cho bé gái</p>
          <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-accent-600">
            Xem ngay
            <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
          </span>
          <span className="absolute -bottom-4 -right-2 text-8xl opacity-90 sm:text-9xl" aria-hidden>
            👗
          </span>
        </Link>
        <Link
          href="/san-pham?gioi=be-trai"
          className="group relative overflow-hidden rounded-3xl bg-sky-soft p-6 sm:p-8"
        >
          <p className="text-sm font-bold text-brand-700">Áo thun · Quần short · Đồ bộ</p>
          <p className="mt-1 text-3xl font-extrabold">Cho bé trai</p>
          <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand-700">
            Xem ngay
            <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
          </span>
          <span className="absolute -bottom-4 -right-2 text-8xl opacity-90 sm:text-9xl" aria-hidden>
            👕
          </span>
        </Link>
      </section>

      {bestSellers.length > 0 && (
        <section className="mt-10">
          <SectionTitle
            title="Mẹ mua nhiều nhất"
            subtitle="Những mẫu được đặt lại nhiều lần"
            href="/san-pham?sap-xep=ban-chay"
          />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Theo dịp */}
      <section className="mt-10" aria-labelledby="theo-dip">
        <SectionTitle title="Mặc gì cho dịp nào" href="/danh-muc#theo-dip" linkText="Tất cả dịp" />
        <div className="no-scrollbar -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
          {OCCASIONS.map((item, index) => (
            <Link
              key={item.code}
              href={`/san-pham?dip=${item.code}`}
              className={`flex w-36 shrink-0 items-center gap-2 rounded-2xl px-4 py-4 font-bold transition hover:-translate-y-0.5 sm:w-auto ${
                ["bg-cream-100", "bg-mint-50", "bg-pink-soft", "bg-sky-soft"][index % 4]
              }`}
            >
              <span className="text-2xl" aria-hidden>
                {item.emoji}
              </span>
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Mẹ nói gì */}
      {reviews.length > 0 && (
        <section className="mt-10">
          <SectionTitle title="Các mẹ nói gì về Zakids" subtitle="Đánh giá thật từ khách đã mua" />
          <div className="no-scrollbar -mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-3">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="flex w-72 shrink-0 snap-start flex-col rounded-2xl border border-line bg-white p-4 sm:w-auto"
              >
                <div className="flex items-center justify-between gap-2">
                  <Stars value={review.rating} />
                  <span className="text-xs text-muted">{formatDate(review.createdAt)}</span>
                </div>
                <p className="mt-2 line-clamp-4 text-sm">“{review.comment}”</p>
                {review.images.length > 0 && (
                  <div className="mt-2 flex gap-1.5">
                    {review.images.slice(0, 3).map((src) => (
                      // eslint-disable-next-line @next/next/no-img-element -- ảnh khách gửi, phục vụ qua route riêng
                      <img
                        key={src}
                        src={src}
                        alt={`Ảnh bé mặc của ${review.authorName}`}
                        loading="lazy"
                        className="size-16 rounded-lg object-cover"
                      />
                    ))}
                  </div>
                )}
                <div className="mt-auto flex items-center gap-2 pt-3">
                  <span className="text-sm font-bold">{review.authorName}</span>
                  {review.isVerifiedPurchase && (
                    <BadgeCheck className="size-4 text-green-600" aria-label="Đã mua hàng" />
                  )}
                  {review.sizeBought && (
                    <span className="text-xs text-muted">· size {review.sizeBought}</span>
                  )}
                </div>
                <Link
                  href={`/san-pham/${review.product.slug}`}
                  className="mt-2 flex items-center gap-2 rounded-xl bg-surface p-2 text-xs font-semibold hover:bg-cream-100"
                >
                  {review.product.images[0] && (
                    <Image
                      src={review.product.images[0]}
                      alt=""
                      width={32}
                      height={32}
                      className="size-8 rounded-lg object-cover"
                    />
                  )}
                  <span className="line-clamp-1">{review.product.name}</span>
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Lời kêu gọi gợi ý size */}
      <section className="mt-10 flex flex-col items-start gap-4 rounded-3xl bg-gradient-to-r from-brand-500 to-brand-700 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="text-2xl font-extrabold">Không còn đoán size nữa</p>
          <p className="mt-1 text-sm text-brand-100">
            Mỗi mẫu có bảng size đo thật. Mặc không vừa? Đổi miễn phí trong{" "}
            {settings.thoiGianDoiTra} ngày, shop qua tận nhà lấy.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/goi-y-size"
            className="rounded-full bg-white px-5 py-3 text-sm font-bold text-brand-700 hover:bg-cream-50"
          >
            Gợi ý size cho bé
          </Link>
          <Link
            href="/doi-size"
            className="rounded-full border border-white/60 px-5 py-3 text-sm font-bold text-white hover:bg-white/10"
          >
            Đổi size online
          </Link>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="mt-10">
          <SectionTitle
            title="Góc của mẹ"
            subtitle="Mẹo chọn đồ, chăm bé, giặt giũ"
            href="/goc-cua-me"
            linkText="Đọc thêm"
          />
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/goc-cua-me/${post.slug}`}
                className="group overflow-hidden rounded-2xl border border-line bg-white"
              >
                <div className="relative aspect-[16/9] bg-cream-100">
                  {post.coverImage && (
                    <Image
                      src={post.coverImage}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="p-4">
                  <p className="line-clamp-2 font-bold group-hover:text-brand-600">
                    {post.title}
                  </p>
                  {post.excerpt && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{post.excerpt}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
