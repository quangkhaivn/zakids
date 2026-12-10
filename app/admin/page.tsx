import Link from "next/link";
import {
  ShoppingBag,
  Package,
  Users,
  Banknote,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  formatPrice,
  formatNumber,
  formatDate,
  ORDER_STATUS_LABEL,
} from "@/lib/format";

export default async function AdminDashboard() {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [
    orderCount,
    pendingCount,
    productCount,
    customerCount,
    revenueAggregate,
    recentOrders,
    lowStock,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    // Doanh thu tháng này, chỉ tính đơn không bị huỷ
    prisma.order.aggregate({
      where: { createdAt: { gte: startOfMonth }, status: { not: "CANCELLED" } },
      _sum: { total: true },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        code: true,
        customerName: true,
        total: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.product.findMany({
      where: { status: "ACTIVE", stock: { lte: 5 } },
      orderBy: { stock: "asc" },
      take: 6,
      select: { id: true, name: true, stock: true, slug: true },
    }),
  ]);

  const stats = [
    {
      label: "Doanh thu tháng này",
      value: formatPrice(revenueAggregate._sum.total ?? 0),
      icon: Banknote,
      tone: "text-green-600 bg-green-50",
    },
    {
      label: "Tổng đơn hàng",
      value: formatNumber(orderCount),
      sub: `${pendingCount} đơn chờ xác nhận`,
      icon: ShoppingBag,
      tone: "text-brand-500 bg-brand-50",
    },
    {
      label: "Sản phẩm đang bán",
      value: formatNumber(productCount),
      icon: Package,
      tone: "text-purple-600 bg-purple-50",
    },
    {
      label: "Khách hàng",
      value: formatNumber(customerCount),
      icon: Users,
      tone: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <div>
      <h1 className="text-xl font-extrabold">Tổng quan</h1>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-line bg-white p-4"
          >
            <span
              className={`grid size-9 place-items-center rounded-lg ${stat.tone}`}
            >
              <stat.icon className="size-4.5" aria-hidden />
            </span>
            <p className="mt-2.5 text-xs text-muted">{stat.label}</p>
            <p className="text-lg font-extrabold">{stat.value}</p>
            {stat.sub && <p className="text-xs text-muted">{stat.sub}</p>}
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-line bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-extrabold">Đơn hàng gần đây</h2>
            <Link
              href="/admin/don-hang"
              className="flex items-center gap-1 text-xs font-semibold text-brand-500 hover:underline"
            >
              Xem tất cả
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">
              Chưa có đơn hàng nào.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-4 py-2 font-medium">Mã đơn</th>
                  <th className="px-4 py-2 font-medium">Khách hàng</th>
                  <th className="hidden px-4 py-2 font-medium sm:table-cell">
                    Ngày đặt
                  </th>
                  <th className="px-4 py-2 font-medium">Trạng thái</th>
                  <th className="px-4 py-2 text-right font-medium">Tổng tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/admin/don-hang/${order.id}`}
                        className="font-semibold text-brand-500 hover:underline"
                      >
                        {order.code}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5">{order.customerName}</td>
                    <td className="hidden px-4 py-2.5 text-xs text-muted sm:table-cell">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {ORDER_STATUS_LABEL[order.status]}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {formatPrice(order.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="rounded-xl border border-line bg-white">
          <div className="flex items-center gap-1.5 border-b border-line px-4 py-3">
            <AlertTriangle className="size-4 text-accent-500" aria-hidden />
            <h2 className="text-sm font-extrabold">Sắp hết hàng</h2>
          </div>

          {lowStock.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">
              Tất cả sản phẩm đều còn đủ hàng.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {lowStock.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-2 px-4 py-2.5"
                >
                  <Link
                    href={`/admin/san-pham/${product.id}`}
                    className="line-clamp-2 text-xs font-medium hover:text-brand-500"
                  >
                    {product.name}
                  </Link>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                      product.stock === 0
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {product.stock}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
