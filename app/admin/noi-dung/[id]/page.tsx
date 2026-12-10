import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import PostForm from "@/components/admin/PostForm";
import { requireAdmin } from "@/lib/auth";

export default async function EditPostPage(
  props: PageProps<"/admin/noi-dung/[id]">,
) {
  await requireAdmin("noi-dung");

  const { id } = await props.params;

  const post = await prisma.post.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      type: true,
      excerpt: true,
      content: true,
      coverImage: true,
      tags: true,
      isPublished: true,
    },
  });

  if (!post) notFound();

  const duongDanCong =
    post.type === "TRANG" ? `/trang/${post.slug}` : `/goc-cua-me/${post.slug}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin/noi-dung"
          className="flex items-center gap-1 text-sm text-muted transition hover:text-brand-500"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Quay lại danh sách nội dung
        </Link>

        {post.isPublished && (
          <Link
            href={duongDanCong}
            target="_blank"
            className="flex items-center gap-1.5 text-sm font-semibold text-brand-500 hover:underline"
          >
            <ExternalLink className="size-4" aria-hidden />
            Xem trên website
          </Link>
        )}
      </div>

      <h1 className="mt-2 mb-4 text-xl font-extrabold">{post.title}</h1>

      <PostForm post={post} />
    </div>
  );
}
