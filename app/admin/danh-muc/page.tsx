import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import CategoryManager from "@/components/admin/CategoryManager";

export default async function AdminCategoriesPage() {
  await requireAdmin("danh-muc");

  const categories = await prisma.category.findMany({
    // Danh mục gốc trước, trong mỗi cấp thì theo thứ tự nhân viên đã sắp
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      icon: true,
      position: true,
      isActive: true,
      parentId: true,
      _count: { select: { products: true, children: true } },
    },
  });

  const tongSanPham = categories.reduce(
    (sum, item) => sum + item._count.products,
    0,
  );
  const dangAn = categories.filter((item) => !item.isActive).length;

  return (
    <div>
      <h1 className="text-xl font-extrabold">Danh mục sản phẩm</h1>
      <p className="mb-4 text-sm text-muted">
        {categories.length} danh mục · {tongSanPham} sản phẩm
        {dangAn > 0 && ` · ${dangAn} danh mục đang ẩn`}
      </p>

      <CategoryManager
        categories={categories.map((item) => ({
          id: item.id,
          name: item.name,
          slug: item.slug,
          description: item.description,
          icon: item.icon,
          position: item.position,
          isActive: item.isActive,
          parentId: item.parentId,
          soSanPham: item._count.products,
          soDanhMucCon: item._count.children,
        }))}
      />
    </div>
  );
}
