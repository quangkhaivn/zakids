import Link from "next/link";
import {
  TrendingUp,
  SearchX,
  Eye,
  PackageX,
  Wallet,
  ShoppingBag,
  Repeat,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatPrice, formatNumber } from "@/lib/format";
import { variantLabel } from "@/lib/kids";

/** Số ngày lấy dữ liệu cho các bảng thống kê. */
const SO_NGAY = 30;

/**
 * Mốc thời gian bắt đầu kỳ thống kê.
 *
 * Tách thành hàm async thay vì gọi Date.now() thẳng trong thân component: đọc
 * đồng hồ là thao tác không thuần tuý, không được phép chạy trong lúc dựng
 * giao diện.
 */
async function mocBatDau(): Promise<Date> {
  return new Date(Date.now() - SO_NGAY * 24 * 60 * 60 * 1000);
}

export default async function StatisticsPage() {
  await requireAdmin("thong-ke");

  const tuNgay = await mocBatDau();

  const [
    donHoanTat,
    donTatCa,
    tuKhoaKhongRa,
    xemNhieuBanIt,
    sapHetHang,
    banChay,
  ] = await Promise.all([
    // Doanh thu chỉ tính đơn đã giao xong, đơn huỷ không phải là doanh thu
    prisma.order.aggregate({
      where: { status: "COMPLETED", createdAt: { gte: tuNgay } },
      _sum: { total: true, subtotal: true },
      _count: { _all: true },
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: { createdAt: { gte: tuNgay } },
      _count: { _all: true },
    }),
    // Từ khoá khách tìm mà không ra kết quả — chính là danh sách hàng nên nhập
    prisma.searchLog.groupBy({
      by: ["normalized"],
      where: { resultCount: 0, createdAt: { gte: tuNgay } },
      _count: { _all: true },
      _max: { keyword: true },
      orderBy: { _count: { normalized: "desc" } },
      take: 15,
    }),
    // Xem nhiều mà bán ít: hoặc giá chưa hợp lý, hoặc mô tả chưa thuyết phục
    prisma.product.findMany({
      where: { status: "ACTIVE", viewCount: { gte: 100 } },
      orderBy: { viewCount: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        slug: true,
        viewCount: true,
        soldCount: true,
        price: true,
        salePrice: true,
      },
    }),
    // Quần áo hết theo từng size: còn size 120 mà hết size 90 thì khách bé
    // 1 tuổi vẫn không mua được — nên cảnh báo theo size, không theo cả mẫu
    prisma.productVariant
      .findMany({
        where: { stock: { lte: 2 }, product: { status: "ACTIVE" } },
        orderBy: [{ product: { soldCount: "desc" } }, { position: "asc" }],
        take: 15,
        select: {
          id: true,
          size: true,
          color: true,
          stock: true,
          product: { select: { id: true, name: true } },
        },
      })
      .then((rows) =>
        rows.map((row) => ({
          id: row.id,
          productId: row.product.id,
          name: `${row.product.name} — ${variantLabel(row.size, row.color)}`,
          stock: row.stock,
        })),
      ),
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      orderBy: { soldCount: "desc" },
      take: 10,
      select: {
        id: true,
        name: true,
        slug: true,
        soldCount: true,
        price: true,
        salePrice: true,
      },
    }),
  ]);

  // Xếp theo tỉ lệ xem/bán: xem càng nhiều mà bán càng ít thì càng đáng xem lại
  const canXemLai = xemNhieuBanIt
    .map((item) => ({
      ...item,
      tiLe: item.soldCount === 0 ? item.viewCount : item.viewCount / item.soldCount,
    }))
    .sort((a, b) => b.tiLe - a.tiLe)
    .slice(0, 10);

  const tongDon = donTatCa.reduce((sum, item) => sum + item._count._all, 0);
  const donHuy =
    donTatCa.find((item) => item.status === "CANCELLED")?._count._all ?? 0;
  const doanhThu = donHoanTat._sum.total ?? 0;
  const soDonXong = donHoanTat._count._all;

  // KPI quan trọng nhất của shop quần áo trẻ em: tỷ lệ món phải đổi vì sai
  // size. Đo trực tiếp hiệu quả của công cụ gợi ý size và bảng size thực tế.
  const [soMonBan, soYeuCauDoi] = await Promise.all([
    prisma.orderItem.aggregate({
      where: { order: { status: { not: "CANCELLED" }, createdAt: { gte: tuNgay } } },
      _sum: { quantity: true },
    }),
    prisma.exchangeRequest.count({
      where: {
        createdAt: { gte: tuNgay },
        reason: { in: ["NHO", "RONG"] },
        status: { not: "TU_CHOI" },
      },
    }),
  ]);
  const tongMon = soMonBan._sum.quantity ?? 0;
  const tiLeDoiSize = tongMon > 0 ? (soYeuCauDoi / tongMon) * 100 : null;

  const the = [
    {
      nhan: `Doanh thu ${SO_NGAY} ngày`,
      giaTri: formatPrice(doanhThu),
      phu: `${soDonXong} đơn đã giao xong`,
      Icon: Wallet,
    },
    {
      nhan: "Đơn trong kỳ",
      giaTri: formatNumber(tongDon),
      phu: donHuy > 0 ? `${donHuy} đơn bị huỷ` : "Không có đơn huỷ",
      Icon: ShoppingBag,
    },
    {
      nhan: "Giá trị đơn trung bình",
      giaTri: soDonXong > 0 ? formatPrice(Math.round(doanhThu / soDonXong)) : "—",
      phu: "Tính trên đơn đã giao xong",
      Icon: TrendingUp,
    },
    {
      nhan: "Tỷ lệ đổi do sai size",
      giaTri: tiLeDoiSize === null ? "—" : `${tiLeDoiSize.toFixed(1)}%`,
      phu: `${soYeuCauDoi} yêu cầu / ${tongMon} món đã bán · mục tiêu dưới 5%`,
      Icon: Repeat,
    },
  ];

  return (
    <div>
      <h1 className="text-xl font-extrabold">Thống kê kinh doanh</h1>
      <p className="text-sm text-muted">
        Số liệu {SO_NGAY} ngày gần nhất
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {the.map((item) => (
          <div
            key={item.nhan}
            className="rounded-xl border border-line bg-white p-4"
          >
            <div className="flex items-center gap-2 text-xs text-muted">
              <item.Icon className="size-4" aria-hidden />
              {item.nhan}
            </div>
            <p className="mt-1.5 text-xl font-extrabold">{item.giaTri}</p>
            <p className="text-xs text-muted">{item.phu}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
            <SearchX className="size-4 text-accent-600" aria-hidden />
            Khách tìm mà không có hàng
          </h2>
          <p className="mt-1 text-xs text-muted">
            Đây chính là danh sách mặt hàng nên cân nhắc nhập thêm.
          </p>

          <ul className="mt-3 divide-y divide-line">
            {tuKhoaKhongRa.map((item) => (
              <li
                key={item.normalized}
                className="flex items-center justify-between gap-2 py-2 text-sm"
              >
                <Link
                  href={`/tim-kiem?q=${encodeURIComponent(item._max.keyword ?? item.normalized)}`}
                  target="_blank"
                  className="truncate hover:text-brand-500"
                >
                  {item._max.keyword ?? item.normalized}
                </Link>
                <span className="shrink-0 rounded-full bg-accent-50 px-2 py-0.5 text-xs font-semibold text-accent-600">
                  {item._count._all} lượt
                </span>
              </li>
            ))}
          </ul>

          {tuKhoaKhongRa.length === 0 && (
            <p className="mt-3 text-sm text-muted">
              Chưa có lượt tìm nào không ra kết quả. Số liệu bắt đầu được ghi từ
              khi khách dùng ô tìm kiếm.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
            <Eye className="size-4 text-brand-500" aria-hidden />
            Xem nhiều nhưng bán ít
          </h2>
          <p className="mt-1 text-xs text-muted">
            Khách vào xem rồi bỏ đi. Thường do giá chưa hợp lý hoặc mô tả chưa
            đủ thuyết phục.
          </p>

          <ul className="mt-3 divide-y divide-line">
            {canXemLai.map((item) => (
              <li key={item.id} className="py-2">
                <Link
                  href={`/admin/san-pham/${item.id}`}
                  className="block truncate text-sm hover:text-brand-500"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-muted">
                  {formatNumber(item.viewCount)} lượt xem · bán {item.soldCount}{" "}
                  · giá {formatPrice(item.salePrice ?? item.price)}
                </p>
              </li>
            ))}
          </ul>

          {canXemLai.length === 0 && (
            <p className="mt-3 text-sm text-muted">
              Chưa đủ lượt xem để so sánh.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
            <PackageX className="size-4 text-red-600" aria-hidden />
            Sắp hết hàng
          </h2>
          <p className="mt-1 text-xs text-muted">
            Size còn 2 chiếc trở xuống, xếp theo mẫu bán chạy.
          </p>

          <ul className="mt-3 divide-y divide-line">
            {sapHetHang.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 py-2"
              >
                <Link
                  href={`/admin/san-pham/${item.productId}`}
                  className="truncate text-sm hover:text-brand-500"
                >
                  {item.name}
                </Link>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    item.stock === 0
                      ? "bg-red-50 text-red-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {item.stock === 0 ? "Hết hàng" : `Còn ${item.stock}`}
                </span>
              </li>
            ))}
          </ul>

          {sapHetHang.length === 0 && (
            <p className="mt-3 text-sm text-muted">
              Không có mặt hàng nào sắp hết.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
            <TrendingUp className="size-4 text-green-600" aria-hidden />
            Bán chạy nhất
          </h2>
          <p className="mt-1 text-xs text-muted">
            Tính trên toàn bộ lịch sử bán hàng.
          </p>

          <ul className="mt-3 divide-y divide-line">
            {banChay.map((item, i) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 py-2"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="grid size-5 shrink-0 place-items-center rounded bg-surface text-xs font-bold">
                    {i + 1}
                  </span>
                  <Link
                    href={`/admin/san-pham/${item.id}`}
                    className="truncate text-sm hover:text-brand-500"
                  >
                    {item.name}
                  </Link>
                </span>
                <span className="shrink-0 text-xs text-muted">
                  {item.soldCount} sp
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
