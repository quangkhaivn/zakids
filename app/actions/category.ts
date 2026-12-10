"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { taoSlug } from "@/lib/text";
import { capNhatSearchTextToanBo } from "@/lib/product-search";
import type { ActionResult } from "@/app/actions/admin";

/**
 * Quản lý danh mục sản phẩm.
 *
 * Danh mục là thứ xuất hiện ở thanh điều hướng, trang chủ và bộ lọc, nên mọi
 * thay đổi ở đây đều phải làm mới lại toàn bộ bố cục website.
 */

const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Tên danh mục quá ngắn"),
  slug: z.string().trim().optional(),
  description: z.string().trim().max(500, "Mô tả tối đa 500 ký tự").optional(),
  icon: z.string().trim().optional(),
  parentId: z.string().trim().optional(),
  position: z.coerce.number().int().nonnegative().default(0),
});

export async function saveCategoryAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("danh-muc");

  const parsed = categorySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const data = parsed.data;

  // Bỏ trống ô đường dẫn thì lấy theo tên
  const slug = taoSlug(data.slug || data.name);
  if (!slug) {
    return { ok: false, error: "Không tạo được đường dẫn từ tên này." };
  }

  const parentId = data.parentId || null;

  // Không cho đặt một danh mục làm cha của chính nó — cây danh mục sẽ thành
  // vòng tròn và thanh điều hướng lặp vô tận
  if (data.id && parentId === data.id) {
    return { ok: false, error: "Không đặt được danh mục làm cha của chính nó." };
  }

  if (data.id && parentId) {
    const con = await prisma.category.findMany({
      where: { parentId: data.id },
      select: { id: true },
    });
    if (con.some((item) => item.id === parentId)) {
      return {
        ok: false,
        error:
          "Danh mục cha đang là danh mục con của chính nó. Chọn danh mục cha khác.",
      };
    }
  }

  const payload = {
    name: data.name,
    slug,
    description: data.description || null,
    icon: data.icon || null,
    parentId,
    position: data.position,
  };

  try {
    if (data.id) {
      const truoc = await prisma.category.findUnique({
        where: { id: data.id },
        select: { name: true },
      });

      await prisma.category.update({ where: { id: data.id }, data: payload });

      // Tên danh mục nằm trong chuỗi tìm kiếm của sản phẩm, đổi tên thì phải
      // dựng lại, nếu không khách gõ tên mới sẽ không ra hàng nào
      if (truoc && truoc.name !== payload.name) {
        await capNhatSearchTextToanBo();
      }

      await prisma.adminActivityLog.create({
        data: {
          userId: admin.id,
          action: "UPDATE",
          entityType: "Category",
          entityId: data.id,
          description: `Cập nhật danh mục "${payload.name}"`,
        },
      });
    } else {
      const created = await prisma.category.create({
        data: payload,
        select: { id: true },
      });

      await prisma.adminActivityLog.create({
        data: {
          userId: admin.id,
          action: "CREATE",
          entityType: "Category",
          entityId: created.id,
          description: `Thêm danh mục "${payload.name}"`,
        },
      });
    }
  } catch (error) {
    console.error("Lưu danh mục thất bại:", error);
    return {
      ok: false,
      error:
        "Không lưu được danh mục. Kiểm tra lại đường dẫn — mỗi danh mục phải có đường dẫn riêng.",
    };
  }

  revalidatePath("/admin/danh-muc");
  revalidatePath("/", "layout");

  return {
    ok: true,
    message: data.id ? "Đã cập nhật danh mục." : "Đã thêm danh mục mới.",
  };
}

export async function toggleCategoryAction(
  id: string,
): Promise<ActionResult> {
  const admin = await requireAdmin("danh-muc");

  try {
    const category = await prisma.category.findUnique({
      where: { id },
      select: { isActive: true, name: true },
    });
    if (!category) return { ok: false, error: "Không tìm thấy danh mục." };

    const batLen = !category.isActive;

    // Ẩn danh mục cha thì ẩn luôn danh mục con, nếu không khách vẫn vào được
    // danh mục con qua đường dẫn trực tiếp trong khi cha đã ẩn
    await prisma.$transaction([
      prisma.category.update({ where: { id }, data: { isActive: batLen } }),
      ...(batLen
        ? []
        : [
            prisma.category.updateMany({
              where: { parentId: id },
              data: { isActive: false },
            }),
          ]),
    ]);

    await prisma.adminActivityLog.create({
      data: {
        userId: admin.id,
        action: batLen ? "SHOW" : "HIDE",
        entityType: "Category",
        entityId: id,
        description: `${batLen ? "Hiện" : "Ẩn"} danh mục "${category.name}"`,
      },
    });
  } catch (error) {
    console.error("Đổi trạng thái danh mục thất bại:", error);
    return { ok: false, error: "Không đổi được trạng thái danh mục." };
  }

  revalidatePath("/admin/danh-muc");
  revalidatePath("/", "layout");

  return { ok: true, message: "Đã cập nhật." };
}

