import Link from "next/link";
import { Repeat } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { EXCHANGE_REASONS, EXCHANGE_STATUS_LABEL, variantLabel } from "@/lib/kids";
import ExchangeRow from "@/components/admin/ExchangeRow";
import type { ExchangeStatus } from "@/lib/generated/prisma/client";

const TRANG_THAI = Object.keys(EXCHANGE_STATUS_LABEL) as ExchangeStatus[];

export default async function ExchangeAdminPage(props: PageProps<"/admin/doi-size">) {
  await requireAdmin("doi-size");
  const searchParams = await props.searchParams;
  const ma = typeof searchParams.ma === "string" ? searchParams.ma.trim().toUpperCase() : "";
  const trangThai =
    typeof searchParams.trang_thai === "string" &&
    (TRANG_THAI as string[]).includes(searchParams.trang_thai)
      ? (searchParams.trang_thai as ExchangeStatus)
      : undefined;

  const [requests, demTheoTrangThai] = await Promise.all([
    prisma.exchangeRequest.findMany({
      where: {
        ...(ma ? { OR: [{ code: ma }, { order: { code: ma } }] } : {}),
        ...(trangThai ? { status: trangThai } : {}),
      },
      orderBy: [{ createdAt: "desc" }],
      take: 100,
      include: {
        order: { select: { id: true, code: true, customerName: true } },
        orderItem: { select: { productName: true, productImage: true, size: true, color: true } },
      },
    }),
    prisma.exchangeRequest.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const dem = (status: string) =>
    demTheoTrangThai.find((item) => item.status === status)?._count._all ?? 0;

  const tab = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-xs font-semibold ${
      active ? "bg-brand-500 text-white" : "border border-line bg-white hover:border-brand-500"
    }`;

  return (
    <div>
      <h1 className="flex items-center gap-2 text-xl font-extrabold">
        <Repeat className="size-5" aria-hidden />
        Đổi size
      </h1>
      <p className="text-sm text-muted">
        Yêu cầu khách gửi từ trang Đổi size online. Gọi/nhắn Zalo hẹn giờ lấy hàng rồi cập nhật trạng thái.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link href="/admin/doi-size" className={tab(!trangThai && !ma)}>
          Tất cả
        </Link>
        {TRANG_THAI.map((status) => (
          <Link key={status} href={`/admin/doi-size?trang_thai=${status}`} className={tab(trangThai === status)}>
            {EXCHANGE_STATUS_LABEL[status]} ({dem(status)})
          </Link>
        ))}
        <form className="ml-auto flex gap-1.5" action="/admin/doi-size">
          <input
            name="ma"
            defaultValue={ma}
            placeholder="Mã phiếu hoặc mã đơn"
            className="rounded-lg border border-line px-3 py-1.5 text-sm outline-none focus:border-brand-500"
          />
          <button className="rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-semibold text-white">Tìm</button>
        </form>
      </div>

      <div className="mt-4 space-y-3">
        {requests.map((item) => (
          <ExchangeRow
            key={item.id}
            request={{
              id: item.id,
              code: item.code,
              orderId: item.order.id,
              orderCode: item.order.code,
              customerName: item.order.customerName,
              customerPhone: item.customerPhone,
              productName: item.orderItem.productName,
              productImage: item.orderItem.productImage,
              from: variantLabel(item.currentSize ?? item.orderItem.size, item.orderItem.color),
              to: variantLabel(item.newSize, item.newColor),
              reason: EXCHANGE_REASONS.find((r) => r.code === item.reason)?.label ?? item.reason,
              note: item.note,
              pickupAddress: item.pickupAddress,
              pickupTime: item.pickupTime,
              status: item.status,
              staffNote: item.staffNote,
              createdAt: formatDate(item.createdAt),
            }}
          />
        ))}
        {requests.length === 0 && (
          <p className="rounded-xl border border-line bg-white p-8 text-center text-sm text-muted">
            Chưa có yêu cầu đổi size nào{trangThai || ma ? " khớp bộ lọc" : ""}.
          </p>
        )}
      </div>
    </div>
  );
}
