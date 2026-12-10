import { prisma } from "@/lib/prisma";

/**
 * Giờ vàng — giảm giá theo khung giờ.
 *
 * Nguyên tắc quan trọng nhất: giá deal do máy chủ quyết định, không tin giá
 * gửi lên từ trình duyệt. Đồng hồ đếm ngược hết giờ mà khách vẫn mở trang cũ
 * thì lúc đặt hàng máy chủ tự tính lại theo giá thường.
 */

export type DealSanPham = {
  dealPrice: number;
  /** Còn bao nhiêu suất theo giá deal */
  conLai: number;
  ketThuc: Date;
  tenDot: string;
};

/**
 * Đợt giờ vàng đang chạy tại thời điểm gọi, kèm các sản phẩm còn suất.
 *
 * Trả về null khi không có đợt nào đang mở.
 */
export async function dotDangChay() {
  const now = new Date();

  return prisma.flashSale.findFirst({
    where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
    orderBy: { endsAt: "asc" },
    select: {
      id: true,
      name: true,
      endsAt: true,
      items: {
        select: {
          id: true,
          dealPrice: true,
          soLuong: true,
          daBan: true,
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              salePrice: true,
              images: true,
              stock: true,
              soldCount: true,
              shortDescription: true,
              brand: { select: { name: true } },
            },
          },
        },
      },
    },
  });
}

/**
 * Tra giá deal của một danh sách sản phẩm.
 *
 * Dùng ở trang sản phẩm và ở bước đặt hàng. Món đã bán hết suất thì không trả
 * về gì, nghĩa là quay lại giá thường.
 */
export async function layDealTheoSanPham(
  productIds: string[],
): Promise<Map<string, DealSanPham>> {
  const ketQua = new Map<string, DealSanPham>();
  if (productIds.length === 0) return ketQua;

  const now = new Date();

  const items = await prisma.flashSaleItem.findMany({
    where: {
      productId: { in: productIds },
      flashSale: {
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
      },
    },
    select: {
      productId: true,
      dealPrice: true,
      soLuong: true,
      daBan: true,
      flashSale: { select: { name: true, endsAt: true } },
    },
  });

  for (const item of items) {
    const conLai = item.soLuong - item.daBan;
    if (conLai <= 0) continue;

    // Nhiều đợt cùng phủ một sản phẩm thì lấy giá rẻ nhất cho khách
    const daCo = ketQua.get(item.productId);
    if (daCo && daCo.dealPrice <= item.dealPrice) continue;

    ketQua.set(item.productId, {
      dealPrice: item.dealPrice,
      conLai,
      ketThuc: item.flashSale.endsAt,
      tenDot: item.flashSale.name,
    });
  }

  return ketQua;
}

/**
 * Ghi nhận đã bán theo giá deal.
 *
 * Gọi trong cùng giao dịch tạo đơn. Dùng updateMany kèm điều kiện còn suất để
 * hai khách bấm mua cùng lúc không cùng lấy được suất cuối.
 */
export async function ghiNhanBanDeal(
  tx: Pick<typeof prisma, "flashSaleItem">,
  productId: string,
  soLuong: number,
): Promise<void> {
  const now = new Date();

  await tx.flashSaleItem.updateMany({
    where: {
      productId,
      flashSale: {
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
      },
    },
    data: { daBan: { increment: soLuong } },
  });
}
