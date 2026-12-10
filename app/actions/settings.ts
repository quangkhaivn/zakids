"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export type SettingsActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

const settingSchema = z.object({
  key: z.string().trim().min(1).max(100),
  value: z.string().trim().max(500),
});

const payloadSchema = z.object({
  settings: z.array(settingSchema).min(1),
});

export async function saveSettingsAction(
  settings: { key: string; value: string }[],
): Promise<SettingsActionResult> {
  const admin = await requireAdmin("thiet-lap");

  const parsed = payloadSchema.safeParse({ settings });
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu thiết lập không hợp lệ." };
  }

  try {
    // Ghi từng dòng trong một giao dịch để không có trạng thái nửa vời
    await prisma.$transaction(
      parsed.data.settings.map((item) =>
        prisma.setting.update({
          where: { key: item.key },
          data: { value: item.value },
        }),
      ),
    );

    await prisma.adminActivityLog.create({
      data: {
        userId: admin.id,
        action: "UPDATE",
        entityType: "Setting",
        description: `Cập nhật ${parsed.data.settings.length} thiết lập website`,
      },
    });
  } catch (error) {
    console.error("Lưu thiết lập thất bại:", error);
    return { ok: false, error: "Không lưu được thiết lập." };
  }

  // Thiết lập hiện ở đầu trang và chân trang nên phải làm mới toàn site
  revalidatePath("/", "layout");

  return { ok: true, message: "Đã lưu. Thay đổi hiện ngay trên website." };
}
