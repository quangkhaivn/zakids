import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import RichText from "@/components/content/RichText";

export async function generateMetadata(
  props: PageProps<"/goc-cua-me/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  // generateMetadata chạy ngoài cây React nên không được phép ném lỗi
  const post = await prisma.post
    .findFirst({
      where: { slug, type: "BAI_VIET", isPublished: true },
      select: { title: true, excerpt: true, coverImage: true },
    })
    .catch(() => null);

  if (!post) return { title: "Không tìm thấy bài viết" };

  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    openGraph: post.coverImage ? { images: [post.coverImage] } : undefined,
  };
}

export default async function MomCornerPostPage(
  props: PageProps<"/goc-cua-me/[slug]">,
) {
  const { slug } = await props.params;

  const post = await prisma.post.findFirst({
    where: { slug, type: "BAI_VIET", isPublished: true },
    select: {
      id: true,
      title: true,
      excerpt: true,
      content: true,
      coverImage: true,
      tags: true,
      publishedAt: true,
      author: { select: { name: true } },
    },
  });

  if (!post) notFound();

  // Đếm lượt xem. Hỏng thì thôi, không để ảnh hưởng tới việc đọc bài.
  await prisma.post
    .update({ where: { id: post.id }, data: { viewCount: { increment: 1 } } })
    .catch(() => null);

  const lienQuan = await prisma.post.findMany({
    where: { type: "BAI_VIET", isPublished: true, id: { not: post.id } },
    orderBy: { publishedAt: "desc" },
    take: 4,
    select: { id: true, title: true, slug: true, publishedAt: true },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-5">
      <Link
        href="/goc-cua-me"
        className="flex items-center gap-1 text-sm text-muted transition hover:text-brand-500"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Tất cả bài viết
      </Link>

      <article className="mt-3 rounded-2xl border border-line bg-white p-5 sm:p-7">
        <h1 className="text-xl font-extrabold sm:text-2xl">{post.title}</h1>

        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
          {post.publishedAt && (
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden />
              {formatDate(post.publishedAt)}
            </span>
          )}
          {post.author && <span>{post.author.name}</span>}
        </div>

        {post.coverImage && (
          <div className="relative mt-4 aspect-16/9 overflow-hidden rounded-lg bg-surface">
            <Image
              src={post.coverImage}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        )}

        {post.excerpt && (
          <p className="mt-4 border-l-2 border-brand-500 pl-3 text-sm font-medium">
            {post.excerpt}
          </p>
        )}

        <div className="mt-4">
          <RichText content={post.content} />
        </div>

        {post.tags.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-1.5 border-t border-line pt-4">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-surface px-2.5 py-1 text-xs text-muted"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </article>

      {lienQuan.length > 0 && (
        <section className="mt-5">
          <h2 className="text-sm font-extrabold">Bài viết khác</h2>
          <div className="mt-2 divide-y divide-line rounded-xl border border-line bg-white">
            {lienQuan.map((item) => (
              <Link
                key={item.id}
                href={`/goc-cua-me/${item.slug}`}
                className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-surface"
              >
                <span className="text-sm font-medium">{item.title}</span>
                {item.publishedAt && (
                  <span className="shrink-0 text-xs text-muted">
                    {formatDate(item.publishedAt)}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
