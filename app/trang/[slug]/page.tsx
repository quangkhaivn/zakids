import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Phone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSettings, telHref } from "@/lib/settings";
import { formatDate } from "@/lib/format";
import RichText from "@/components/content/RichText";

/**
 * Trang cố định: giới thiệu, chính sách bảo hành, đổi trả, hướng dẫn mua hàng.
 *
 * Nội dung nằm trong bảng Post với type = TRANG, nhân viên sửa được ngay trong
 * trang quản trị mà không cần đụng vào mã nguồn.
 */

export async function generateMetadata(
  props: PageProps<"/trang/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  // generateMetadata chạy ngoài cây React nên không được phép ném lỗi
  const page = await prisma.post
    .findFirst({
      where: { slug, type: "TRANG", isPublished: true },
      select: { title: true, excerpt: true },
    })
    .catch(() => null);

  if (!page) return { title: "Không tìm thấy trang" };

  return { title: page.title, description: page.excerpt ?? undefined };
}

export default async function StaticPage(props: PageProps<"/trang/[slug]">) {
  const { slug } = await props.params;

  const [page, settings] = await Promise.all([
    prisma.post.findFirst({
      where: { slug, type: "TRANG", isPublished: true },
      select: {
        title: true,
        excerpt: true,
        content: true,
        updatedAt: true,
      },
    }),
    getSettings(),
  ]);

  if (!page) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-5">
      <article className="rounded-xl border border-line bg-white p-5 sm:p-7">
        <h1 className="text-xl font-extrabold sm:text-2xl">{page.title}</h1>

        {page.excerpt && (
          <p className="mt-2 text-sm text-muted">{page.excerpt}</p>
        )}

        <p className="mt-2 text-xs text-muted">
          Cập nhật lần cuối {formatDate(page.updatedAt)}
        </p>

        <div className="mt-5 border-t border-line pt-5">
          <RichText content={page.content} />
        </div>
      </article>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 p-5">
        <div>
          <p className="text-sm font-bold">Còn điều gì chưa rõ?</p>
          <p className="text-xs text-muted">
            Gọi cửa hàng, nhân viên trả lời trực tiếp nhanh hơn đọc quy định.
          </p>
        </div>
        <a
          href={telHref(settings.hotlineChinh)}
          className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600"
        >
          <Phone className="size-4" aria-hidden />
          {settings.hotlineChinh}
        </a>
      </div>
    </div>
  );
}
