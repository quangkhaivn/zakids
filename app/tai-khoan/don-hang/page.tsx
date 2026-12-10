import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { Package } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import AccountTabs from "@/components/account/AccountTabs";
import {
  formatPrice,
  formatDate,
  ORDER_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/format";

export const metadata: Metadata = {
  title: "Đơn hàng của tôi",
};

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  PACKING: "bg-blue-100 text-blue-800",
  SHIPPING: "bg-indigo-100 text-indigo-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

export default async function MyOrdersPage() {
  const user = await requireUser("/tai-khoan/dang-nhap?next=/tai-khoan/don-hang");

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <AccountTabs active="/tai-khoan/don-hang" />
      <h1 className="mt-5 text-2xl font-extrabold">Đơn hàng của tôi</h1>
      <p className="mt-1 text-sm text-muted">
        Chào {user.name}, đây là các đơn mẹ đã đặt tại Zakids.
      </p>

      {orders.length === 0 ? (
        <div className="mt-6 rounded-xl border border-line bg-white p-10 text-center">
          <Package className="mx-auto size-10 text-line" aria-hidden />
          <p className="mt-3 text-base font-bold">Bạn chưa có đơn hàng nào</p>
          <Link
            href="/san-pham"
            className="mt-4 inline-flex rounded-full bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            Bắt đầu mua sắm
          </Link>
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {orders.map((order) => (
            <li
              key={order.id}
              className="overflow-hidden rounded-xl border border-line bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
                <div>
                  <p className="text-sm font-bold">{order.code}</p>
                  <p className="text-xs text-muted">
                    {formatDate(order.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[order.status]}`}
                  >
                    {ORDER_STATUS_LABEL[order.status]}
                  </span>
                  <span className="text-xs text-muted">
                    {PAYMENT_STATUS_LABEL[order.paymentStatus]}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-line px-4">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 py-3">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-surface">
                      <Image
                        src={item.productImage ?? "/products/placeholder.svg"}
                        alt={item.productName}
                        fill
                        sizes="48px"
                        className="object-contain p-1"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <Link
                        href={`/san-pham/${item.productSlug}`}
                        className="line-clamp-1 text-sm font-medium transition hover:text-brand-500"
                      >
                        {item.productName}
                      </Link>
                      <span className="text-xs text-muted">
                        {item.quantity} × {formatPrice(item.unitPrice)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between border-t border-line px-4 py-3">
                <Link
                  href={`/dat-hang-thanh-cong/${order.code}`}
                  className="text-sm font-semibold text-brand-500 hover:underline"
                >
                  Xem chi tiết
                </Link>
                <p className="text-sm">
                  Tổng cộng:{" "}
                  <strong className="text-base text-brand-500">
                    {formatPrice(order.total)}
                  </strong>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
