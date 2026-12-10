import Link from "next/link";
import { Sparkles, MessageSquare } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import { isAiConfigured } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";

export default async function AiLogsPage() {
  await requireAdmin("tu-van-ai");

  const [logs, total] = await Promise.all([
    prisma.aiConsultLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.aiConsultLog.count(),
  ]);

  // Lấy tên sản phẩm được gợi ý để hiển thị thay vì id
  const recommendedIds = [
    ...new Set(logs.flatMap((log) => log.recommendedProducts)),
  ];
  const products = await prisma.product.findMany({
    where: { id: { in: recommendedIds } },
    select: { id: true, name: true, slug: true },
  });
  const productById = new Map(products.map((product) => [product.id, product]));

  return (
    <div>
      <h1 className="text-xl font-extrabold">Nhật ký tư vấn AI</h1>
      <p className="text-sm text-muted">
        {total} lượt khách hỏi trợ lý. Đây là nguồn tốt để biết khách đang tìm gì
        và bổ sung hàng cho đúng.
      </p>

      {!isAiConfigured() && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Chưa khai báo <code className="rounded bg-amber-100 px-1">ANTHROPIC_API_KEY</code>{" "}
          trong file .env — trợ lý đang chạy ở chế độ gợi ý theo từ khoá.
        </p>
      )}

      {logs.length === 0 ? (
        <div className="mt-5 rounded-xl border border-line bg-white p-10 text-center">
          <Sparkles className="mx-auto size-9 text-line" aria-hidden />
          <p className="mt-3 text-base font-bold">Chưa có lượt tư vấn nào</p>
          <p className="mt-1 text-sm text-muted">
            Khi khách dùng hộp tư vấn trên website, nội dung sẽ hiện ở đây.
          </p>
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {logs.map((log) => (
            <li key={log.id} className="rounded-xl border border-line bg-white p-4">
              <div className="flex items-start gap-2">
                <MessageSquare className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{log.question}</p>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(log.createdAt)}
                  </p>
                </div>
              </div>

              <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-sm text-muted">
                {log.answer}
              </p>

              {log.recommendedProducts.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {log.recommendedProducts.map((productId) => {
                    const product = productById.get(productId);
                    if (!product) return null;

                    return (
                      <Link
                        key={productId}
                        href={`/san-pham/${product.slug}`}
                        target="_blank"
                        className="rounded-full border border-line px-2.5 py-1 text-xs transition hover:border-brand-500 hover:text-brand-500"
                      >
                        {product.name}
                      </Link>
                    );
                  })}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
