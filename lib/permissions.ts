import type { Role } from "@/lib/generated/prisma/client";

/**
 * Phân quyền nhân viên trong trang quản trị.
 *
 * Mỗi mục quản trị là một "khu vực". Vai trò nào được vào khu vực nào khai báo
 * ở bảng bên dưới — một chỗ duy nhất, để thêm màn hình mới thì chỉ sửa một nơi
 * thay vì rải điều kiện khắp các trang.
 *
 * File thuần dữ liệu, không nhập prisma, nên thanh điều hướng phía trình duyệt
 * cũng dùng chung được.
 */

export type KhuVuc =
  | "tong-quan"
  | "san-pham"
  | "danh-muc"
  | "don-hang"
  | "doi-size"
  | "khuyen-mai"
  | "noi-dung"
  | "danh-gia"
  | "lien-he"
  | "thong-ke"
  | "tu-van-ai"
  | "thiet-lap"
  | "nhan-vien"
  | "gio-vang";

const QUYEN: Record<Role, KhuVuc[]> = {
  CUSTOMER: [],

  NHAN_VIEN_KHO: [
    "tong-quan",
    "san-pham",
    "danh-muc",
  ],

  NHAN_VIEN_BAN_HANG: [
    "tong-quan",
    "san-pham",
    "don-hang",
    "doi-size",
    "khuyen-mai",
    "danh-gia",
    "lien-he",
    "tu-van-ai",
  ],

  QUAN_LY: [
    "tong-quan",
    "san-pham",
    "danh-muc",
    "don-hang",
    "doi-size",
    "khuyen-mai",
    "noi-dung",
    "danh-gia",
    "lien-he",
    "thong-ke",
    "tu-van-ai",
    "thiet-lap",
    "gio-vang",
  ],

  ADMIN: [
    "tong-quan",
    "san-pham",
    "danh-muc",
    "don-hang",
    "doi-size",
    "khuyen-mai",
    "noi-dung",
    "danh-gia",
    "lien-he",
    "thong-ke",
    "tu-van-ai",
    "thiet-lap",
    "nhan-vien",
    "gio-vang",
  ],
};

export const TEN_VAI_TRO: Record<Role, string> = {
  CUSTOMER: "Khách hàng",
  NHAN_VIEN_KHO: "Nhân viên kho",
  NHAN_VIEN_BAN_HANG: "Nhân viên bán hàng",
  QUAN_LY: "Quản lý",
  ADMIN: "Chủ tài khoản",
};

export const MO_TA_VAI_TRO: Record<Role, string> = {
  CUSTOMER: "Chỉ mua hàng, không vào được trang quản trị",
  NHAN_VIEN_KHO: "Sản phẩm, danh mục và tồn kho theo size",
  NHAN_VIEN_BAN_HANG:
    "Đơn hàng, đổi size, khuyến mãi, đánh giá và hộp thư",
  QUAN_LY: "Mọi mục trừ quản lý tài khoản nhân viên",
  ADMIN: "Toàn quyền, kể cả tạo tài khoản và phân quyền",
};

/** Những vai trò gán được cho nhân viên (không kể khách hàng). */
export const VAI_TRO_NHAN_VIEN: Role[] = [
  "NHAN_VIEN_KHO",
  "NHAN_VIEN_BAN_HANG",
  "QUAN_LY",
  "ADMIN",
];

export function coQuyen(role: Role, khuVuc: KhuVuc): boolean {
  return QUYEN[role]?.includes(khuVuc) ?? false;
}

/** Vai trò này có vào được trang quản trị không. */
export function laNhanVien(role: Role): boolean {
  return (QUYEN[role]?.length ?? 0) > 0;
}