export async function deleteCategoryAction(
  id: string,
): Promise<ActionResult> {
  const admin = await requireAdmin("danh-muc");

  try {
    const category = await prisma.category.findUnique({
      where: { id },
      select: {
        name: true,
        _count: { select: { products: true, children: true } },
      },
    });
    if (!category) return { ok: false, error: "Không tìm thấy danh mục." };

    // Sản phẩm bắt buộc phải thuộc một danh mục, nên xoá danh mục còn hàng sẽ
    // làm hỏng dữ liệu. Bắt chuyển hàng sang danh mục khác trước.
    if (category._count.products > 0) {
      return {
        ok: false,
        error: `Danh mục này còn ${category._count.products} sản phẩm. Chuyển sản phẩm sang danh mục khác trước khi xoá, hoặc chỉ ẩn danh mục đi.`,
      };
    }

    if (category._count.children > 0) {
      return {
        ok: false,
        error: `Danh mục này còn ${category._count.children} danh mục con. Xoá hoặc chuyển danh mục con trước.`,
      };
    }

    await prisma.category.delete({ where: { id } });

    await prisma.adminActivityLog.create({
      data: {
        userId: admin.id,
        action: "DELETE",
        entityType: "Category",
        entityId: id,
        description: `Xoá danh mục "${category.name}"`,
      },
    });
  } catch (error) {
    console.error("Xoá danh mục thất bại:", error);
    return { ok: false, error: "Không xoá được danh mục này." };
  }

  revalidatePath("/admin/danh-muc");
  revalidatePath("/", "layout");

  return { ok: true, message: "Đã xoá danh mục." };
}

/** Đổi chỗ một danh mục với danh mục liền kề, để sắp lại thứ tự hiển thị. */
export async function moveCategoryAction(
  id: string,
  huong: "len" | "xuong",
): Promise<ActionResult> {
  await requireAdmin("danh-muc");

  try {
    const category = await prisma.category.findUnique({
      where: { id },
      select: { id: true, position: true, parentId: true },
    });
    if (!category) return { ok: false, error: "Không tìm thấy danh mục." };

    // Chỉ đổi chỗ trong cùng một cấp; danh mục con không nhảy lên cấp cha
    const hangXom = await prisma.category.findFirst({
      where: {
        parentId: category.parentId,
        id: { not: id },
        position:
          huong === "len"
            ? { lt: category.position }
            : { gt: category.position },
      },
      orderBy: { position: huong === "len" ? "desc" : "asc" },
      select: { id: true, position: true },
    });

    if (!hangXom) {
      return {
        ok: true,
        message:
          huong === "len" ? "Đã ở đầu danh sách." : "Đã ở cuối danh sách.",
      };
    }

    await prisma.$transaction([
      prisma.category.update({
        where: { id: category.id },
        data: { position: hangXom.position },
      }),
      prisma.category.update({
        where: { id: hangXom.id },
        data: { position: category.position },
      }),
    ]);
  } catch (error) {
    console.error("Đổi thứ tự danh mục thất bại:", error);
    return { ok: false, error: "Không đổi được thứ tự." };
  }

  revalidatePath("/admin/danh-muc");
  revalidatePath("/", "layout");

  return { ok: true, message: "Đã đổi thứ tự." };
}

const chuyenSchema = z.object({
  tuId: z.string().min(1, "Chọn danh mục nguồn"),
  denId: z.string().min(1, "Chọn danh mục đích"),
});

/**
 * Chuyển toàn bộ sản phẩm từ danh mục này sang danh mục khác.
 *
 * Có hàm này thì mới xoá hoặc gộp được danh mục mà không phải sửa tay từng
 * sản phẩm một.
 */
export async function moveProductsAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("danh-muc");

  const parsed = chuyenSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const { tuId, denId } = parsed.data;
  if (tuId === denId) {
    return { ok: false, error: "Hai danh mục phải khác nhau." };
  }

  try {
    const [tu, den] = await Promise.all([
      prisma.category.findUnique({
        where: { id: tuId },
        select: { name: true },
      }),
      prisma.category.findUnique({
        where: { id: denId },
        select: { name: true },
      }),
    ]);

    if (!tu || !den) return { ok: false, error: "Không tìm thấy danh mục." };

    const ketQua = await prisma.product.updateMany({
      where: { categoryId: tuId },
      data: { categoryId: denId },
    });

    if (ketQua.count === 0) {
      return { ok: false, error: `Danh mục "${tu.name}" không có sản phẩm nào.` };
    }

    // Tên danh mục nằm trong chuỗi tìm kiếm nên phải dựng lại
    await capNhatSearchTextToanBo();

    await prisma.adminActivityLog.create({
      data: {
        userId: admin.id,
        action: "MOVE",
        entityType: "Category",
        entityId: tuId,
        description: `Chuyển ${ketQua.count} sản phẩm từ "${tu.name}" sang "${den.name}"`,
      },
    });

    revalidatePath("/admin/danh-muc");
    revalidatePath("/admin/san-pham");
    revalidatePath("/", "layout");

    return {
      ok: true,
      message: `Đã chuyển ${ketQua.count} sản phẩm sang "${den.name}".`,
    };
  } catch (error) {
    console.error("Chuyển sản phẩm giữa danh mục thất bại:", error);
    return { ok: false, error: "Không chuyển được sản phẩm." };
  }
}
