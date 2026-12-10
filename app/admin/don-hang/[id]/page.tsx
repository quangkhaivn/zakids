import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ChevronLeft, Phone, Mail, MapPin, Repeat, Gift } from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  formatPrice,
  formatDate,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/format";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";
import { requireAdmin } from "@/lib/auth";
import { variantLabel, EXCHANGE_STATUS_LABEL } from "@/lib/kids";

export default async function AdminOrderDetailPage(
  props: PageProps<"/admin/don-hang/[id]">,
) {
  await requireAdmin("don-hang");

  const { id } = await props.params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      user: { select: { name: true, email: true } },
      exchanges: {
        orderBy: { createdAt: "asc" },
        include: { orderItem: { select: { productName: true } } },
      },
    },
  });

  if (!order) notFound();

  return (
    <div>
      <Link
        href="/admin/don-hang"
        className="flex items-center gap-1 text-sm text-muted transition hover:text-brand-500"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Quay lại danh sách đơn
      </Link>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">Đơn {order.code}</h1>
          <p className="text-sm text-muted">
            Đặt lúc {formatDate(order.createdAt)}
          </p>
        </div>
        <OrderStatusSelect orderId={order.id} currentStatus={order.status} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-line bg-white lg:col-span-2">
          <h2 className="border-b border-line px-4 py-3 text-sm font-extrabold">
            Sản phẩm trong đơn
          </h2>

          <ul className="divide-y divide-line px-4">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-3">
                <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                  <Image
                    src={item.productImage ?? "/products/placeholder.svg"}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-contain p-1"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <Link
                    href={`/san-pham/${item.productSlug}`}
                    target="_blank"
                    className="line-clamp-2 text-sm font-medium hover:text-brand-500"
                  >
                    {item.productName}
                  </Link>
                  {(item.size || item.color) && (
                    <span className="mr-2 inline-block rounded bg-brand-50 px-1.5 py-0.5 text-xs font-bold text-brand-700">
                      {variantLabel(item.size, item.color)}
                    </span>
                  )}
                  <span className="text-xs text-muted">
                    {item.quantity} × {formatPrice(item.unitPrice)}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-bold">
                  {formatPrice(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-1.5 border-t border-line px-4 py-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Tạm tính</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-green-600">
                <dt>
                  Giảm giá {order.couponCode ? `(${order.couponCode})` : ""}
                </dt>
                <dd>-{formatPrice(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Phí giao hàng</dt>
              <dd>
                {order.shippingFee === 0
                  ? "Miễn phí"
                  : formatPrice(order.shippingFee)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold">
              <dt>Tổng cộng</dt>
              <dd className="text-brand-500">{formatPrice(order.total)}</dd>
            </div>
          </dl>
        </section>

        <aside className="space-y-4">
          <section className="rounded-xl border border-line bg-white p-4">
            <h2 className="text-sm font-extrabold">Khách hàng</h2>
            <p className="mt-2 text-sm font-medium">{order.customerName}</p>
            <ul className="mt-2 space-y-1.5 text-sm text-muted">
              <li className="flex items-start gap-2">
                <Phone className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <a
                  href={`tel:${order.customerPhone}`}
                  className="hover:text-brand-500"
                >
                  {order.customerPhone}
                </a>
              </li>
              {order.customerEmail && (
                <li className="flex items-start gap-2">
                  <Mail className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  <a
                    href={`mailto:${order.customerEmail}`}
                    className="break-all hover:text-brand-500"
                  >
                    {order.customerEmail}
                  </a>
                </li>
              )}
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>
                  {order.street}, {order.ward}, {order.district},{" "}
                  {order.province}
                </span>
              </li>
            </ul>

            <p className="mt-2 text-xs text-muted">
              {order.user
                ? `Tài khoản: ${order.user.email}`
                : "Đặt hàng không cần đăng nhập"}
            </p>
          </section>

          <section className="rounded-xl border border-line bg-white p-4">
            <h2 className="text-sm font-extrabold">Thanh toán</h2>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Hình thức</dt>
                <dd className="text-right font-medium">
                  {PAYMENT_METHOD_LABEL[order.paymentMethod]}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Tình trạng</dt>
                <dd
                  className={`text-right font-medium ${
                    order.paymentStatus === "PAID" ? "text-green-600" : ""
                  }`}
                >
                  {PAYMENT_STATUS_LABEL[order.paymentStatus]}
                </dd>
              </div>
              {order.paidAt && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Thanh toán lúc</dt>
                  <dd className="text-right">{formatDate(order.paidAt)}</dd>
                </div>
              )}
              {order.vnpTxnNo && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Mã GD VNPay</dt>
                  <dd className="text-right font-mono text-xs">
                    {order.vnpTxnNo}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {order.giftWrap && (
            <section className="rounded-xl border border-accent-500/40 bg-accent-50 p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
                <Gift className="size-4 text-accent-600" aria-hidden />
                Gói quà tặng
              </h2>
              <p className="mt-2 text-sm">
                {order.giftMessage
                  ? `Lời nhắn trên thiệp: “${order.giftMessage}”`
                  : "Gói quà, không kèm lời nhắn."}
              </p>
            </section>
          )}

          <section className="rounded-xl border border-line bg-white p-4">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
              <Repeat className="size-4" aria-hidden />
              Yêu cầu đổi size
            </h2>

            {order.exchanges.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {order.exchanges.map((ex) => (
                  <li key={ex.id} className="text-sm">
                    <Link
                      href={`/admin/doi-size?ma=${ex.code}`}
                      className="font-mono font-semibold hover:text-brand-500"
                    >
                      {ex.code}
                    </Link>
                    <span className="block text-xs text-muted">
                      {ex.orderItem.productName}: size {ex.currentSize ?? "?"} →{" "}
                      {ex.newSize} · {EXCHANGE_STATUS_LABEL[ex.status]}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-muted">
                Khách chưa gửi yêu cầu đổi size nào.
              </p>
            )}
          </section>

          {order.note && (
            <section className="rounded-xl border border-line bg-white p-4">
              <h2 className="text-sm font-extrabold">Ghi chú của khách</h2>
              <p className="mt-2 text-sm text-muted">{order.note}</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
