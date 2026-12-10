/**
 * Kiểu dữ liệu, giá trị mặc định và các hàm thuần tuý cho thiết lập website.
 *
 * File này KHÔNG được nhập prisma hay bất cứ thứ gì chỉ chạy được trên máy chủ,
 * vì cả component phía trình duyệt cũng dùng tới. Phần đọc database nằm ở
 * lib/settings.ts.
 */

/** Tên thương hiệu. Đổi ở đây là đổi trên toàn bộ website. */
export const BRAND = {
  name: "Zakids",
  tagline: "Mặc thoải mái – Lớn lên vui tươi",
  /** Câu mô tả dưới 160 ký tự, dùng cho thẻ meta description */
  description:
    "Zakids – Thời trang trẻ em 0–12 tuổi, vải mềm an toàn, chọn đúng size theo cân nặng, đổi size miễn phí 7 ngày, giao nhanh toàn quốc.",
  /** Tiền tố mã đơn hàng: ZK2612104F2A */
  orderPrefix: "ZK",
};

export type SiteSettings = {
  hotlineChinh: string;
  hotlinePhu: string;
  emailKinhDoanh: string;
  /** Số điện thoại Zalo nhận tin nhắn tư vấn */
  zalo: string;
  /** Link trang Messenger, ví dụ https://m.me/zakids */
  messenger: string;
  shopee: string;
  lazada: string;
  diaChi: string;
  gioMoCua: string;
  tenCongTy: string;
  maSoDoanhNghiep: string;
  /** Mã ngân hàng theo VietQR, ví dụ "VCB", "MB", "TCB" — để tạo mã QR chuyển khoản */
  nganHang: string;
  soTaiKhoan: string;
  chuTaiKhoan: string;
  /** Phí giao hàng cho đơn dưới ngưỡng miễn phí (đồng) */
  phiGiaoHang: number;
  /** Đơn từ mức này trở lên được miễn phí giao hàng (đồng) */
  nguongMienPhiGiaoHang: number;
  /** Số ngày được đổi size miễn phí */
  thoiGianDoiTra: number;
  /** Phí gói quà kèm thiệp (đồng) */
  phiGoiQua: number;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  hotlineChinh: "0909 123 456",
  hotlinePhu: "0909 654 321",
  emailKinhDoanh: "cskh@zakids.vn",
  zalo: "0909123456",
  messenger: "",
  shopee: "",
  lazada: "",
  diaChi: "12 Nguyễn Trãi, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh",
  gioMoCua: "8:30 – 21:30 (Thứ 2 – Chủ nhật)",
  tenCongTy: "Công ty TNHH Zakids",
  maSoDoanhNghiep: "",
  nganHang: "",
  soTaiKhoan: "",
  chuTaiKhoan: "",
  phiGiaoHang: 25_000,
  nguongMienPhiGiaoHang: 399_000,
  thoiGianDoiTra: 7,
  phiGoiQua: 15_000,
};

/** Tên khoá trong bảng Setting. */
export const SETTING_KEYS = {
  hotlineChinh: "hotline_chinh",
  hotlinePhu: "hotline_phu",
  emailKinhDoanh: "email_kinh_doanh",
  zalo: "zalo",
  messenger: "messenger",
  shopee: "shopee",
  lazada: "lazada",
  diaChi: "dia_chi",
  gioMoCua: "gio_mo_cua",
  tenCongTy: "ten_cong_ty",
  maSoDoanhNghiep: "ma_so_doanh_nghiep",
  nganHang: "ngan_hang",
  soTaiKhoan: "so_tai_khoan",
  chuTaiKhoan: "chu_tai_khoan",
  phiGiaoHang: "phi_giao_hang",
  nguongMienPhiGiaoHang: "nguong_mien_phi_giao_hang",
  thoiGianDoiTra: "thoi_gian_doi_tra",
  phiGoiQua: "phi_goi_qua",
} as const satisfies Record<keyof SiteSettings, string>;

/** Các thiết lập là số tiền hoặc số ngày */
export const NUMBER_SETTINGS = new Set<keyof SiteSettings>([
  "phiGiaoHang",
  "nguongMienPhiGiaoHang",
  "thoiGianDoiTra",
  "phiGoiQua",
]);

/** Bỏ khoảng trắng để dùng trong link tel: */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/\s/g, "")}`;
}

/** Link mở khung chat Zalo với số điện thoại của shop. */
export function zaloHref(phone: string): string {
  return `https://zalo.me/${phone.replace(/\D/g, "")}`;
}

/** Tính phí giao hàng theo thiết lập hiện hành. */
export function calculateShippingFee(
  amountAfterDiscount: number,
  settings: Pick<SiteSettings, "phiGiaoHang" | "nguongMienPhiGiaoHang">,
): number {
  return amountAfterDiscount >= settings.nguongMienPhiGiaoHang
    ? 0
    : settings.phiGiaoHang;
}

/**
 * Ảnh mã QR chuyển khoản theo chuẩn VietQR (quét được bằng mọi app ngân
 * hàng), điền sẵn số tiền và nội dung là mã đơn để kế toán đối soát.
 * Trả về null khi chưa khai báo tài khoản trong trang Thiết lập.
 */
export function vietQrUrl(
  settings: Pick<SiteSettings, "nganHang" | "soTaiKhoan" | "chuTaiKhoan">,
  amount: number,
  orderCode: string,
): string | null {
  if (!settings.nganHang || !settings.soTaiKhoan) return null;
  const params = new URLSearchParams({
    amount: String(amount),
    addInfo: orderCode,
    accountName: settings.chuTaiKhoan,
  });
  return `https://img.vietqr.io/image/${encodeURIComponent(settings.nganHang)}-${encodeURIComponent(settings.soTaiKhoan)}-compact2.png?${params}`;
}
