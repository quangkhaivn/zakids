import type { ComponentType } from "react";
import {
  Shirt,
  Baby,
  Moon,
  Sun,
  Gift,
  Footprints,
  Backpack,
  Sparkles,
  Snowflake,
  Crown,
  Glasses,
  Package,
} from "lucide-react";

/**
 * Biểu tượng của danh mục.
 *
 * Cột Category.icon lưu khoá trong bảng này chứ không lưu tên file ảnh. Gom về
 * một chỗ để trang chủ, trang danh mục và form quản trị dùng chung đúng một
 * danh sách — nhân viên gõ sai khoá thì website hiện biểu tượng mặc định.
 */

export const CATEGORY_ICONS: Record<
  string,
  ComponentType<{ className?: string }>
> = {
  ao: Shirt,
  "so-sinh": Baby,
  "do-ngu": Moon,
  "di-bien": Sun,
  "qua-tang": Gift,
  "giay-dep": Footprints,
  "phu-kien": Backpack,
  vay: Sparkles,
  "ao-khoac": Snowflake,
  "le-hoi": Crown,
  "mat-kinh": Glasses,
};

/** Danh sách cho ô chọn trong trang quản trị. */
export const DANH_SACH_ICON: { key: string; label: string }[] = [
  { key: "ao", label: "Áo, đồ bộ" },
  { key: "so-sinh", label: "Sơ sinh" },
  { key: "vay", label: "Váy đầm" },
  { key: "do-ngu", label: "Đồ ngủ" },
  { key: "ao-khoac", label: "Áo khoác" },
  { key: "di-bien", label: "Đồ bơi, đi biển" },
  { key: "le-hoi", label: "Lễ hội, Tết" },
  { key: "giay-dep", label: "Giày dép" },
  { key: "phu-kien", label: "Phụ kiện, balo" },
  { key: "mat-kinh", label: "Mũ, kính" },
  { key: "qua-tang", label: "Quà tặng" },
];

/** Biểu tượng của một danh mục; chưa chọn hoặc khoá lạ thì dùng hộp hàng. */
export function iconCuaDanhMuc(
  key: string | null | undefined,
): ComponentType<{ className?: string }> {
  return CATEGORY_ICONS[key ?? ""] ?? Package;
}
