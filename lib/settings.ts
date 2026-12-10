import { prisma } from "@/lib/prisma";
import {
  DEFAULT_SETTINGS,
  NUMBER_SETTINGS,
  SETTING_KEYS,
  type SiteSettings,
} from "@/lib/site-config";

/**
 * Đọc thiết lập website từ bảng Setting.
 *
 * Chỉ dùng được ở phía máy chủ vì có truy vấn database. Component phía trình
 * duyệt cần hằng số hay hàm tính toán thì nhập từ lib/site-config.ts.
 *
 * Trước đây hotline và phí giao hàng nằm rải rác trong mã nguồn, đổi một số
 * điện thoại phải sửa hơn mười file. Giờ mọi nơi đều đọc từ đây, và nhân viên
 * sửa được ngay trong trang quản trị.
 */

export {
  DEFAULT_SETTINGS,
  SETTING_KEYS,
  telHref,
  zaloHref,
  vietQrUrl,
  calculateShippingFee,
  BRAND,
} from "@/lib/site-config";
export type { SiteSettings } from "@/lib/site-config";

function toNumber(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value.replace(/[^\d]/g, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export async function getSettings(): Promise<SiteSettings> {
  try {
    const rows = await prisma.setting.findMany({
      where: { key: { in: Object.values(SETTING_KEYS) } },
      select: { key: true, value: true },
    });

    const byKey = new Map(rows.map((row) => [row.key, row.value.trim()]));
    const result = { ...DEFAULT_SETTINGS } as Record<keyof SiteSettings, string | number>;

    for (const field of Object.keys(SETTING_KEYS) as (keyof SiteSettings)[]) {
      const stored = byKey.get(SETTING_KEYS[field]);
      if (NUMBER_SETTINGS.has(field)) {
        result[field] = toNumber(stored, DEFAULT_SETTINGS[field] as number);
      } else if (stored !== undefined) {
        // Chuỗi rỗng là hợp lệ với link Shopee, Messenger... (nghĩa là ẩn đi),
        // nhưng hotline thì không được để trống
        result[field] =
          stored === "" && field.startsWith("hotline")
            ? DEFAULT_SETTINGS[field]
            : stored;
      }
    }

    return result as SiteSettings;
  } catch (error) {
    // Database trục trặc thì vẫn hiện được số hotline thay vì để trang trắng
    console.error("Không đọc được thiết lập website:", error);
    return DEFAULT_SETTINGS;
  }
}
