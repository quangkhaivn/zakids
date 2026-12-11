import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absoluteUrl, catalogLandingPaths, siteUrl } from "@/lib/seo";

/**
 * /sitemap.xml — danh sách trang để Google, Cốc Cốc, Bing đọc và lập chỉ mục.
 *
 * Dựng lại mỗi lần được gọi để sản phẩm, bài viết mới có mặt ngay, và để lệnh
 * build không cần kết nối database. Vài trăm dòng nên truy vấn rất nhẹ.
 *
 * Không đưa vào: giỏ hàng, thanh toán, tài khoản, quản trị, tìm kiếm, tra cứu
 * đơn, đổi size — những trang này không có giá trị trên kết quả tìm kiếm
 * (xem thêm app/robots.ts).
 */
export const dynamic = "force-dynamic";

type Entry = MetadataRoute.Sitemap[number];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();

  const fixed: Entry[] = [
    { url: base, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/danh-muc`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/goi-y-size`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/hoi-dap`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/goc-cua-me`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/lien-he`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const landings: Entry[] = catalogLandingPaths().map((path) => ({
    url: `${base}${path}`,
    changeFrequency: "daily",
    priority: path === "/san-pham" ? 0.9 : 0.8,
  }));

  try {
    const [categories, products, posts] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
        orderBy: { position: "asc" },
      }),
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        select: { slug: true, updatedAt: true, images: true },
        orderBy: { updatedAt: "desc" },
        take: 45_000, // một file sitemap tối đa 50.000 đường dẫn
      }),
      prisma.post.findMany({
        where: { isPublished: true },
        select: { slug: true, type: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    return [
      ...fixed,
      ...landings,
      ...categories.map<Entry>((category) => ({
        url: `${base}/danh-muc/${category.slug}`,
        lastModified: category.updatedAt,
        changeFrequency: "daily",
        priority: 0.8,
      })),
      ...products.map<Entry>((product) => ({
        url: `${base}/san-pham/${product.slug}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
        // Sitemap ảnh giúp sản phẩm hiện trong Google Hình ảnh
        images: product.images.slice(0, 5).map(absoluteUrl),
      })),
      ...posts.map<Entry>((post) => ({
        url: `${base}/${post.type === "TRANG" ? "trang" : "goc-cua-me"}/${post.slug}`,
        lastModified: post.updatedAt,
        changeFrequency: post.type === "TRANG" ? "yearly" : "monthly",
        priority: post.type === "TRANG" ? 0.3 : 0.6,
      })),
    ];
  } catch (error) {
    // Database trục trặc: vẫn trả các trang cố định thay vì lỗi 500, để bot
    // không ghi nhận sitemap hỏng
    console.error("Không dựng được sitemap đầy đủ:", error);
    return [...fixed, ...landings];
  }
}
