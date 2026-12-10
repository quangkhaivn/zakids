"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Tag, Check, AlertCircle, Gift } from "lucide-react";
import FreeshipProgress from "@/components/product/FreeshipProgress";
import { variantLabel } from "@/lib/kids";
import { useCart, cartSubtotal } from "@/store/cart";
import { formatPrice } from "@/lib/format";
import {
  createOrderAction,
  previewCouponAction,
  type CheckoutInput,
} from "@/app/actions/orders";

type Props = {
  defaultValues: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    province: string;
    district: string;
    ward: string;
    street: string;
  };
  vnpayEnabled: boolean;
  errorFromGateway?: string;
  phiGiaoHang: number;
  nguongMienPhiGiaoHang: number;
  phiGoiQua: number;
};

export default function CheckoutForm({
  defaultValues,
  vnpayEnabled,
  errorFromGateway,
  phiGiaoHang,
  nguongMienPhiGiaoHang,
  phiGoiQua,
}: Props) {
  const router = useRouter();
  const items = useCart((state) => state.items);
  const hydrated = useCart((state) => state.hydrated);
  const clearCart = useCart((state) => state.clear);

  const [form, setForm] = useState(defaultValues);
  const [note, setNote] = useState("");
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<CheckoutInput["paymentMethod"]>("COD");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(
    null,
  );
  const [couponError, setCouponError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(errorFromGateway ?? null);
  const [pending, startTransition] = useTransition();

  const subtotal = cartSubtotal(items);
  const discount = coupon?.discount ?? 0;
  const shippingFee =
    subtotal - discount >= nguongMienPhiGiaoHang ? 0 : phiGiaoHang;
  const giftFee = giftWrap ? phiGoiQua : 0;
  const total = subtotal - discount + shippingFee + giftFee;

  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function applyCoupon() {
    startTransition(async () => {
      const result = await previewCouponAction(couponInput, subtotal);
      if (result.ok) {
        setCoupon({ code: result.code, discount: result.discount });
        setCouponError(null);
      } else {
        setCoupon(null);
        setCouponError(result.error);
      }
    });
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await createOrderAction({
        ...form,
        note,
        paymentMethod,
        couponCode: coupon?.code ?? "",
        giftWrap,
        giftMessage,
        items: items.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      clearCart();

      // Đơn VNPay chuyển sang cổng thanh toán, còn lại về trang xác nhận
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }

      router.push(`/dat-hang-thanh-cong/${result.orderCode}`);
    });
  }

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-xl bg-white" />;
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-white p-10 text-center">
        <p className="text-base font-bold">Giỏ hàng đang trống</p>
        <p className="mt-1 text-sm text-muted">
          Bạn cần chọn sản phẩm trước khi đặt hàng.
        </p>
        <Link
          href="/san-pham"
          className="mt-4 inline-flex rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Xem sản phẩm
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-base font-extrabold">Thông tin người nhận</h2>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field
              label="Họ và tên"
              required
              value={form.customerName}
              onChange={(value) => updateField("customerName", value)}
              placeholder="Nguyễn Thị Lan"
            />
            <Field
              label="Số điện thoại"
              required
              type="tel"
              value={form.customerPhone}
              onChange={(value) => updateField("customerPhone", value)}
              placeholder="0912345678"
            />
            <div className="sm:col-span-2">
              <Field
                label="Email (không bắt buộc — để nhận xác nhận đơn)"
                type="email"
                value={form.customerEmail}
                onChange={(value) => updateField("customerEmail", value)}
                placeholder="ban@example.com"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-base font-extrabold">Địa chỉ giao hàng</h2>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field
              label="Tỉnh/Thành phố"
              required
              value={form.province}
              onChange={(value) => updateField("province", value)}
              placeholder="TP. Hồ Chí Minh"
            />
            <Field
              label="Quận/Huyện"
              required
              value={form.district}
              onChange={(value) => updateField("district", value)}
              placeholder="Quận 1"
            />
            <Field
              label="Phường/Xã"
              required
              value={form.ward}
              onChange={(value) => updateField("ward", value)}
              placeholder="Phường Bến Nghé"
            />
            <div className="sm:col-span-3">
              <Field
                label="Số nhà, tên đường"
                required
                value={form.street}
                onChange={(value) => updateField("street", value)}
                placeholder="12 Nguyễn Huệ"
              />
            </div>
            <label className="block sm:col-span-3">
              <span className="text-xs font-semibold text-muted">
                Ghi chú cho đơn hàng
              </span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={2}
                maxLength={500}
                placeholder="Ví dụ: giao giờ hành chính, gọi trước khi tới, bé đang ngủ trưa 12h–14h..."
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={giftWrap}
              onChange={(event) => setGiftWrap(event.target.checked)}
              className="mt-1 size-4 accent-[#c93466]"
            />
            <span>
              <span className="flex items-center gap-1.5 text-base font-extrabold">
                <Gift className="size-4 text-accent-500" aria-hidden />
                Gói quà và kèm thiệp viết tay
                <span className="text-sm font-semibold text-muted">
                  (+{formatPrice(phiGoiQua)})
                </span>
              </span>
              <span className="block text-xs text-muted">
                Hộp quà pastel, không kèm hoá đơn giá tiền bên trong — hợp làm
                quà đầy tháng, thôi nôi, sinh nhật.
              </span>
            </span>
          </label>
          {giftWrap && (
            <label className="mt-3 block">
              <span className="text-xs font-semibold text-muted">
                Lời nhắn trên thiệp (shop viết tay giúp bạn)
              </span>
              <textarea
                value={giftMessage}
                onChange={(event) => setGiftMessage(event.target.value)}
                rows={2}
                maxLength={200}
                placeholder="Chúc bé Bông tròn 1 tuổi luôn khoẻ mạnh, vui tươi!"
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </label>
          )}
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-base font-extrabold">Phương thức thanh toán</h2>

          <div className="mt-3 space-y-2">
            <PaymentOption
              value="COD"
              current={paymentMethod}
              onSelect={setPaymentMethod}
              title="Thanh toán khi nhận hàng (COD)"
              description="Được mở hộp xem hàng trước, ưng rồi mới trả tiền cho nhân viên giao hàng."
            />
            <PaymentOption
              value="BANK_TRANSFER"
              current={paymentMethod}
              onSelect={setPaymentMethod}
              title="Chuyển khoản / quét mã QR"
              description="Sau khi đặt, trang xác nhận hiện số tài khoản và mã QR ngân hàng để bạn chuyển."
            />
            {vnpayEnabled ? (
              <PaymentOption
                value="VNPAY"
                current={paymentMethod}
                onSelect={setPaymentMethod}
                title="Thẻ, ví điện tử qua VNPay"
                description="Thẻ ATM nội địa, Visa/Master, ví VNPay và các ứng dụng ngân hàng."
              />
            ) : (
              <p className="rounded-lg border border-dashed border-line px-4 py-3 text-xs text-muted">
                Thanh toán online qua VNPay đang tạm tắt vì chưa khai báo thông
                tin merchant trong file .env.
              </p>
            )}
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-44 lg:h-fit">
        <div className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-base font-extrabold">Đơn hàng</h2>

          <ul className="mt-3 max-h-64 space-y-3 overflow-y-auto">
            {items.map((item) => (
              <li key={item.variantId} className="flex gap-2.5">
                <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-surface">
                  <Image
                    src={item.image ?? "/products/placeholder.svg"}
                    alt={item.name}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-xs font-medium">
                    {item.name}
                  </span>
                  <span className="block text-xs font-semibold text-brand-700">
                    {variantLabel(item.size, item.color)}
                  </span>
                  <span className="text-xs text-muted">
                    {item.quantity} × {formatPrice(item.price)}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-line pt-3">
            <label className="text-xs font-semibold text-muted" htmlFor="coupon">
              Mã giảm giá
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="coupon"
                value={couponInput}
                onChange={(event) => setCouponInput(event.target.value)}
                placeholder="ZAKIDS10"
                className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2 text-sm uppercase outline-none focus:border-brand-500"
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={pending}
                className="shrink-0 rounded-lg border border-brand-500 px-3 py-2 text-sm font-semibold text-brand-500 transition hover:bg-brand-50 disabled:opacity-50"
              >
                Áp dụng
              </button>
            </div>
            {coupon && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-green-600">
                <Check className="size-3.5" aria-hidden />
                Đã áp dụng {coupon.code}, giảm {formatPrice(coupon.discount)}
              </p>
            )}
            {couponError && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
                <AlertCircle className="size-3.5" aria-hidden />
                {couponError}
              </p>
            )}
          </div>

          <dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Tạm tính</dt>
              <dd className="font-semibold">{formatPrice(subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-green-600">
                <dt className="flex items-center gap-1">
                  <Tag className="size-3.5" aria-hidden />
                  Giảm giá
                </dt>
                <dd className="font-semibold">-{formatPrice(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Phí giao hàng</dt>
              <dd className="font-semibold">
                {shippingFee === 0 ? "Miễn phí" : formatPrice(shippingFee)}
              </dd>
            </div>
            {giftFee > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Gói quà + thiệp</dt>
                <dd className="font-semibold">{formatPrice(giftFee)}</dd>
              </div>
            )}
          </dl>

          <div className="mt-3">
            <FreeshipProgress
              amount={subtotal - discount}
              threshold={nguongMienPhiGiaoHang}
            />
          </div>

          <div className="mt-3 flex items-end justify-between border-t border-line pt-3">
            <span className="text-sm font-semibold">Tổng thanh toán</span>
            <span className="text-xl font-extrabold text-accent-600">
              {formatPrice(total)}
            </span>
          </div>

          {error && (
            <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-accent-600 disabled:bg-line disabled:text-muted"
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {paymentMethod === "VNPAY" ? "Thanh toán qua VNPay" : "Đặt hàng"}
          </button>

          <p className="mt-2 text-center text-[11px] text-muted">
            Bằng việc đặt hàng, bạn đồng ý với chính sách đổi trả và giao hàng
            của Zakids. Không cần tạo tài khoản.
          </p>
        </div>
      </aside>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-muted">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
      />
    </label>
  );
}

function PaymentOption({
  value,
  current,
  onSelect,
  title,
  description,
}: {
  value: CheckoutInput["paymentMethod"];
  current: string;
  onSelect: (value: CheckoutInput["paymentMethod"]) => void;
  title: string;
  description: string;
}) {
  const active = current === value;

  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-lg border p-3 transition ${
        active ? "border-brand-500 bg-brand-50" : "border-line hover:border-brand-200"
      }`}
    >
      <input
        type="radio"
        name="paymentMethod"
        value={value}
        checked={active}
        onChange={() => onSelect(value)}
        className="mt-0.5 size-4 accent-[#167a62]"
      />
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-muted">{description}</span>
      </span>
    </label>
  );
}
