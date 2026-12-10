"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import type { ActionResult } from "@/app/actions/admin";

/** Tạo, sửa và thêm sản phẩm vào đợt giờ vàng. */

const dotSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(3, "Tên đợt quá ngắn"),
  startsAt: z.string().min(1, "Chọn giờ bắt đầu"),
  endsAt: z.string().min(1, "Chọn giờ kết thúc"),
});

export async function saveFlashSaleAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("gio-vang");

  const parsed = dotSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const { id, name } = parsed.data;
  const startsAt = new Date(parsed.data.startsAt);
  const endsAt = new Date(parsed.data.endsAt);

  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    return { ok: false, error: "Giờ bắt đầu hoặc kết thúc không hợp lệ." };
  }

  if (endsAt <= startsAt) {
    return { ok: false, error: "Giờ kết thúc phải sau giờ bắt đầu." };
  }

  try {
    if (id) {
      await prisma.flashSale.update({
        where: { id },
        data: { name, startsAt, endsAt },
      });
    } else {
      await prisma.flashSale.create({ data: { name, startsAt, endsAt } });
    }

    await prisma.adminActivityLog.create({
      data: {
        userId: admin.id,
        action: id ? "UPDATE" : "CREATE",
        entityType: "FlashSale",
        entityId: id ?? name,
        description: `${id ? "Cập nhật" : "Tạo"} đợt giờ vàng "${name}"`,
      },
    });
  } catch (error) {
    console.error("Lưu đợt giờ vàng thất bại:", error);
    return { ok: false, error: "Không lưu được đợt giờ vàng." };
  }

  revalidatePath("/admin/gio-vang");
  revalidatePath("/");
  return { ok: true, message: id ? "Đã cập nhật đợt." : "Đã tạo đợt mới." };
}

export async function toggleFlashSaleAction(
  id: string,
): Promise<ActionResult> {
  await requireAdmin("gio-vang");

  try {
    const dot = await prisma.flashSale.findUnique({
      where: { id },
      select: { isActive: true },
    });
    if (!dot) return { ok: false, error: "Không tìm thấy đợt." };

    await prisma.flashSale.update({
      where: { id },
      data: { isActive: !dot.isActive },
    });
  } catch (error) {
    console.error("Đổi trạng thái đợt thất bại:", error);
    return { ok: false, error: "Không đổi được trạng thái." };
  }

  revalidatePath("/admin/gio-vang");
  revalidatePath("/");
  return { ok: true, message: "Đã cập nhật." };
}

const themSanPhamSchema = z.object({
  flashSaleId: z.string().min(1),
  productId: z.string().min(1, "Chọn sản phẩm"),
  dealPrice: z.coerce.number().int().positive("Giá giờ vàng phải lớn hơn 0"),
  soLuong: z.coerce.number().int().positive("Số suất phải lớn hơn 0"),
});

export async function addFlashSaleItemAction(
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin("gio-vang");

  const parsed = themSanPhamSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const { flashSaleId, productId, dealPrice, soLuong } = parsed.data;

  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { price: true, salePrice: true, stock: true, name: true },
    });
    if (!product) return { ok: false, error: "Không tìm thấy sản phẩm." };

    const giaDangBan = product.salePrice ?? product.price;
    if (dealPrice >= giaDangBan) {
      return {
        ok: false,
        error: `Giá giờ vàng phải thấp hơn giá đang bán (${giaDangBan.toLocaleString("vi-VN")}₫).`,
      };
    }

    if (soLuong > product.stock) {
      return {
        ok: false,
        error: `Chỉ còn ${product.stock} sản phẩm trong kho, không đặt được ${soLuong} suất.`,
      };
    }

    // Thêm lại sản phẩm đã có thì coi như sửa giá và số suất của nó
    await prisma.flashSaleItem.upsert({
      where: { flashSaleId_productId: { flashSaleId, productId } },
      create: { flashSaleId, productId, dealPrice, soLuong },
      update: { dealPrice, soLuong },
    });
  } catch (error) {
    console.error("Thêm sản phẩm vào giờ vàng thất bại:", error);
    return { ok: false, error: "Không thêm được sản phẩm vào đợt." };
  }

  revalidatePath("/admin/gio-vang");
  revalidatePath("/");
  return { ok: true, message: "Đã thêm sản phẩm vào đợt giờ vàng." };
}

export async function removeFlashSaleItemAction(
  id: string,
): Promise<ActionResult> {
  await requireAdmin("gio-vang");

  try {
    await prisma.flashSaleItem.delete({ where: { id } });
  } catch (error) {
    console.error("Xoá sản phẩm khỏi giờ vàng thất bại:", error);
    return { ok: false, error: "Không xoá được sản phẩm khỏi đợt." };
  }

  revalidatePath("/admin/gio-vang");
  revalidatePath("/");
  return { ok: true, message: "Đã bỏ sản phẩm khỏi đợt." };
}
