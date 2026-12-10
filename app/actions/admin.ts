"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { generateProductDescription } from "@/lib/ai";
import { capNhatSearchText } from "@/lib/product-search";
import { guiEmailCapNhatDon } from "@/lib/order-email";
import { syncVariants, normaliseVariants, type VariantInput } from "@/lib/variants";
import { parseSizeChart, variantLabel } from "@/lib/kids";
import { Prisma } from "@/lib/generated/prisma/client";

export type ActionResult =
  | { ok: true; message: string; id?: string }
  | { ok: false; error: string };

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(3, "Tên sản phẩm quá ngắn"),
  sku: z.string().trim().min(1, "Vui lòng nhập mã SKU"),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục"),
  brandId: z.string().optional(),
  price: z.coerce.number().int().positive("Giá bán phải lớn hơn 0"),
  salePrice: z.coerce.number().int().nonnegative().optional(),
  gender: z.enum(["BE_TRAI", "BE_GAI", "UNISEX"]),
  material: z.string().trim().max(100).optional(),
  safetyBadges: z.string().optional(),
  careGuide: z.string().trim().max(2000).optional(),
  sizeChart: z.string().optional(),
  videoUrl: z
    .string()
    .trim()
    .refine((value) => !value || /^(https?:\/\/|\/)/.test(value), "Link video phải bắt đầu bằng https:// hoặc /")
    .optional(),
  shortDescription: z.string().trim().max(500).optional(),
  description: z.string().trim().optional(),
  images: z.string().optional(),
  specs: z.string().optional(),
  variants: z.string().optional(),
  status: z.enum(["ACTIVE", "HIDDEN"]),
  isFeatured: z.union([z.literal("on"), z.literal("")]).optional(),
});

const variantsSchema = z.array(
  z.object({
    size: z.string().trim().max(20),
    color: z.string().trim().max(40),
    stock: z.coerce.number().int().nonnegative("Tồn kho từng size không được âm"),
  }),
);

/** Ô nhập thông số dạng "Chất liệu: Cotton 100%" mỗi dòng một cặp. */
function parseSpecs(raw: string | undefined): Record<string, string> {
  if (!raw?.trim()) return {};

  const specs: Record<string, string> = {};
  for (const line of raw.split("\n")) {
    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) continue;

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    if (key && value) specs[key] = value;
  }
  return specs;
}

