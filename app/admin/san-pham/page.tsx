import Link from "next/link";
import Image from "next/image";
import { Plus, Search, FileSpreadsheet, FolderTree } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import DeleteProductButton from "@/components/admin/DeleteProductButton";
import { requireAdmin } from "@/lib/auth";

const PAGE_SIZE = 20;

export default async function AdminProductsPage(
  props: PageProps<"/admin/san-pham">,
) {
  await requireAdmin("san-pham");

  const searchParams = await props.searchParams;
  const keyword = typeof searchParams.q === "string" ? searchParams.q.trim() : "";
  const danhMuc =
    typeof searchParams["danh-muc"] === "string"
      ? searchParams["danh-muc"]
      : "";
  const page = Math.max(1, Number(searchParams.trang) || 1);

  const where = {
    ...(keyword
      ? {
          OR: [
            { name: { contains: keyword, mode: "insensitive" as const } },
            { sku: { contains: keyword, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(danhMuc ? { category: { slug: danhMuc } } : {}),
  };

  const [products, total, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        category: { select: { name: true, slug: true } },
        brand: { select: { name: true } },
        variants: {
          where: { stock: 0 },
          select: { size: true },
          orderBy: { position: "asc" },
        },
      },
    }),
    prisma.product.count({ where }),
    // Kèm số sản phẩm mỗi danh mục để nhân viên thấy ngay chỗ nào đang trống
    prisma.category.findMany({
      orderBy: [{ position: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        parentId: true,
        _count: { select: { products: true } },
      },
    }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const danhMucDangLoc = categories.find((item) => item.slug === danhMuc);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">Sản phẩm</h1>
          <p className="text-sm text-muted">
            {danhMucDangLoc
              ? `${total} sản phẩm trong danh mục "${danhMucDangLoc.name}"`
              : `${total} sản phẩm trong hệ thống`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/danh-muc"
            className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-brand-500"
          >
            <FolderTree className="size-4" aria-hidden />
            Quản lý danh mục
          </Link>

          <Link
            href="/admin/san-pham/nhap-excel"
            className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-brand-500"
          >
            <FileSpreadsheet className="size-4" aria-hidden />
            Nhập từ Excel
          </Link>

          <Link
            href="/admin/san-pham/moi"
            className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600"
          >
            <Plus className="size-4" aria-hidden />
            Thêm sản phẩm
          </Link>
        </div>
      </div>

      <form className="mt-4 flex flex-wrap gap-2" action="/admin/san-pham">
        <div className="relative min-w-56 flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            name="q"
            defaultValue={keyword}
            placeholder="Tìm theo tên hoặc mã SKU..."
            className="w-full rounded-lg border border-line bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500"
          />
        </div>

        <select
          name="danh-muc"
          defaultValue={danhMuc}
          aria-label="Lọc theo danh mục"
          className="rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((item) => (
            <option key={item.id} value={item.slug}>
              {item.parentId ? "— " : ""}
              {item.name} ({item._count.products})
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-brand-500"
        >
          Lọc
        </button>

        {(keyword || danhMuc) && (
          <Link
            href="/admin/san-pham"
            className="flex items-center rounded-lg px-3 py-2.5 text-sm font-semibold text-accent-600 hover:underline"
          >
            Xoá lọc
          </Link>
        )}
      </form>

      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-3xl text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="px-4 py-2.5 font-medium">Sản phẩm</th>
              <th className="px-4 py-2.5 font-medium">Danh mục</th>
              <th className="px-4 py-2.5 text-right font-medium">Giá bán</th>
              <th className="px-4 py-2.5 text-center font-medium">Tồn kho</th>
              <th className="px-4 py-2.5 text-center font-medium">Trạng thái</th>
              <th className="px-4 py-2.5 text-right font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-surface">
                      <Image
                        src={product.images[0] ?? "/products/placeholder.svg"}
                        alt=""
                        fill
                        sizes="44px"
                        className="object-contain p-1"
                      />
                    </span>
                    <span className="min-w-0">
                      <Link
                        href={`/admin/san-pham/${product.id}`}
                        className="line-clamp-2 font-medium hover:text-brand-500"
                      >
                        {product.name}
                      </Link>
                      <span className="block text-xs text-muted">
                        {product.sku}
                        {product.brand ? ` · ${product.brand.name}` : ""}
                      </span>
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">
                  <Link
                    href={`/admin/san-pham?danh-muc=${product.category.slug}`}
                    className="rounded-full bg-surface px-2.5 py-1 font-medium transition hover:bg-brand-50 hover:text-brand-500"
                  >
                    {product.category.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="font-semibold">
                    {formatPrice(product.salePrice ?? product.price)}
                  </span>
                  {product.salePrice && (
                    <span className="block text-xs text-muted line-through">
                      {formatPrice(product.price)}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      product.stock === 0
                        ? "bg-red-100 text-red-700"
                        : product.stock <= 5
                          ? "bg-amber-100 text-amber-800"
                          : "bg-green-100 text-green-700"
                    }`}
                  >
                    {product.stock}
                  </span>
                  {product.variants.length > 0 && product.stock > 0 && (
                    <span className="mt-1 block text-[11px] text-red-600">
                      Hết size{" "}
                      {[...new Set(product.variants.map((v) => v.size))].join(", ")}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-center text-xs">
                  {product.status === "ACTIVE" ? (
                    <span className="text-green-600">Đang bán</span>
                  ) : (
                    <span className="text-muted">Đã ẩn</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`/admin/san-pham/${product.id}`}
                      className="text-xs font-semibold text-brand-500 hover:underline"
                    >
                      Sửa
                    </Link>
                    <DeleteProductButton
                      productId={product.id}
                      productName={product.name}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {products.length === 0 && (
          <p className="p-8 text-center text-sm text-muted">
            Không tìm thấy sản phẩm nào.
          </p>
        )}
      </div>

      {totalPages > 1 && (
        <nav className="mt-4 flex justify-center gap-1.5">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(
            (pageNumber) => (
              <Link
                key={pageNumber}
                href={`/admin/san-pham?${new URLSearchParams({
                  ...(keyword ? { q: keyword } : {}),
                  ...(danhMuc ? { "danh-muc": danhMuc } : {}),
                  ...(pageNumber > 1 ? { trang: String(pageNumber) } : {}),
                }).toString()}`}
                className={`grid size-9 place-items-center rounded-lg border text-sm font-semibold transition ${
                  pageNumber === page
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-line bg-white hover:border-brand-500"
                }`}
              >
                {pageNumber}
              </Link>
            ),
          )}
        </nav>
      )}
    </div>
  );
}
