import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Thư mục cha còn một dự án Next.js khác: chỉ rõ gốc dự án là thư mục này
  turbopack: { root: path.join(__dirname) },
  experimental: {
    serverActions: {
      // Đánh giá cho phép gửi kèm tối đa 3 ảnh; trình duyệt đã thu nhỏ ảnh
      // trước khi gửi (xem ReviewForm) nên 10MB là dư dả.
      bodySizeLimit: "10mb",
    },
  },
  images: {
    // Ảnh sản phẩm mẫu đang là SVG nằm trong public/. Bật SVG kèm CSP sandbox
    // theo khuyến nghị của Next.js để vô hiệu hoá script bên trong file ảnh.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      // Cho phép dán link ảnh https từ trang quản trị (ảnh hãng, ảnh CDN...)
      { protocol: "https", hostname: "**" },
    ],
  },
};

export default nextConfig;
