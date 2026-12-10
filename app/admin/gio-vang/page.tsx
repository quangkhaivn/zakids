import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import FlashSaleManager from "@/components/admin/FlashSaleManager";

export default async function FlashSaleAdminPage() {
  await requireAdmin("gio-vang");

  const now = new Date();

  const [dot, sanPham] = await Promise.all([
    prisma.flashSale.findMany({
      orderBy: { startsAt: "desc" },
      take: 20,
      select: {
        id: true,
        name: true,
        startsAt: true,
        endsAt: true,
        isActive: true,
        items: {
          select: {
            id: true,
            dealPrice: true,
            soLuong: true,
            daBan: true,
            product: { select: { name: true, price: true, salePrice: true } },
          },
        },
      },
    }),
    // Chỉ cho chọn hàng còn trong kho — đặt suất giờ vàng cho hàng đã hết là
    // cách nhanh nhất để khách bực mình
    prisma.product.findMany({
      where: { status: "ACTIVE", stock: { gt: 0 } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, price: true, salePrice: true, stock: true },
    }),
  ]);

  return (
    <div>
      <Link
        href="/admin/khuyen-mai"
        className="flex items-center gap-1 text-sm text-muted transition hover:text-brand-500"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Quay lại khuyến mãi
      </Link>

      <h1 className="mt-2 text-xl font-extrabold">Giờ vàng</h1>
      <p className="mb-4 text-sm text-muted">
        Giảm giá theo khung giờ có đồng hồ đếm ngược trên trang chủ. Hết suất
        hoặc hết giờ thì giá tự trở về bình thường.
      </p>

      <FlashSaleManager
        dot={dot.map((item) => ({
          id: item.id,
          name: item.name,
          startsAt: formatDate(item.startsAt),
          endsAt: formatDate(item.endsAt),
          isActive: item.isActive,
          dangChay:
            item.isActive && item.startsAt <= now && item.endsAt >= now,
          items: item.items.map((sp) => ({
            id: sp.id,
            productName: sp.product.name,
            giaDangBan: sp.product.salePrice ?? sp.product.price,
            dealPrice: sp.dealPrice,
            soLuong: sp.soLuong,
            daBan: sp.daBan,
          })),
        }))}
        sanPham={sanPham.map((sp) => ({
          id: sp.id,
          name: sp.name,
          gia: sp.salePrice ?? sp.price,
          stock: sp.stock,
        }))}
      />
    </div>
  );
}
