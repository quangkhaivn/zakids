import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import BannerManager from "@/components/admin/BannerManager";
import { requireAdmin } from "@/lib/auth";

export default async function BannerAdminPage() {
  await requireAdmin("noi-dung");

  const banners = await prisma.banner.findMany({
    orderBy: [{ position: "asc" }, { order: "asc" }],
    select: {
      id: true,
      title: true,
      image: true,
      link: true,
      position: true,
      order: true,
      isActive: true,
    },
  });

  return (
    <div>
      <Link
        href="/admin/noi-dung"
        className="flex items-center gap-1 text-sm text-muted transition hover:text-brand-500"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Quay lại nội dung website
      </Link>

      <h1 className="mt-2 text-xl font-extrabold">Banner quảng cáo</h1>
      <p className="mb-4 text-sm text-muted">
        {banners.length} banner · banner ẩn không hiện trên website nhưng vẫn
        giữ lại để dùng cho đợt sau
      </p>

      <BannerManager banners={banners} />
    </div>
  );
}