function parseLines(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Ghi lại thao tác quan trọng để đối soát nội bộ; lỗi ghi log không được làm hỏng thao tác chính. */
async function writeActivityLog(input: {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  description: string;
}) {
  try {
    await prisma.adminActivityLog.create({ data: input });
  } catch (error) {
    console.error("Không ghi được nhật ký quản trị:", error);
  }
}

export async function saveProductAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin("san-pham");

  // Nhóm tuổi và dịp là ô tick nhiều lựa chọn nên phải đọc bằng getAll
  const ageGroups = formData.getAll("ageGroups").map(String).filter(Boolean);
  const occasions = formData.getAll("occasions").map(String).filter(Boolean);
  formData.delete("ageGroups");
  formData.delete("occasions");

  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const data = parsed.data;
  const salePrice =
    data.salePrice && data.salePrice > 0 ? data.salePrice : null;

  if (salePrice && salePrice >= data.price) {
    return { ok: false, error: "Giá khuyến mãi phải nhỏ hơn giá gốc." };
  }

  if (ageGroups.length === 0) {
    return { ok: false, error: "Chọn ít nhất một nhóm tuổi để bố mẹ lọc ra sản phẩm." };
  }

  let variantRows: VariantInput[];
  try {
    const result = variantsSchema.safeParse(JSON.parse(data.variants || "[]"));
    if (!result.success) {
      return { ok: false, error: result.error.issues[0].message };
    }
    variantRows = normaliseVariants(result.data);
  } catch {
    return { ok: false, error: "Danh sách size không đọc được, bạn tải lại trang rồi thử lại." };
  }

  if (variantRows.length === 0) {
    return { ok: false, error: "Sản phẩm cần ít nhất một size." };
  }

  const sizeChartText = data.sizeChart?.trim() ?? "";
  const sizeChart = sizeChartText ? parseSizeChart(sizeChartText) : null;
  if (sizeChartText && !sizeChart) {
    return {
      ok: false,
      error: "Bảng size cần ít nhất 2 dòng: dòng tiêu đề và một dòng số đo.",
    };
  }

  const payload = {
    name: data.name,
    sku: data.sku,
    categoryId: data.categoryId,
    brandId: data.brandId || null,
    price: data.price,
    salePrice,
    gender: data.gender,
    ageGroups,
    occasions,
    material: data.material || null,
    safetyBadges: parseLines(data.safetyBadges),
    careGuide: data.careGuide || null,
    sizeChart: sizeChart ?? Prisma.DbNull,
    videoUrl: data.videoUrl || null,
    shortDescription: data.shortDescription || null,
    description: data.description || null,
    images: parseLines(data.images),
    specs: parseSpecs(data.specs),
    status: data.status,
    isFeatured: data.isFeatured === "on",
  };

  try {
    if (data.id) {
      const productId = data.id;
      const before = await prisma.product.findUnique({
        where: { id: productId },
        select: { price: true, salePrice: true },
      });

      const updated = await prisma.$transaction(async (tx) => {
        const product = await tx.product.update({
          where: { id: productId },
          data: payload,
        });
        const stock = await syncVariants(tx, {
          productId,
          productSku: product.sku,
          variants: variantRows,
          userId: admin.id,
        });
        await tx.product.update({ where: { id: productId }, data: { stock } });
        return product;
      });

      // Đổi giá thì lưu lại mốc cũ để sau này đối chiếu khi khách thắc mắc
      if (
        before &&
        (before.price !== payload.price || before.salePrice !== salePrice)
      ) {
        await prisma.priceHistory.create({
          data: {
            productId: updated.id,
            oldPrice: before.price,
            newPrice: payload.price,
            oldSalePrice: before.salePrice,
            newSalePrice: salePrice,
            reason: "Cập nhật từ trang quản trị",
            changedById: admin.id,
          },
        });
      }

      await capNhatSearchText(updated.id);

      await writeActivityLog({
        userId: admin.id,
        action: "UPDATE",
        entityType: "Product",
        entityId: updated.id,
        description: `Cập nhật sản phẩm ${updated.name}`,
      });
    } else {
      const created = await prisma.$transaction(async (tx) => {
        const product = await tx.product.create({
          data: { ...payload, slug: await taoSlugKhongTrung(data.name) },
        });
        const stock = await syncVariants(tx, {
          productId: product.id,
          productSku: product.sku,
          variants: variantRows,
          userId: admin.id,
          note: "Tồn kho ban đầu khi thêm sản phẩm",
        });
        await tx.product.update({ where: { id: product.id }, data: { stock } });
        return product;
      });

      await capNhatSearchText(created.id);

      await writeActivityLog({
        userId: admin.id,
        action: "CREATE",
        entityType: "Product",
        entityId: created.id,
        description: `Thêm sản phẩm ${created.name}`,
      });
    }
  } catch (error) {
    console.error("Lưu sản phẩm thất bại:", error);
    return {
      ok: false,
      error:
        "Không lưu được sản phẩm. Kiểm tra lại mã SKU — mã này phải là duy nhất.",
    };
  }

  revalidatePath("/admin/san-pham");
  revalidatePath("/");

  return {
    ok: true,
    message: data.id ? "Đã cập nhật sản phẩm." : "Đã thêm sản phẩm mới.",
  };
}

/** Hai mẫu trùng tên (khác màu, khác mùa) vẫn phải có đường dẫn riêng. */
async function taoSlugKhongTrung(name: string): Promise<string> {
  const base = slugify(name) || "san-pham";
  let slug = base;
  for (let i = 2; await prisma.product.findUnique({ where: { slug }, select: { id: true } }); i++) {
    slug = `${base}-${i}`;
  }
  return slug;
}

