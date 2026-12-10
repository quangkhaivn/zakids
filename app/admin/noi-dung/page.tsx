import Link from "next/link";
import { FileText, Plus, Eye, EyeOff, Image as ImageIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";

export default async function ContentListPage() {
  await requireAdmin("noi-dung");

  const posts = await prisma.post.findMany({
    orderBy: [{ type: "asc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      type: true,
      isPublished: true,
      viewCount: true,
      updatedAt: true,
      author: { select: { name: true } },
    },
  });

  const baiViet = posts.filter((post) => post.type === "BAI_VIET");
  const trang = posts.filter((post) => post.type === "TRANG");

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">Nội dung website</h1>
          <p className="text-sm text-muted">
            {baiViet.length} bài Góc của mẹ · {trang.length} trang cố định
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href="/admin/banner"
            className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold transition hover:border-brand-500"
          >
            <ImageIcon className="size-4" aria-hidden />
            Banner
          </Link>
          <Link
            href="/admin/noi-dung/moi"
            className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-600"
          >
            <Plus className="size-4" aria-hidden />
            Thêm nội dung
          </Link>
        </div>
      </div>

      {[
        { nhan: "Góc của mẹ", danhSach: baiViet, duongDan: "/goc-cua-me" },
        { nhan: "Trang cố định", danhSach: trang, duongDan: "/trang" },
      ].map((nhom) => (
        <section key={nhom.nhan} className="mt-5">
          <h2 className="text-sm font-extrabold">{nhom.nhan}</h2>

          <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full min-w-2xl text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-4 py-2.5 font-medium">Tiêu đề</th>
                  <th className="px-4 py-2.5 font-medium">Người soạn</th>
                  <th className="px-4 py-2.5 text-center font-medium">
                    Lượt xem
                  </th>
                  <th className="px-4 py-2.5 font-medium">Sửa lần cuối</th>
                  <th className="px-4 py-2.5 text-right font-medium">
                    Trạng thái
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {nhom.danhSach.map((post) => (
                  <tr key={post.id}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/noi-dung/${post.id}`}
                        className="font-medium hover:text-brand-500"
                      >
                        {post.title}
                      </Link>
                      <span className="block text-xs text-muted">
                        {nhom.duongDan}/{post.slug}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {post.author?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-center text-xs">
                      {post.viewCount}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {formatDate(post.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          post.isPublished
                            ? "bg-green-50 text-green-700"
                            : "bg-surface text-muted"
                        }`}
                      >
                        {post.isPublished ? (
                          <Eye className="size-3.5" aria-hidden />
                        ) : (
                          <EyeOff className="size-3.5" aria-hidden />
                        )}
                        {post.isPublished ? "Đang hiện" : "Bản nháp"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {nhom.danhSach.length === 0 && (
              <div className="p-8 text-center">
                <FileText className="mx-auto size-8 text-line" aria-hidden />
                <p className="mt-2 text-sm font-bold">Chưa có nội dung nào</p>
                <p className="mt-1 text-xs text-muted">
                  Bấm “Thêm nội dung” để soạn bài đầu tiên.
                </p>
              </div>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
