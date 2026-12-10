import { prisma } from "@/lib/prisma";
import { buildProductSearchText } from "@/lib/text";
import { AGE_GROUPS, GENDERS, OCCASIONS } from "@/lib/kids";

const SELECT = {
  id: true,
  name: true,
  sku: true,
  shortDescription: true,
  specs: true,
  gender: true,
  ageGroups: true,
  occasions: true,
  material: true,
  brand: { select: { name: true } },
  category: { select: { name: true } },
  variants: { select: { color: true } },
} as const;

type SanPhamTim = {
  name: string;
  sku: string;
  shortDescription: string | null;
  specs: unknown;
  gender: string;
  ageGroups: string[];
  occasions: string[];
  material: string | null;
  brand: { name: string } | null;
  category: { name: string };
  variants: { color: string }[];
};

/**
 * Ghép mọi thứ khách có thể gõ: "đồ bộ bé gái 2 tuổi cotton hồng" phải ra
 * đúng sản phẩm dù khách gõ có dấu hay không.
 */
function ghepSearchText(product: SanPhamTim): string {
  const gioiTinh = GENDERS.find((item) => item.code === product.gender);
  const extra = [
    gioiTinh?.code === "UNISEX" ? "be trai be gai unisex" : (gioiTinh?.label ?? ""),
    ...product.ageGroups.map(
      (code) => AGE_GROUPS.find((item) => item.code === code)?.label ?? "",
    ),
    ...product.occasions.map(
      (code) => OCCASIONS.find((item) => item.code === code)?.label ?? "",
    ),
    product.material ?? "",
    ...new Set(product.variants.map((item) => item.color)),
  ];

  return buildProductSearchText({
    name: product.name,
    sku: product.sku,
    shortDescription: product.shortDescription,
    brandName: product.brand?.name,
    categoryName: product.category.name,
    specs: product.specs,
    extra,
  });
}

/**
 * Dựng lại cột searchText cho một sản phẩm.
 *
 * Gọi sau mỗi lần thêm hoặc sửa sản phẩm. Tách thành hàm riêng thay vì tính
 * ngay trong form, vì searchText cần cả tên hãng và tên danh mục — hai thứ mà
 * form chỉ gửi lên id.
 */
export async function capNhatSearchText(productId: string): Promise<void> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: SELECT,
  });

  if (!product) return;

  await prisma.product.update({
    where: { id: productId },
    data: { searchText: ghepSearchText(product) },
  });
}

/**
 * Dựng lại searchText cho toàn bộ sản phẩm.
 *
 * Dùng sau khi nhập hàng loạt từ Excel, hoặc khi đổi cách ghép chuỗi tìm kiếm.
 */
export async function capNhatSearchTextToanBo(): Promise<number> {
  const products = await prisma.product.findMany({ select: SELECT });

  for (const product of products) {
    await prisma.product.update({
      where: { id: product.id },
      data: { searchText: ghepSearchText(product) },
    });
  }

  return products.length;
}
