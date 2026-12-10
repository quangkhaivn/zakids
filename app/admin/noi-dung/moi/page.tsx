import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import PostForm from "@/components/admin/PostForm";
import { requireAdmin } from "@/lib/auth";

export default async function NewPostPage() {
  await requireAdmin("noi-dung");

  return (
    <div>
      <Link
        href="/admin/noi-dung"
        className="flex items-center gap-1 text-sm text-muted transition hover:text-brand-500"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Quay lại danh sách nội dung
      </Link>

      <h1 className="mt-2 mb-4 text-xl font-extrabold">Thêm nội dung</h1>

      <PostForm />
    </div>
  );
}
