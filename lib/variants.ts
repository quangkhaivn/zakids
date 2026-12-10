import "server-only";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { sortSizes, variantLabel } from "@/lib/kids";
import type { Prisma } from "@/lib/generated/prisma/client";

export type VariantInput = { size: string; color: string; stock: number };

/** Mã SKU của biến thể: ZK-0001-90-HONG */
export function variantSku(productSku: string, size: string, color: string): string {
  const colorPart = color ? `-${slugify(color).replace(/-/g, "").toUpperCase().slice(0, 8)}` : "";
  return `${productSku}-${size}${colorPart}`;
}

/** Gộp các dòng trùng size + màu, bỏ dòng thiếu size, sắp theo thứ tự size. */
export function normaliseVariants(rows: VariantInput[]): VariantInput[] {
  const merged = new Map<string, VariantInput>();
  for (const row of rows) {
    const size = row.size.trim();
    const color = row.color.trim();
    if (!size) continue;
    const key = `${size}|${color.toLowerCase()}`;
    const stock = Math.max(0, Math.floor(Number(row.stock) || 0));
    const existing = merged.get(key);
    if (existing) existing.stock += stock;
    else merged.set(key, { size, color, stock });
  }

  const order = sortSizes([...merged.values()].map((row) => row.size));
  return [...merged.values()].sort(
    (a, b) =>
      order.indexOf(a.size) - order.indexOf(b.size) ||
      a.color.localeCompare(b.color, "vi"),
  );
}

/**
 * Ghi danh sách size/màu của một sản phẩm, đồng bộ tồn kho và sổ kho.
 *
 * - Biến thể mới: tạo, ghi sổ tồn ban đầu.
 * - Biến thể đổi số lượng: cập nhật, ghi sổ điều chỉnh.
 * - Biến thể bị bỏ khỏi danh sách: xoá nếu chưa từng bán; đã bán thì giữ lại
 *   với tồn 0 để lịch sử đơn hàng vẫn chỉ đúng size khách đã mua.
 *
 * Trả về tổng tồn kho mới để ghi vào Product.stock.
 */
export async function syncVariants(
  tx: Prisma.TransactionClient,
  input: {
    productId: string;
    productSku: string;
    variants: VariantInput[];
    userId?: string;
    note?: string;
  },
): Promise<number> {
  const wanted = normaliseVariants(input.variants);
  const existing = await tx.productVariant.findMany({
    where: { productId: input.productId },
    include: { _count: { select: { orderItems: true } } },
  });

  const keyOf = (size: string, color: string) => `${size}|${color.toLowerCase()}`;
  const existingByKey = new Map(existing.map((v) => [keyOf(v.size, v.color), v]));
  const wantedKeys = new Set(wanted.map((v) => keyOf(v.size, v.color)));

  let total = 0;
  for (const [position, row] of wanted.entries()) {
    const current = existingByKey.get(keyOf(row.size, row.color));
    total += row.stock;

    if (current) {
      await tx.productVariant.update({
        where: { id: current.id },
        data: {
          stock: row.stock,
          position,
          sku: variantSku(input.productSku, row.size, row.color),
        },
      });
      if (current.stock !== row.stock) {
        await tx.stockMovement.create({
          data: {
            productId: input.productId,
            type: "ADJUSTMENT",
            quantity: row.stock - current.stock,
            stockAfter: row.stock,
            variantLabel: variantLabel(row.size, row.color),
            note: input.note ?? "Điều chỉnh thủ công từ trang quản trị",
            userId: input.userId,
          },
        });
      }
    } else {
      await tx.productVariant.create({
        data: {
          productId: input.productId,
          size: row.size,
          color: row.color,
          stock: row.stock,
          position,
          sku: variantSku(input.productSku, row.size, row.color),
        },
      });
      if (row.stock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: input.productId,
            type: "ADJUSTMENT",
            quantity: row.stock,
            stockAfter: row.stock,
            variantLabel: variantLabel(row.size, row.color),
            note: input.note ?? "Tồn kho ban đầu khi thêm size",
            userId: input.userId,
          },
        });
      }
    }
  }

  for (const variant of existing) {
    if (wantedKeys.has(keyOf(variant.size, variant.color))) continue;
    if (variant._count.orderItems > 0) {
      await tx.productVariant.update({
        where: { id: variant.id },
        data: { stock: 0, position: 999 },
      });
    } else {
      await tx.productVariant.delete({ where: { id: variant.id } });
    }
    if (variant.stock > 0) {
      await tx.stockMovement.create({
        data: {
          productId: input.productId,
          type: "ADJUSTMENT",
          quantity: -variant.stock,
          stockAfter: 0,
          variantLabel: variantLabel(variant.size, variant.color),
          note: "Bỏ size khỏi sản phẩm",
          userId: input.userId,
        },
      });
    }
  }

  return total;
}

/** Tính lại Product.stock từ tổng tồn các biến thể. */
export async function recomputeProductStock(
  tx: Prisma.TransactionClient | typeof prisma,
  productId: string,
): Promise<number> {
  const sum = await tx.productVariant.aggregate({
    where: { productId },
    _sum: { stock: true },
  });
  const stock = sum._sum.stock ?? 0;
  await tx.product.update({ where: { id: productId }, data: { stock } });
  return stock;
}
