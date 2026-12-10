import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  formatPrice,
  formatDate,
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/format";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";
import { requireAdmin } from "@/lib/auth";

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { label: "Tất cả", value: "" },
  { label: "Chờ xác nhận", value: "PENDING" },
  { label: "Đã xác nhận", value: "CONFIRMED" },
  { label: "Đang đóng gói", value: "PACKING" },
  { label: "Đang giao", value: "SHIPPING" },
  { label: "Hoàn tất", value: "COMPLETED" },
  { label: "Đã huỷ", value: "CANCELLED" },
];

type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PACKING"
  | "SHIPPING"
  | "COMPLETED"
  | "CANCELLED";

export default async function AdminOrdersPage(
  props: PageProps<"/admin/don-hang">,
) {
  await requireAdmin("don-hang");

  const searchParams = await props.searchParams;
  const status =
    typeof searchParams["trang-thai"] === "string"
      ? searchParams["trang-thai"]
      : "";
  const page = Math.max(1, Number(searchParams.trang) || 1);

  const where = status ? { status: status as OrderStatus } : {};

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { items: { select: { id: true } } },
    }),
    prisma.order.count({ where }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div>
      <h1 className="text-xl font-extrabold">Đơn hàng</h1>
      <p className="text-sm text-muted">{total} đơn hàng</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={
              filter.value
                ? `/admin/don-hang?trang-thai=${filter.value}`
                : "/admin/don-hang"
            }
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              status === filter.value
                ? "border-brand-500 bg-brand-500 text-white"
                : "border-line bg-white hover:border-brand-500"
            }`}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-3xl text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="px-4 py-2.5 font-medium">Mã đơn</th>
              <th className="px-4 py-2.5 font-medium">Khách hàng</th>
              <th className="px-4 py-2.5 font-medium">Thanh toán</th>
              <th className="px-4 py-2.5 text-right font-medium">Tổng tiền</th>
              <th className="px-4 py-2.5 font-medium">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/don-hang/${order.id}`}
                    className="font-semibold text-brand-500 hover:underline"
                  >
                    {order.code}
                  </Link>
                  <span className="block text-xs text-muted">
                    {formatDate(order.createdAt)} · {order.items.length} sản phẩm
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="block font-medium">{order.customerName}</span>
                  <span className="block text-xs text-muted">
                    {order.customerPhone}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs">
                  <span className="block">
                    {PAYMENT_METHOD_LABEL[order.paymentMethod]}
                  </span>
                  <span
                    className={
                      order.paymentStatus === "PAID"
                        ? "text-green-600"
                        : "text-muted"
                    }
                  >
                    {PAYMENT_STATUS_LABEL[order.paymentStatus]}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-semibold">
                  {formatPrice(order.total)}
                </td>
                <td className="px-4 py-3">
                  <OrderStatusSelect
                    orderId={order.id}
                    currentStatus={order.status}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {orders.length === 0 && (
          <p className="p-8 text-center text-sm text-muted">
            Chưa có đơn hàng nào ở trạng thái này.
          </p>
        )}
      </div>

      {totalPages > 1 && (
        <nav className="mt-4 flex justify-center gap-1.5">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(
            (pageNumber) => (
              <Link
                key={pageNumber}
                href={`/admin/don-hang?${new URLSearchParams({
                  ...(status ? { "trang-thai": status } : {}),
                  ...(pageNumber > 1 ? { trang: String(pageNumber) } : {}),
                }).toString()}`}
                className={`grid size-9 place-items-center rounded-lg border text-sm font-semibold transition ${
                  pageNumber === page
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-line bg-white hover:border-brand-500"
                }`}
              >
                {pageNumber}
              </Link>
            ),
          )}
        </nav>
      )}

      <p className="mt-3 text-xs text-muted">
        Mẹo: đổi trạng thái ngay trong bảng. Khi chuyển sang “{ORDER_STATUS_LABEL.COMPLETED}
        ”, hệ thống tự đánh dấu đơn đã thanh toán.
      </p>
    </div>
  );
}
