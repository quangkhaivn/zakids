"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { ActionResult } from "@/app/actions/admin";

/**
 * Hồ sơ của bé: tên, ngày sinh, chiều cao, cân nặng. Lưu để lần sau vào web
 * là thấy ngay size gợi ý và đồ hợp tuổi, khỏi đo lại từ đầu.
 */

const MAX_BE = 6;

const childSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Nhập tên hoặc biệt danh của bé").max(40),
  birthDate: z
    .string()
    .optional()
    .transform((value, ctx) => {
      if (!value) return null;
      const date = new Date(`${value}T00:00:00`);
      const now = Date.now();
      if (Number.isNaN(date.getTime()) || date.getTime() > now || now - date.getTime() > 16 * 365 * 86_400_000) {
        ctx.addIssue({ code: "custom", message: "Ngày sinh chưa đúng" });
        return z.NEVER;
      }
      return date;
    }),
  gender: z.enum(["BE_TRAI", "BE_GAI", "UNISEX"]).default("UNISEX"),
  heightCm: z
    .string()
    .optional()
    .transform((value) => (value ? Math.round(Number(value.replace(",", "."))) : null))
    .pipe(z.number().int().min(40, "Chiều cao từ 40 cm").max(180, "Chiều cao tối đa 180 cm").nullable()),
  weightKg: z
    .string()
    .optional()
    .transform((value) => (value ? Number(value.replace(",", ".")) : null))
    .pipe(z.number().min(2, "Cân nặng từ 2 kg").max(90, "Cân nặng tối đa 90 kg").nullable()),
});

export async function luuHoSoBeAction(formData: FormData): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Mẹ đăng nhập lại giúp shop nhé." };

  const parsed = childSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { id, ...data } = parsed.data;

  try {
    if (id) {
      // updateMany kèm userId: không sửa được hồ sơ bé của tài khoản khác
      const result = await prisma.childProfile.updateMany({
        where: { id, userId: session.id },
        data,
      });
      if (result.count === 0) return { ok: false, error: "Không tìm thấy hồ sơ này." };
    } else {
      const soBe = await prisma.childProfile.count({ where: { userId: session.id } });
      if (soBe >= MAX_BE) return { ok: false, error: `Tối đa ${MAX_BE} hồ sơ bé.` };
      await prisma.childProfile.create({ data: { ...data, userId: session.id } });
    }
  } catch (error) {
    console.error("Lưu hồ sơ bé thất bại:", error);
    return { ok: false, error: "Chưa lưu được, mẹ thử lại nhé." };
  }

  revalidatePath("/tai-khoan/ho-so-be");
  return { ok: true, message: "Đã lưu hồ sơ của bé." };
}

export async function xoaHoSoBeAction(id: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Mẹ đăng nhập lại giúp shop nhé." };

  await prisma.childProfile
    .deleteMany({ where: { id: String(id), userId: session.id } })
    .catch(() => null);

  revalidatePath("/tai-khoan/ho-so-be");
  return { ok: true, message: "Đã xoá hồ sơ." };
}
