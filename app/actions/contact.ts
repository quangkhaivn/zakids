"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import type { ActionResult } from "@/app/actions/admin";

/**
 * Hộp thư liên hệ.
 *
 * Thư khách gửi vào thẳng bảng dữ liệu thay vì chuyển tiếp qua email cá nhân,
 * để nhân viên nào trực cũng thấy và có trạng thái đã xử lý hay chưa.
 */

const contactSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập họ tên"),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9,10}$/, "Số điện thoại không hợp lệ (ví dụ 0901234567)"),
  email: z.string().trim().email("Email không hợp lệ").optional().or(z.literal("")),
  subject: z.string().trim().max(150).optional(),
  content: z.string().trim().min(10, "Bạn mô tả rõ hơn giúp cửa hàng nhé"),
});

export async function sendContactAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const data = parsed.data;

  try {
    await prisma.contactMessage.create({
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email || null,
        subject: data.subject || null,
        content: data.content,
      },
    });
  } catch (error) {
    console.error("Lưu thư liên hệ thất bại:", error);
    return {
      ok: false,
      error: "Không gửi được. Bạn thử lại hoặc gọi thẳng hotline giúp cửa hàng.",
    };
  }

  revalidatePath("/admin/lien-he");

  return {
    ok: true,
    message:
      "Đã nhận được thư của bạn. Nhân viên sẽ liên hệ lại trong giờ làm việc.",
  };
}

const capNhatSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["MOI", "DANG_XU_LY", "DA_XONG"]),
  note: z.string().trim().max(500).optional(),
});

export async function updateContactAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("lien-he");

  const parsed = capNhatSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ." };
  }

  const { id, status, note } = parsed.data;

  try {
    await prisma.contactMessage.update({
      where: { id },
      data: {
        status,
        note: note || null,
        // Ghi lại ai xử lý và lúc nào, để sau này đối chiếu khi khách phàn nàn
        handledById: status === "MOI" ? null : admin.id,
        handledAt: status === "MOI" ? null : new Date(),
      },
    });
  } catch (error) {
    console.error("Cập nhật thư liên hệ thất bại:", error);
    return { ok: false, error: "Không cập nhật được thư này." };
  }

  revalidatePath("/admin/lien-he");
  return { ok: true, message: "Đã cập nhật." };
}
