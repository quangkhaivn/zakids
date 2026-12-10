import Link from "next/link";
import { Zap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatPrice, formatDate } from "@/lib/format";
import CouponForm from "@/components/admin/CouponForm";
import ToggleCouponButton from "@/components/admin/ToggleCouponButton";
import { requireAdmin } from "@/lib/auth";

export default async function AdminCouponsPage() {
  await requireAdmin("khuyen-mai");

  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">Mã giảm giá</h1>
          <p className="text-sm text-muted">
            Khách nhập mã ở bước thanh toán để được giảm tiền.
          </p>
        </div>

        <Link
          href="/admin/gio-vang"
          className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold transition hover:border-brand-500"
        >
          <Zap className="size-4 text-accent-500" aria-hidden />
          Giờ vàng
        </Link>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="overflow-x-auto rounded-xl border border-line bg-white lg:col-span-2">
          <table className="w-full min-w-2xl text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="px-4 py-2.5 font-medium">Mã</th>
                <th className="px-4 py-2.5 font-medium">Mức giảm</th>
                <th className="px-4 py-2.5 font-medium">Điều kiện</th>
                <th className="px-4 py-2.5 text-center font-medium">Đã dùng</th>
                <th className="px-4 py-2.5 text-right font-medium">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {coupons.map((coupon) => (
                <tr key={coupon.id}>
                  <td className="px-4 py-3">
                    <span className="font-mono font-bold">{coupon.code}</span>
                    {coupon.description && (
                      <span className="block text-xs text-muted">
                        {coupon.description}
                      </span>
                    )}
                    <span className="block text-xs text-muted">
                      Tạo {formatDate(coupon.createdAt)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {coupon.type === "PERCENT" ? (
                      <>
                        <span className="font-semibold">{coupon.value}%</span>
                        {coupon.maxDiscount && (
                          <span className="block text-xs text-muted">
                            Tối đa {formatPrice(coupon.maxDiscount)}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="font-semibold">
                        {formatPrice(coupon.value)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {coupon.minOrder > 0
                      ? `Đơn từ ${formatPrice(coupon.minOrder)}`
                      : "Không giới hạn"}
                  </td>
                  <td className="px-4 py-3 text-center text-xs">
                    {coupon.usedCount}
                    {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ToggleCouponButton
                      couponId={coupon.id}
                      isActive={coupon.isActive}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {coupons.length === 0 && (
            <p className="p-8 text-center text-sm text-muted">
              Chưa có mã giảm giá nào.
            </p>
          )}
        </div>

        <CouponForm />
      </div>
    </div>
  );
}
