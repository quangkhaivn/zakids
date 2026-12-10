import { MessageSquare } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import ReviewModeration from "@/components/admin/ReviewModeration";
import { requireAdmin } from "@/lib/auth";

export default async function ReviewsAdminPage() {
  await requireAdmin("danh-gia");

  const reviews = await prisma.review.findMany({
    // Đánh giá chờ duyệt nằm trên cùng — đó là việc cần làm ngay
    orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
    take: 100,
    select: {
      id: true,
      authorName: true,
      rating: true,
      comment: true,
      images: true,
      sizeBought: true,
      fit: true,
      reply: true,
      isApproved: true,
      isVerifiedPurchase: true,
      createdAt: true,
      product: { select: { name: true, slug: true } },
    },
  });

  const choDuyet = reviews.filter((item) => !item.isApproved).length;

  return (
    <div>
      <h1 className="text-xl font-extrabold">Đánh giá sản phẩm</h1>
      <p className="text-sm text-muted">
        {reviews.length} đánh giá · {choDuyet} đang chờ duyệt
      </p>

      <div className="mt-4 max-w-3xl space-y-3">
        {reviews.map((item) => (
          <ReviewModeration
            key={item.id}
            review={{
              id: item.id,
              authorName: item.authorName,
              rating: item.rating,
              comment: item.comment,
              images: item.images,
              sizeBought: item.sizeBought,
              fit: item.fit,
              reply: item.reply,
              isApproved: item.isApproved,
              isVerifiedPurchase: item.isVerifiedPurchase,
              createdAt: formatDate(item.createdAt),
              productName: item.product.name,
              productSlug: item.product.slug,
            }}
          />
        ))}

        {reviews.length === 0 && (
          <div className="rounded-xl border border-line bg-white p-10 text-center">
            <MessageSquare className="mx-auto size-9 text-line" aria-hidden />
            <p className="mt-3 text-sm font-bold">Chưa có đánh giá nào</p>
            <p className="mt-1 text-xs text-muted">
              Đánh giá khách gửi từ trang sản phẩm sẽ hiện ở đây để duyệt.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
