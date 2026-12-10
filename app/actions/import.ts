"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { docFileExcel, ghiSanPham, type DongNhap, type KetQuaDoc } from "@/lib/product-import";
import type { ActionResult } from "@/app/actions/admin";

/** Giới hạn cỡ file để một file hỏng không làm nghẽn máy chủ. */
const CO_TOI_DA = 5 * 1024 * 1024;

export type PreviewResult =
  | { ok: true; ketQua: KetQuaDoc }
  | { ok: false; error: string };

export async function previewImportAction(
  formData: FormData,
): Promise<PreviewResult> {
  await requireAdmin("san-pham");

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Bạn chưa chọn file Excel." };
  }

  if (!/\.xlsx$/i.test(file.name)) {
    return {
      ok: false,
      error: "Chỉ nhận file .xlsx. File .xls cũ cần mở bằng Excel rồi lưu lại dạng .xlsx.",
    };
  }

  if (file.size > CO_TOI_DA) {
    return { ok: false, error: "File quá lớn, tối đa 5MB." };
  }

  try {
    const ketQua = await docFileExcel(await file.arrayBuffer());

    if (ketQua.tongDong === 0) {
      return {
        ok: false,
        error:
          "Không đọc được dòng nào. Kiểm tra lại dòng đầu tiên có đúng tên cột như file mẫu không.",
      };
    }

    return { ok: true, ketQua };
  } catch (error) {
    console.error("Đọc file Excel thất bại:", error);
    return {
      ok: false,
      error: "Không đọc được file này. Bạn thử tải file mẫu xuống và nhập theo đúng mẫu.",
    };
  }
}

// Soát lại lần nữa ở bước ghi: dữ liệu quay về từ trình duyệt thì không tin được
const dongSchema = z.object({
  dong: z.number().int(),
  sku: z.string().trim().min(1),
  name: z.string().trim().min(3),
  categorySlug: z.string().trim().min(1),
  brandName: z.string().trim().nullable(),
  price: z.number().int().positive(),
  salePrice: z.number().int().positive().nullable(),
  variants: z
    .array(
      z.object({
        size: z.string().min(1).max(20),
        color: z.string().max(40),
        stock: z.number().int().nonnegative(),
      }),
    )
    .min(1),
  gender: z.enum(["BE_TRAI", "BE_GAI", "UNISEX"]),
  ageGroups: z.array(z.string()).min(1),
  occasions: z.array(z.string()),
  material: z.string().nullable(),
  safetyBadges: z.array(z.string()),
  shortDescription: z.string().nullable(),
  description: z.string().nullable(),
  images: z.array(z.string()),
  specs: z.record(z.string(), z.string()),
  status: z.enum(["ACTIVE", "HIDDEN"]),
  hanhDong: z.enum(["THEM", "CAP_NHAT"]),
});

export async function commitImportAction(
  danhSach: DongNhap[],
): Promise<ActionResult> {
  const admin = await requireAdmin("san-pham");

  const parsed = z.array(dongSchema).max(5000).safeParse(danhSach);
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu nhập không hợp lệ, bạn tải lại file." };
  }

  if (parsed.data.length === 0) {
    return { ok: false, error: "Không có dòng nào để nhập." };
  }

  try {
    const ketQua = await ghiSanPham(parsed.data, admin.id);

    await prisma.adminActivityLog.create({
      data: {
        userId: admin.id,
        action: "IMPORT",
        entityType: "Product",
        description: `Nhập Excel: thêm ${ketQua.daThem}, cập nhật ${ketQua.daCapNhat} sản phẩm`,
      },
    });

    revalidatePath("/admin/san-pham");
    revalidatePath("/");

    const phanHang =
      ketQua.hangMoi.length > 0
        ? ` Tạo thêm thương hiệu mới: ${ketQua.hangMoi.join(", ")}.`
        : "";

    // Dòng ghi hỏng phải nói rõ, đừng để nhân viên tưởng đã nhập đủ
    const phanHong =
      ketQua.ghiHong.length > 0
        ? ` Có ${ketQua.ghiHong.length} dòng ghi không thành công: ${ketQua.ghiHong
            .slice(0, 5)
            .map((item) => `dòng ${item.dong} (${item.sku})`)
            .join(", ")}.`
        : "";

    return {
      ok: true,
      message: `Đã thêm ${ketQua.daThem} sản phẩm và cập nhật ${ketQua.daCapNhat} sản phẩm.${phanHang}${phanHong}`,
    };
  } catch (error) {
    console.error("Ghi sản phẩm từ Excel thất bại:", error);
    return {
      ok: false,
      error: "Ghi dữ liệu thất bại. Kiểm tra nhật ký máy chủ để biết dòng nào hỏng.",
    };
  }
}
