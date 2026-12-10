import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import ProductForm from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";

export default async function NewProductPage() {
  await requireAdmin("san-pham");

  const [categories, brands, productCount] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ position: "asc" }, { name: "asc" }],
      select: { id: true, name: true, parentId: true, isActive: true },
    }),
    prisma.brand.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.product.count(),
  ]);

  return (
    <div>
      <Link
        href="/admin/san-pham"
        className="flex items-center gap-1 text-sm text-muted transition hover:text-brand-500"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Quay lại danh sách
      </Link>

      <h1 className="mt-2 text-xl font-extrabold">Thêm sản phẩm mới</h1>

      <div className="mt-4">
        <ProductForm
          categories={categories}
          brands={brands}
          initial={{
            name: "",
            // Gợi ý sẵn mã SKU tiếp theo để nhân viên không phải tự nghĩ
            sku: `ZK-${String(productCount + 1).padStart(4, "0")}`,
            categoryId: "",
            brandId: "",
            price: "",
            salePrice: "",
            gender: "UNISEX",
            ageGroups: [],
            occasions: [],
            material: "",
            safetyBadges: "",
            careGuide:
              "Giặt tay hoặc giặt máy chế độ nhẹ, nước dưới 30°C. Không dùng thuốc tẩy. Lộn trái khi phơi, tránh nắng gắt.",
            sizeChart: "",
            videoUrl: "",
            variants: [],
            shortDescription: "",
            description: "",
            images: "",
            specs: "",
            status: "ACTIVE",
            isFeatured: false,
          }}
        />
      </div>
    </div>
  );
}
