"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, getSession } from "@/lib/auth";
import { saveImage, UploadError } from "@/lib/uploads";
import { SIZE_CODES } from "@/lib/kids";
import type { ActionResult } from "@/app/actions/admin";

/**
 * Đánh giá sản phẩm.
 *
 * Đánh giá mới luôn ở trạng thái chờ duyệt, nhân viên xem rồi mới cho hiện.
 * Đánh giá có thể kèm tối đa 3 ảnh bé mặc thật — ảnh lại càng phải duyệt
 * trước khi hiện, vì là ảnh trẻ em.
 */

const reviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().trim().min(2, "Vui lòng nhập tên của bạn"),
  rating: z.coerce.number().int().min(1, "Chọn số sao").max(5),
  comment: z
    .string()
    .trim()
    .min(10, "Bạn viết thêm vài chữ giúp người mua sau nhé")
    .max(1000, "Nhận xét tối đa 1000 ký tự"),
  sizeBought: z
    .string()
    .optional()
    .transform((value) => (value && SIZE_CODES.includes(value) ? value : null)),
  fit: z
    .enum(["NHO", "VUA", "RONG"])
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

const MAX_ANH = 3;

export async function submitReviewAction(
  formData: FormData,
): Promise<ActionResult> {
  // Trường "images" là File, zod bỏ qua vì không nằm trong schema.
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const files = formData
    .getAll("images")
    .filter((item): item is File => item instanceof File && item.size > 0);
  if (files.length > MAX_ANH) {
    return { ok: false, error: `Gửi tối đa ${MAX_ANH} ảnh thôi bạn nhé.` };
  }

  const data = parsed.data;
  const session = await getSession();

  try {
    const product = await prisma.product.findUnique({
      where: { id: data.productId },
      select: { id: true, slug: true },
    });
    if (!product) return { ok: false, error: "Không tìm thấy sản phẩm." };

    // Nhãn "Đã mua hàng" chỉ gắn khi tài khoản này thật sự có đơn chứa sản
    // phẩm, và đơn đã giao xong — không để ai tự nhận là khách đã mua.
    let daMua = false;
    if (session) {
      const donDaMua = await prisma.orderItem.findFirst({
        where: {
          productId: product.id,
          order: { userId: session.id, status: "COMPLETED" },
        },
        select: { id: true },
      });
      daMua = donDaMua !== null;
    }

    const images: string[] = [];
    for (const file of files) {
      images.push(await saveImage(file, "danh-gia"));
    }

    await prisma.review.create({
      data: {
        productId: product.id,
        userId: session?.id ?? null,
        authorName: data.authorName,
        rating: data.rating,
        comment: data.comment,
        images,
        sizeBought: data.sizeBought,
        fit: data.fit ?? null,
        isVerifiedPurchase: daMua,
        isApproved: false,
      },
    });

    revalidatePath("/admin/danh-gia");
    revalidatePath(`/san-pham/${product.slug}`);
  } catch (error) {
    if (error instanceof UploadError) {
      return { ok: false, error: error.message };
    }
    console.error("Lưu đánh giá thất bại:", error);
    return { ok: false, error: "Không gửi được đánh giá. Bạn thử lại nhé." };
  }

  return {
    ok: true,
    message:
      "Cảm ơn bạn. Đánh giá sẽ hiển thị sau khi nhân viên cửa hàng xem qua.",
  };
}

const duyetSchema = z.object({
  id: z.string().min(1),
  hanhDong: z.enum(["DUYET", "AN", "XOA"]),
  reply: z.string().trim().max(1000).optional(),
});

export async function moderateReviewAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("danh-gia");

  const parsed = duyetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ." };
  }

  const { id, hanhDong, reply } = parsed.data;

  try {
    const review = await prisma.review.findUnique({
      where: { id },
      select: { product: { select: { slug: true } }, authorName: true },
    });
    if (!review) return { ok: false, error: "Không tìm thấy đánh giá." };

    if (hanhDong === "XOA") {
      await prisma.review.delete({ where: { id } });
    } else {
      await prisma.review.update({
        where: { id },
        data: {
          isApproved: hanhDong === "DUYET",
          reply: reply || null,
          repliedAt: reply ? new Date() : null,
        },
      });
    }

    await prisma.adminActivityLog
      .create({
        data: {
          userId: admin.id,
          action: hanhDong,
          entityType: "Review",
          entityId: id,
          description: `${
            hanhDong === "DUYET" ? "Duyệt" : hanhDong === "AN" ? "Ẩn" : "Xoá"
          } đánh giá của ${review.authorName}`,
        },
      })
      .catch(() => null);

    revalidatePath("/admin/danh-gia");
    revalidatePath(`/san-pham/${review.product.slug}`);
  } catch (error) {
    console.error("Duyệt đánh giá thất bại:", error);
    return { ok: false, error: "Không xử lý được đánh giá này." };
  }

  return { ok: true, message: "Đã cập nhật đánh giá." };
}
