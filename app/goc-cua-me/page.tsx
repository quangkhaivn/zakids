import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { Newspaper, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Góc của mẹ",
  description:
    "Mẹo chọn size, chọn vải, giặt đồ và chăm bé từ Zakids — viết cho bố mẹ bận rộn.",
};

export default async function MomCornerPage() {
  const posts = await prisma.post.findMany({
    where: { type: "BAI_VIET", isPublished: true },
    orderBy: { publishedAt: "desc" },
    take: 30,
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      coverImage: true,
      tags: true,
      publishedAt: true,
    },
  });

  const [noiBat, ...conLai] = posts;

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      <h1 className="text-2xl font-extrabold">Góc của mẹ 💛</h1>
      <p className="mt-1 text-sm text-muted">
        Mẹo chọn size, chọn vải, giặt đồ và chăm bé — đọc vài phút là dùng được
      </p>

      {posts.length === 0 && (
        <div className="mt-6 rounded-2xl border border-line bg-white p-10 text-center">
          <Newspaper className="mx-auto size-9 text-line" aria-hidden />
          <p className="mt-3 text-base font-bold">Chưa có bài viết nào</p>
          <p className="mt-1 text-sm text-muted">
            Mẹ quay lại sau nhé, shop đang chuẩn bị bài mới.
          </p>
        </div>
      )}

      {noiBat && (
        <Link
          href={`/goc-cua-me/${noiBat.slug}`}
          className="mt-4 grid overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand-500 md:grid-cols-2"
        >
          <div className="relative aspect-16/9 bg-surface md:aspect-auto md:min-h-56">
            {noiBat.coverImage && (
              <Image
                src={noiBat.coverImage}
                alt=""
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            )}
          </div>

          <div className="p-5">
            {noiBat.publishedAt && (
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <Clock className="size-3.5" aria-hidden />
                {formatDate(noiBat.publishedAt)}
              </span>
            )}
            <h2 className="mt-2 text-lg font-extrabold sm:text-xl">
              {noiBat.title}
            </h2>
            {noiBat.excerpt && (
              <p className="mt-2 text-sm text-muted">{noiBat.excerpt}</p>
            )}
          </div>
        </Link>
      )}

      {conLai.length > 0 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {conLai.map((post) => (
            <Link
              key={post.id}
              href={`/goc-cua-me/${post.slug}`}
              className="overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand-500"
            >
              <div className="relative aspect-16/9 bg-surface">
                {post.coverImage && (
                  <Image
                    src={post.coverImage}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                  />
                )}
              </div>

              <div className="p-4">
                {post.publishedAt && (
                  <span className="text-xs text-muted">
                    {formatDate(post.publishedAt)}
                  </span>
                )}
                <h2 className="mt-1 text-sm font-bold">{post.title}</h2>
                {post.excerpt && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted">
                    {post.excerpt}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
