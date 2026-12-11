import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

/**
 * /robots.txt — chỉ cho bot tìm kiếm chỗ nên và không nên đọc.
 *
 * Chặn:
 * - Trang riêng tư hoặc theo từng khách: quản trị, tài khoản, giỏ hàng, thanh
 *   toán, xác nhận đơn, tra cứu đơn, đổi size.
 * - Ảnh khách gửi kèm đánh giá (/anh-khach/): thường có mặt bé, không để lọt
 *   lên Google Hình ảnh.
 * - Trang kết quả tìm kiếm và các tổ hợp lọc/sắp xếp: hàng nghìn biến thể gần
 *   trùng nhau làm bot tốn công mà không thêm gì. Các trang lọc chính (bé gái,
 *   sơ sinh, theo dịp...) vẫn được đọc — xem CATALOG_LANDINGS trong lib/seo.ts.
 *
 * robots.txt chỉ là lời đề nghị với bot ngay thẳng, không phải lớp bảo mật:
 * các trang riêng tư vẫn tự kiểm tra đăng nhập như thường.
 */
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();

  // Bản chạy thử (chưa đặt tên miền thật) thì chặn hết, tránh Google lập chỉ
  // mục nhầm địa chỉ IP hay tên miền tạm
  if (!/^https:\/\//.test(base)) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/tai-khoan",
        "/gio-hang",
        "/thanh-toan",
        "/dat-hang-thanh-cong",
        "/tra-cuu-don",
        "/doi-size",
        "/tim-kiem",
        "/anh-khach/",
        "/*?*sap-xep=",
        "/*?*size=",
        "/*?*mau=",
        "/*?*chat-lieu=",
        "/*?*gia=",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
