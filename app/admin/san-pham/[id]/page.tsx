import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import ProductForm from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { sizeChartToText } from "@/lib/kids";

export default async function EditProductPage(
  props: PageProps<"/admin/san-pham/[id]">,
) {
  await requireAdmin("san-pham");

  const { id } = await props.params;

  const [product, categories, brands] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: { variants: { orderBy: { position: "asc" } } },
    }),
    prisma.category.findMany({
      orderBy: [{ position: "asc" }, { name: "asc" }],
      select: { id: true, name: true, parentId: true, isActive: true },
    }),
    prisma.brand.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!product) notFound();

  const specs = (product.specs ?? {}) as Record<string, string>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin/san-pham"
          className="flex items-center gap-1 text-sm text-muted transition hover:text-brand-500"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Quay lại danh sách
        </Link>

        <Link
          href={`/san-pham/${product.slug}`}
          target="_blank"
          className="flex items-center gap-1 text-sm font-semibold text-brand-500 hover:underline"
        >
          Xem trên website
          <ExternalLink className="size-3.5" aria-hidden />
        </Link>
      </div>

      <h1 className="mt-2 line-clamp-1 text-xl font-extrabold">
        {product.name}
      </h1>

      <div className="mt-4">
        <ProductForm
          categories={categories}
          brands={brands}
          initial={{
            id: product.id,
            name: product.name,
            sku: product.sku,
            categoryId: product.categoryId,
            brandId: product.brandId ?? "",
            price: String(product.price),
            salePrice: product.salePrice ? String(product.salePrice) : "",
            gender: product.gender,
            ageGroups: product.ageGroups,
            occasions: product.occasions,
            material: product.material ?? "",
            safetyBadges: product.safetyBadges.join("\n"),
            careGuide: product.careGuide ?? "",
            sizeChart: sizeChartToText(product.sizeChart),
            videoUrl: product.videoUrl ?? "",
            variants: product.variants.map((variant) => ({
              size: variant.size,
              color: variant.color,
              stock: String(variant.stock),
            })),
            shortDescription: product.shortDescription ?? "",
            description: product.description ?? "",
            images: product.images.join("\n"),
            specs: Object.entries(specs)
              .map(([key, value]) => `${key}: ${value}`)
              .join("\n"),
            status: product.status,
            isFeatured: product.isFeatured,
          }}
        />
      </div>
    </div>
  );
}
