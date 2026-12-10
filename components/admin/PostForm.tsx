"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, AlertCircle, Trash2 } from "lucide-react";
import { savePostAction, deletePostAction } from "@/app/actions/content";

export type PostFormValue = {
  id: string;
  title: string;
  slug: string;
  type: "BAI_VIET" | "TRANG";
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  tags: string[];
  isPublished: boolean;
};

const O = "w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500";

export default function PostForm({ post }: { post?: PostFormValue }) {
  const router = useRouter();
  const [type, setType] = useState<"BAI_VIET" | "TRANG">(
    post?.type ?? "BAI_VIET",
  );
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [pending, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);

    startTransition(async () => {
      const result = await savePostAction(formData);

      if (result.ok) {
        setMessage({ type: "ok", text: result.message });
        router.push("/admin/noi-dung");
        router.refresh();
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  function xoa() {
    if (!post) return;
    startDelete(async () => {
      const result = await deletePostAction(post.id);
      if (result.ok) {
        router.push("/admin/noi-dung");
        router.refresh();
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-4">
      {post && <input type="hidden" name="id" value={post.id} />}

      <section className="rounded-xl border border-line bg-white p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-xs font-semibold text-muted">Loại nội dung</span>
            <select
              name="type"
              value={type}
              onChange={(event) =>
                setType(event.target.value as "BAI_VIET" | "TRANG")
              }
              className={`mt-1 ${O}`}
            >
              <option value="BAI_VIET">Bài viết — hiện ở mục Góc của mẹ</option>
              <option value="TRANG">
                Trang cố định — giới thiệu, chính sách, hướng dẫn
              </option>
            </select>
            <span className="mt-1 block text-xs text-muted">
              {type === "BAI_VIET"
                ? "Bài viết nằm ở /goc-cua-me và hiện theo ngày đăng."
                : "Trang cố định nằm ở /trang/<đường-dẫn> và được liên kết ở chân website."}
            </span>
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-semibold text-muted">Tiêu đề</span>
            <input
              name="title"
              defaultValue={post?.title}
              required
              className={`mt-1 ${O}`}
              placeholder="Chính sách đổi size"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-muted">
              Đường dẫn (để trống sẽ tự tạo)
            </span>
            <input
              name="slug"
              defaultValue={post?.slug}
              className={`mt-1 ${O}`}
              placeholder="chinh-sach-bao-hanh"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-muted">
              Ảnh đại diện (đường dẫn)
            </span>
            <input
              name="coverImage"
              defaultValue={post?.coverImage ?? ""}
              className={`mt-1 ${O}`}
              placeholder="/banners/blog-1.svg"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-semibold text-muted">
              Tóm tắt ngắn
            </span>
            <input
              name="excerpt"
              defaultValue={post?.excerpt ?? ""}
              maxLength={300}
              className={`mt-1 ${O}`}
              placeholder="Một hai câu hiện ở danh sách bài viết"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-semibold text-muted">
              Thẻ phân loại, cách nhau bằng dấu phẩy
            </span>
            <input
              name="tags"
              defaultValue={post?.tags.join(", ")}
              className={`mt-1 ${O}`}
              placeholder="chọn size, sơ sinh"
            />
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-white p-5">
        <label className="block">
          <span className="text-xs font-semibold text-muted">Nội dung</span>
          <textarea
            name="content"
            defaultValue={post?.content}
            required
            rows={16}
            className={`mt-1 ${O} font-mono text-xs leading-relaxed`}
            placeholder={"Mỗi dòng trống là một đoạn mới.\n\nDòng bắt đầu bằng ## là tiêu đề mục.\nDòng bắt đầu bằng - là một gạch đầu dòng."}
          />
          <span className="mt-1 block text-xs text-muted">
            Cách viết: dòng trống ngăn đoạn, <code>##</code> đầu dòng là tiêu đề
            mục, <code>-</code> đầu dòng là gạch đầu dòng.
          </span>
        </label>

        <label className="mt-3 flex items-center gap-2">
          <input
            type="checkbox"
            name="isPublished"
            defaultChecked={post?.isPublished ?? false}
            className="size-4 accent-brand-500"
          />
          <span className="text-sm font-medium">
            Cho hiển thị công khai trên website
          </span>
        </label>
      </section>

      {message && (
        <p
          className={`flex items-start gap-1.5 rounded-lg px-3 py-2 text-sm ${
            message.type === "ok"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.type === "ok" ? (
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          {message.text}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {post ? "Lưu thay đổi" : "Thêm nội dung"}
        </button>

        {post && (
          <button
            type="button"
            onClick={xoa}
            disabled={deleting}
            className="flex items-center gap-2 rounded-lg border border-line px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Trash2 className="size-4" aria-hidden />
            )}
            Xoá
          </button>
        )}
      </div>
    </form>
  );
}
