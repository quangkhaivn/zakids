import Link from "next/link";
import TrackPurchase from "@/components/analytics/TrackPurchase";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, XCircle, Phone, Package, Gift, Repeat } from "lucide-react";
import { getSettings, telHref, vietQrUrl } from "@/lib/settings";
import { variantLabel } from "@/lib/kids";
import { prisma } from "@/lib/prisma";
import {
  formatPrice,
  formatDate,
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/format";

export const metadata: Metadata = {
  title: "Đặt hàng thành công",
};

export default async function OrderSuccessPage(
  props: PageProps<"/dat-hang-thanh-cong/[code]">,
) {
  const { code } = await props.params;
  const searchParams = await props.searchParams;

  const order = await prisma.order.findUnique({
    where: { code },
    include: { items: true },
  });

  if (!order) notFound();

  const settings = await getSettings();
  const qr =
    order.paymentMethod === "BANK_TRANSFER" && order.paymentStatus !== "PAID"
      ? vietQrUrl(settings, order.total, order.code)
      : null;

  const paymentFailed = searchParams.thanhtoan === "that-bai";
  const gatewayMessage =
    typeof searchParams.thongbao === "string" ? searchParams.thongbao : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {!paymentFailed && (
        <TrackPurchase
          code={order.code}
          total={order.total}
          shipping={order.shippingFee}
          items={order.items.map((item) => ({
            id: item.productId ?? item.productSlug,
            name: item.productName,
            price: item.unitPrice,
            quantity: item.quantity,
            variant: [item.size, item.color].filter(Boolean).join(" / "),
          }))}
        />
      )}
      <div className="rounded-xl border border-line bg-white p-6 text-center">
        {paymentFailed ? (
          <XCircle className="mx-auto size-12 text-accent-500" aria-hidden />
        ) : (
          <CheckCircle2 className="mx-auto size-12 text-brand-500" aria-hidden />
        )}

        <h1 className="mt-3 text-xl font-extrabold sm:text-2xl">
          {paymentFailed
            ? "Thanh toán chưa thành công"
            : "Đặt hàng thành công!"}
        </h1>

        <p className="mt-2 text-sm text-muted">
          {paymentFailed ? (
            <>
              Đơn hàng <strong className="text-ink">{order.code}</strong> đã được
              ghi nhận nhưng chưa thanh toán được
              {gatewayMessage ? ` (${gatewayMessage})` : ""}. Nhân viên sẽ liên
              hệ để hỗ trợ bạn thanh toán lại.
            </>
          ) : (
            <>
              Cảm ơn bạn đã đặt hàng. Mã đơn của bạn là{" "}
              <strong className="text-ink">{order.code}</strong>. Nhân viên
              Zakids sẽ gọi xác nhận trong giờ làm việc. Bạn lưu lại mã đơn để
              tra cứu hoặc đổi size khi cần nhé.
            </>
          )}
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link
            href={`/tra-cuu-don?ma=${order.code}`}
            className="flex items-center gap-1.5 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600"
          >
            <Package className="size-4" aria-hidden />
            Theo dõi đơn hàng
          </Link>
          <a
            href={telHref(settings.hotlineChinh)}
            className="flex items-center gap-1.5 rounded-full border border-brand-500 px-5 py-2.5 text-sm font-bold text-brand-600 transition hover:bg-brand-50"
          >
            <Phone className="size-4" aria-hidden />
            {settings.hotlineChinh}
          </a>
        </div>
      </div>

      {qr && (
        <div className="mt-5 rounded-xl border border-brand-200 bg-mint-50 p-5 sm:flex sm:gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh QR do VietQR sinh động theo số tiền */}
          <img
            src={qr}
            alt={`Mã QR chuyển khoản ${formatPrice(order.total)} cho đơn ${order.code}`}
            width={220}
            height={220}
            className="mx-auto size-56 shrink-0 rounded-xl bg-white p-2"
          />
          <div className="mt-4 text-sm sm:mt-0">
            <h2 className="text-base font-extrabold">Chuyển khoản để hoàn tất đơn</h2>
            <p className="mt-1 text-muted">
              Mở app ngân hàng, quét mã — số tiền và nội dung đã điền sẵn.
            </p>
            <dl className="mt-3 space-y-1">
              <Row label="Ngân hàng" value={settings.nganHang} />
              <Row label="Số tài khoản" value={settings.soTaiKhoan} />
              <Row label="Chủ tài khoản" value={settings.chuTaiKhoan} />
              <Row label="Số tiền" value={formatPrice(order.total)} />
              <Row label="Nội dung" value={order.code} />
            </dl>
          </div>
        </div>
      )}

      <div className="mt-5 rounded-xl border border-line bg-white p-5">
        <h2 className="text-base font-extrabold">Chi tiết đơn hàng</h2>

        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <Row label="Ngày đặt" value={formatDate(order.createdAt)} />
          <Row label="Trạng thái" value={ORDER_STATUS_LABEL[order.status]} />
          <Row
            label="Thanh toán"
            value={PAYMENT_METHOD_LABEL[order.paymentMethod]}
          />
          <Row
            label="Tình trạng thanh toán"
            value={PAYMENT_STATUS_LABEL[order.paymentStatus]}
          />
          <Row label="Người nhận" value={order.customerName} />
          <Row label="Số điện thoại" value={order.customerPhone} />
          <div className="sm:col-span-2">
            <Row
              label="Địa chỉ giao"
              value={`${order.street}, ${order.ward}, ${order.district}, ${order.province}`}
            />
          </div>
          {order.note && (
            <div className="sm:col-span-2">
              <Row label="Ghi chú" value={order.note} />
            </div>
          )}
        </dl>

        <ul className="mt-4 divide-y divide-line border-t border-line">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                <Image
                  src={item.productImage ?? "/products/placeholder.svg"}
                  alt={item.productName}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </span>
              <span className="min-w-0 flex-1">
                <Link
                  href={`/san-pham/${item.productSlug}`}
                  className="line-clamp-2 text-sm font-medium transition hover:text-brand-500"
                >
                  {item.productName}
                </Link>
                <span className="block text-xs font-semibold text-brand-700">
                  {variantLabel(item.size, item.color)}
                </span>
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

        <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Tạm tính</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-green-600">
              <dt>Giảm giá {order.couponCode ? `(${order.couponCode})` : ""}</dt>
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
          {order.giftWrap && (
            <div className="flex justify-between">
              <dt className="flex items-center gap-1 text-muted">
                <Gift className="size-3.5" aria-hidden />
                Gói quà + thiệp
              </dt>
              <dd>{formatPrice(order.giftFee)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold">
            <dt>Tổng cộng</dt>
            <dd className="text-accent-600">{formatPrice(order.total)}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-cream-100 p-4 text-sm">
        <Repeat className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
        <span>
          Bé mặc không vừa? Bạn được đổi size miễn phí trong{" "}
          {settings.thoiGianDoiTra} ngày kể từ khi nhận hàng (còn tem mác).{" "}
          <Link href={`/doi-size?ma=${order.code}`} className="font-bold text-brand-600 hover:underline">
            Gửi yêu cầu đổi size
          </Link>
        </span>
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-muted">{label}:</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