export async function deleteProductAction(
  productId: string,
): Promise<ActionResult> {
  await requireAdmin("san-pham");

  try {
    // Sản phẩm đã từng bán thì chỉ ẩn đi để lịch sử đơn hàng không bị hỏng
    const orderCount = await prisma.orderItem.count({ where: { productId } });

    if (orderCount > 0) {
      await prisma.product.update({
        where: { id: productId },
        data: { status: "HIDDEN" },
      });
      revalidatePath("/admin/san-pham");
      return {
        ok: true,
        message:
          "Sản phẩm đã có trong đơn hàng nên được chuyển sang trạng thái ẩn thay vì xoá.",
      };
    }

    await prisma.product.delete({ where: { id: productId } });
  } catch (error) {
    console.error("Xoá sản phẩm thất bại:", error);
    return { ok: false, error: "Không xoá được sản phẩm." };
  }

  revalidatePath("/admin/san-pham");
  revalidatePath("/");
  return { ok: true, message: "Đã xoá sản phẩm." };
}

const statusSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PACKING",
    "SHIPPING",
    "COMPLETED",
    "CANCELLED",
  ]),
});

class DonDaHuyError extends Error {}

export async function updateOrderStatusAction(
  orderId: string,
  status: string,
): Promise<ActionResult> {
  const admin = await requireAdmin("don-hang");

  const parsed = statusSchema.safeParse({ orderId, status });
  if (!parsed.success) {
    return { ok: false, error: "Trạng thái không hợp lệ." };
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const before = await tx.order.findUniqueOrThrow({
        where: { id: parsed.data.orderId },
        select: {
          status: true,
          paidAt: true,
          completedAt: true,
          items: { select: { productId: true, variantId: true, quantity: true, size: true, color: true } },
        },
      });

      // Hàng của đơn huỷ đã nhập lại kho; mở lại đơn sẽ bán một chiếc áo hai lần
      if (before.status === "CANCELLED" && parsed.data.status !== "CANCELLED") {
        throw new DonDaHuyError();
      }

      const order = await tx.order.update({
        where: { id: parsed.data.orderId },
        data: {
          status: parsed.data.status,
          // Đơn hoàn tất coi như đã thu tiền với hình thức COD
          ...(parsed.data.status === "COMPLETED"
            ? {
                paymentStatus: "PAID" as const,
                paidAt: before.paidAt ?? new Date(),
                completedAt: before.completedAt ?? new Date(),
              }
            : {}),
        },
        select: { id: true, code: true },
      });

      // Huỷ đơn thì trả hàng về đúng size trong kho, nếu không size đó sẽ báo
      // hết hàng mãi dù áo vẫn nằm trên kệ
      if (parsed.data.status === "CANCELLED" && before.status !== "CANCELLED") {
        for (const item of before.items) {
          if (!item.productId) continue;
          if (item.variantId) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          }
          const product = await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { increment: item.quantity },
              soldCount: { decrement: item.quantity },
            },
            select: { stock: true },
          });
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              type: "RETURN",
              quantity: item.quantity,
              stockAfter: product.stock,
              variantLabel: variantLabel(item.size, item.color) || null,
              orderId: order.id,
              note: `Huỷ đơn ${order.code}, nhập lại kho`,
              userId: admin.id,
            },
          });
        }
      }

      return order;
    });

    await writeActivityLog({
      userId: admin.id,
      action: "UPDATE_STATUS",
      entityType: "Order",
      entityId: updated.id,
      description: `Chuyển đơn ${updated.code} sang trạng thái ${parsed.data.status}`,
    });

    // Báo khách biết đơn đã chuyển bước. Hàm tự nuốt lỗi, gửi hỏng thì trạng
    // thái đơn vẫn đã lưu xong.
    await guiEmailCapNhatDon(updated.code);
  } catch (error) {
    if (error instanceof DonDaHuyError) {
      return {
        ok: false,
        error: "Đơn đã huỷ và hàng đã nhập lại kho, không mở lại được. Bạn tạo đơn mới cho khách nhé.",
      };
    }
    console.error("Cập nhật trạng thái thất bại:", error);
    return { ok: false, error: "Không cập nhật được trạng thái đơn." };
  }

  revalidatePath("/admin/don-hang");
  return { ok: true, message: "Đã cập nhật trạng thái đơn hàng." };
}

