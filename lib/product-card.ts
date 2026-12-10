import type { Prisma } from "@/lib/generated/prisma/client";

/**
 * Những cột thẻ sản phẩm cần. Dùng chung ở mọi danh sách để thẻ nào cũng hiện
 * giống nhau: ảnh, giá, các size còn hàng.
 */
export const PRODUCT_CARD_SELECT = {
  id: true,
  name: true,
  slug: true,
  price: true,
  salePrice: true,
  images: true,
  stock: true,
  soldCount: true,
  gender: true,
  createdAt: true,
  variants: {
    where: { stock: { gt: 0 } },
    select: { size: true, color: true },
  },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{
  select: typeof PRODUCT_CARD_SELECT;
}>;
