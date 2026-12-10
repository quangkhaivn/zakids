import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import CatalogView from "@/components/catalog/CatalogView";
import { parseCatalogParams } from "@/lib/catalog";
import { getSettings, zaloHref } from "@/lib/settings";

export async function generateMetadata(
  props: PageProps<"/danh-muc/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  // Lỗi ném ra từ generateMetadata nằm ngoài cây React nên không trang lỗi nào
  // bắt được; bắt lại để app/error.tsx còn hiện thông báo tử tế.
  const category = await prisma.category
    .findUnique({ where: { slug }, select: { name: true, description: true } })
    .catch(() => null);

  if (!category) return { title: "Không tìm thấy danh mục" };

  return {
    title: category.name,
    description: category.description ?? undefined,
    alternates: { canonical: `/danh-muc/${slug}` },
  };
}

export default async function CategoryPage(props: PageProps<"/danh-muc/[slug]">) {
  const { slug } = await props.params;
  const filters = parseCatalogParams(await props.searchParams);

  const category = await prisma.category.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      description: true,
      isActive: true,
      parent: { select: { name: true, slug: true } },
      children: { where: { isActive: true }, select: { id: true } },
    },
  });

  if (!category || !category.isActive) notFound();

  const settings = await getSettings();
  // Danh mục cha gồm luôn hàng của các danh mục con
  const categoryIds = [category.id, ...category.children.map((item) => item.id)];

  return (
    <CatalogView
      basePath={`/danh-muc/${slug}`}
      filters={filters}
      base={{ categoryId: { in: categoryIds } }}
      title={category.name}
      description={category.description}
      crumbs={[
        { label: "Danh mục", href: "/danh-muc" },
        ...(category.parent
          ? [{ label: category.parent.name, href: `/danh-muc/${category.parent.slug}` }]
          : []),
        { label: category.name },
      ]}
      zaloLink={settings.zalo ? zaloHref(settings.zalo) : null}
    />
  );
}