const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "Mã giảm giá phải có ít nhất 3 ký tự")
    .regex(/^[A-Z0-9]+$/, "Mã chỉ gồm chữ in hoa và số"),
  description: z.string().trim().max(200).optional(),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.coerce.number().int().positive("Giá trị giảm phải lớn hơn 0"),
  minOrder: z.coerce.number().int().nonnegative().default(0),
  maxDiscount: z.coerce.number().int().nonnegative().optional(),
  usageLimit: z.coerce.number().int().nonnegative().optional(),
});

export async function createCouponAction(
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin("khuyen-mai");

  const parsed = couponSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const data = parsed.data;

  if (data.type === "PERCENT" && data.value > 100) {
    return { ok: false, error: "Giảm theo phần trăm không thể vượt quá 100." };
  }

  try {
    await prisma.coupon.create({
      data: {
        code: data.code,
        description: data.description || null,
        type: data.type,
        value: data.value,
        minOrder: data.minOrder,
        maxDiscount: data.maxDiscount && data.maxDiscount > 0 ? data.maxDiscount : null,
        usageLimit: data.usageLimit && data.usageLimit > 0 ? data.usageLimit : null,
      },
    });
  } catch (error) {
    console.error("Tạo mã giảm giá thất bại:", error);
    return { ok: false, error: "Mã này đã tồn tại. Bạn chọn mã khác nhé." };
  }

  revalidatePath("/admin/khuyen-mai");
  return { ok: true, message: `Đã tạo mã ${data.code}.` };
}

export async function toggleCouponAction(
  couponId: string,
): Promise<ActionResult> {
  await requireAdmin("khuyen-mai");

  const coupon = await prisma.coupon.findUnique({ where: { id: couponId } });
  if (!coupon) return { ok: false, error: "Không tìm thấy mã giảm giá." };

  await prisma.coupon.update({
    where: { id: couponId },
    data: { isActive: !coupon.isActive },
  });

  revalidatePath("/admin/khuyen-mai");
  return {
    ok: true,
    message: coupon.isActive ? "Đã tạm dừng mã." : "Đã kích hoạt lại mã.",
  };
}

/** Nút "Viết mô tả bằng AI" trong form sản phẩm. */
export async function generateDescriptionAction(
  name: string,
  categoryId: string,
  brandId: string | null,
  specsRaw: string,
  price: number,
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  await requireAdmin("san-pham");

  if (!name.trim()) {
    return { ok: false, error: "Bạn cần nhập tên sản phẩm trước." };
  }

  const [category, brand] = await Promise.all([
    prisma.category.findUnique({
      where: { id: categoryId },
      select: { name: true },
    }),
    brandId
      ? prisma.brand.findUnique({
          where: { id: brandId },
          select: { name: true },
        })
      : null,
  ]);

  if (!category) {
    return { ok: false, error: "Bạn cần chọn danh mục trước." };
  }

  const { text, usedAi } = await generateProductDescription({
    name,
    categoryName: category.name,
    brandName: brand?.name ?? null,
    specs: parseSpecs(specsRaw),
    price,
  });

  if (!usedAi) {
    return {
      ok: false,
      error:
        "Chưa cấu hình ANTHROPIC_API_KEY trong file .env nên không dùng được tính năng này.",
    };
  }

  if (!text) {
    return { ok: false, error: "AI chưa tạo được mô tả. Bạn thử lại nhé." };
  }

  return { ok: true, text };
}
