"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { taoSlug } from "@/lib/text";
import type { ActionResult } from "@/app/actions/admin";

/**
 * Soạn bài Góc của mẹ, trang chính sách và banner ngay trong trang quản trị.
 *
 * Trước đây muốn sửa một dòng trong trang bảo hành hay đổi banner khuyến mãi
 * là phải nhờ người sửa mã nguồn rồi chạy lại website.
 */

async function ghiNhatKy(input: {
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
}) {
  await prisma.adminActivityLog
    .create({ data: input })
    .catch((error) => console.error("Ghi nhật ký thất bại:", error));
}

// ---------------------------------------------------------------------------
// Bài viết và trang cố định
// ---------------------------------------------------------------------------

const postSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(3, "Tiêu đề quá ngắn"),
  slug: z.string().trim().optional(),
  type: z.enum(["BAI_VIET", "TRANG"]),
  excerpt: z.string().trim().max(300, "Tóm tắt tối đa 300 ký tự").optional(),
  content: z.string().trim().min(10, "Nội dung quá ngắn"),
  coverImage: z.string().trim().optional(),
  tags: z.string().trim().optional(),
  isPublished: z.string().optional(),
});

export async function savePostAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("noi-dung");

  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const data = parsed.data;
  const isPublished = data.isPublished === "on";

  // Bỏ trống ô đường dẫn thì lấy theo tiêu đề
  const slug = taoSlug(data.slug || data.title);
  if (!slug) {
    return { ok: false, error: "Không tạo được đường dẫn từ tiêu đề này." };
  }

  const payload = {
    title: data.title,
    slug,
    type: data.type,
    excerpt: data.excerpt || null,
    content: data.content,
    coverImage: data.coverImage || null,
    tags: (data.tags ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    isPublished,
  };

  try {
    if (data.id) {
      const truoc = await prisma.post.findUnique({
        where: { id: data.id },
        select: { publishedAt: true },
      });

      const updated = await prisma.post.update({
        where: { id: data.id },
        data: {
          ...payload,
          // Giữ nguyên ngày đăng lần đầu; chỉ đặt khi bài chuyển sang công khai
          publishedAt:
            isPublished && !truoc?.publishedAt
              ? new Date()
              : isPublished
                ? truoc?.publishedAt
                : null,
        },
      });

      await ghiNhatKy({
        userId: admin.id,
        action: "UPDATE",
        entityType: "Post",
        entityId: updated.id,
        description: `Cập nhật nội dung "${updated.title}"`,
      });
    } else {
      const created = await prisma.post.create({
        data: {
          ...payload,
          authorId: admin.id,
          publishedAt: isPublished ? new Date() : null,
        },
      });

      await ghiNhatKy({
        userId: admin.id,
        action: "CREATE",
        entityType: "Post",
        entityId: created.id,
        description: `Thêm nội dung "${created.title}"`,
      });
    }
  } catch (error) {
    console.error("Lưu nội dung thất bại:", error);
    return {
      ok: false,
      error:
        "Không lưu được. Kiểm tra lại đường dẫn — mỗi bài viết phải có đường dẫn riêng.",
    };
  }

  revalidatePath("/admin/noi-dung");
  revalidatePath("/goc-cua-me");
  revalidatePath(`/goc-cua-me/${slug}`);
  revalidatePath(`/trang/${slug}`);
  revalidatePath("/", "layout");

  return {
    ok: true,
    message: data.id ? "Đã cập nhật nội dung." : "Đã thêm nội dung mới.",
  };
}

export async function deletePostAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("noi-dung");

  try {
    const deleted = await prisma.post.delete({
      where: { id },
      select: { title: true },
    });

    await ghiNhatKy({
      userId: admin.id,
      action: "DELETE",
      entityType: "Post",
      entityId: id,
      description: `Xoá nội dung "${deleted.title}"`,
    });
  } catch (error) {
    console.error("Xoá nội dung thất bại:", error);
    return { ok: false, error: "Không xoá được nội dung này." };
  }

  revalidatePath("/admin/noi-dung");
  revalidatePath("/goc-cua-me");
  revalidatePath("/", "layout");

  return { ok: true, message: "Đã xoá nội dung." };
}

// ---------------------------------------------------------------------------
// Banner
// ---------------------------------------------------------------------------

const bannerSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(3, "Tiêu đề banner quá ngắn"),
  image: z.string().trim().min(1, "Vui lòng nhập đường dẫn ảnh"),
  link: z.string().trim().optional(),
  position: z.enum(["HERO", "SIDEBAR", "FOOTER"]),
  order: z.coerce.number().int().nonnegative().default(0),
});

export async function saveBannerAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("noi-dung");

  const parsed = bannerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const { id, ...data } = parsed.data;
  const payload = { ...data, link: data.link || null };

  try {
    if (id) {
      await prisma.banner.update({ where: { id }, data: payload });
    } else {
      await prisma.banner.create({ data: payload });
    }

    await ghiNhatKy({
      userId: admin.id,
      action: id ? "UPDATE" : "CREATE",
      entityType: "Banner",
      entityId: id ?? payload.title,
      description: `${id ? "Cập nhật" : "Thêm"} banner "${payload.title}"`,
    });
  } catch (error) {
    console.error("Lưu banner thất bại:", error);
    return { ok: false, error: "Không lưu được banner." };
  }

  revalidatePath("/admin/banner");
  revalidatePath("/");

  return { ok: true, message: id ? "Đã cập nhật banner." : "Đã thêm banner." };
}

export async function toggleBannerAction(id: string): Promise<ActionResult> {
  await requireAdmin("noi-dung");

  try {
    const banner = await prisma.banner.findUnique({
      where: { id },
      select: { isActive: true },
    });
    if (!banner) return { ok: false, error: "Không tìm thấy banner." };

    await prisma.banner.update({
      where: { id },
      data: { isActive: !banner.isActive },
    });

    revalidatePath("/admin/banner");
    revalidatePath("/");

    return {
      ok: true,
      message: banner.isActive ? "Đã ẩn banner." : "Đã hiện banner.",
    };
  } catch (error) {
    console.error("Đổi trạng thái banner thất bại:", error);
    return { ok: false, error: "Không đổi được trạng thái banner." };
  }
}

export async function deleteBannerAction(id: string): Promise<ActionResult> {
  await requireAdmin("noi-dung");

  try {
    await prisma.banner.delete({ where: { id } });
  } catch (error) {
    console.error("Xoá banner thất bại:", error);
    return { ok: false, error: "Không xoá được banner." };
  }

  revalidatePath("/admin/banner");
  revalidatePath("/");

  return { ok: true, message: "Đã xoá banner." };
}
