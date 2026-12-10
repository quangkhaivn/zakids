"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export type WishlistResult =
  | { ok: true; liked: boolean }
  | { ok: false; error: string; needLogin?: boolean };

/** Thả tim / bỏ tim một sản phẩm. Cần đăng nhập để giữ danh sách giữa các máy. */
export async function toggleWishlistAction(
  productId: string,
): Promise<WishlistResult> {
  const id = z.string().min(1).max(64).safeParse(productId);
  if (!id.success) return { ok: false, error: "Sản phẩm không hợp lệ." };

  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      needLogin: true,
      error: "Đăng nhập để lưu sản phẩm yêu thích nhé.",
    };
  }

  try {
    const where = {
      userId_productId: { userId: session.id, productId: id.data },
    };
    const daCo = await prisma.wishlistItem.findUnique({ where });

    if (daCo) {
      await prisma.wishlistItem.delete({ where });
    } else {
      const product = await prisma.product.findUnique({
        where: { id: id.data },
        select: { id: true },
      });
      if (!product) return { ok: false, error: "Không tìm thấy sản phẩm." };
      await prisma.wishlistItem.create({
        data: { userId: session.id, productId: id.data },
      });
    }

    revalidatePath("/tai-khoan/yeu-thich");
    return { ok: true, liked: !daCo };
  } catch (error) {
    console.error("Cập nhật yêu thích thất bại:", error);
    return { ok: false, error: "Chưa lưu được, bạn thử lại nhé." };
  }
}
