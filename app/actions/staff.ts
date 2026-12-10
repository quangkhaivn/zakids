"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, hashPassword } from "@/lib/auth";
import { VAI_TRO_NHAN_VIEN, TEN_VAI_TRO } from "@/lib/permissions";
import type { Role } from "@/lib/generated/prisma/client";
import type { ActionResult } from "@/app/actions/admin";

/**
 * Tạo tài khoản nhân viên và đổi vai trò.
 *
 * Chỉ chủ tài khoản (ADMIN) làm được. Mọi thao tác đều vào nhật ký, vì đây là
 * chỗ nhạy cảm nhất: đổi một dòng ở đây là mở hoặc đóng quyền xem giá vốn,
 * quyền sửa đơn của cả một người.
 */

const vaiTroSchema = z.enum(
  VAI_TRO_NHAN_VIEN as [Role, ...Role[]],
);

const taoSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập họ tên nhân viên"),
  email: z.string().trim().toLowerCase().email("Email không hợp lệ"),
  phone: z.string().trim().optional(),
  role: vaiTroSchema,
  password: z
    .string()
    .min(8, "Mật khẩu phải từ 8 ký tự trở lên"),
});

export async function createStaffAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("nhan-vien");

  const parsed = taoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const data = parsed.data;

  try {
    const daCo = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });

    if (daCo) {
      return {
        ok: false,
        error:
          "Email này đã có tài khoản. Nếu muốn cấp quyền nhân viên cho tài khoản đó, dùng ô đổi vai trò trong danh sách.",
      };
    }

    const created = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        role: data.role,
        passwordHash: await hashPassword(data.password),
      },
      select: { id: true, name: true },
    });

    await prisma.adminActivityLog.create({
      data: {
        userId: admin.id,
        action: "CREATE",
        entityType: "User",
        entityId: created.id,
        description: `Tạo tài khoản nhân viên ${created.name} với vai trò ${TEN_VAI_TRO[data.role]}`,
      },
    });
  } catch (error) {
    console.error("Tạo tài khoản nhân viên thất bại:", error);
    return { ok: false, error: "Không tạo được tài khoản nhân viên." };
  }

  revalidatePath("/admin/nhan-vien");
  return { ok: true, message: "Đã tạo tài khoản nhân viên." };
}

const doiVaiTroSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["CUSTOMER", ...VAI_TRO_NHAN_VIEN] as [Role, ...Role[]]),
});

export async function changeRoleAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("nhan-vien");

  const parsed = doiVaiTroSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: "Vai trò không hợp lệ." };
  }

  const { id, role } = parsed.data;

  // Tự hạ quyền chính mình là cách nhanh nhất để không ai còn vào được mục
  // phân quyền nữa. Chặn ngay tại đây.
  if (id === admin.id) {
    return {
      ok: false,
      error:
        "Không đổi được vai trò của chính mình. Nhờ một chủ tài khoản khác thực hiện.",
    };
  }

  try {
    const truoc = await prisma.user.findUnique({
      where: { id },
      select: { name: true, role: true },
    });
    if (!truoc) return { ok: false, error: "Không tìm thấy tài khoản." };

    // Phải luôn còn ít nhất một chủ tài khoản, nếu không sẽ khoá cửa cả hệ thống
    if (truoc.role === "ADMIN" && role !== "ADMIN") {
      const soAdmin = await prisma.user.count({ where: { role: "ADMIN" } });
      if (soAdmin <= 1) {
        return {
          ok: false,
          error:
            "Đây là chủ tài khoản duy nhất. Hãy cấp quyền chủ tài khoản cho người khác trước khi hạ quyền người này.",
        };
      }
    }

    await prisma.user.update({ where: { id }, data: { role } });

    await prisma.adminActivityLog.create({
      data: {
        userId: admin.id,
        action: "CHANGE_ROLE",
        entityType: "User",
        entityId: id,
        description: `Đổi vai trò ${truoc.name}: ${TEN_VAI_TRO[truoc.role]} → ${TEN_VAI_TRO[role]}`,
      },
    });
  } catch (error) {
    console.error("Đổi vai trò thất bại:", error);
    return { ok: false, error: "Không đổi được vai trò." };
  }

  revalidatePath("/admin/nhan-vien");
  return { ok: true, message: "Đã đổi vai trò." };
}

const doiMatKhauSchema = z.object({
  id: z.string().min(1),
  password: z.string().min(8, "Mật khẩu phải từ 8 ký tự trở lên"),
});

export async function resetStaffPasswordAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("nhan-vien");

  const parsed = doiMatKhauSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  try {
    const user = await prisma.user.update({
      where: { id: parsed.data.id },
      data: { passwordHash: await hashPassword(parsed.data.password) },
      select: { name: true },
    });

    await prisma.adminActivityLog.create({
      data: {
        userId: admin.id,
        action: "RESET_PASSWORD",
        entityType: "User",
        entityId: parsed.data.id,
        description: `Đặt lại mật khẩu cho ${user.name}`,
      },
    });
  } catch (error) {
    console.error("Đặt lại mật khẩu thất bại:", error);
    return { ok: false, error: "Không đặt lại được mật khẩu." };
  }

  revalidatePath("/admin/nhan-vien");
  return {
    ok: true,
    message: "Đã đặt lại mật khẩu. Nhớ báo trực tiếp cho nhân viên và nhắc họ đổi lại.",
  };
}
