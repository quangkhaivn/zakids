import { prisma } from "@/lib/prisma";
import { PRODUCT_CARD_SELECT, type ProductCardData } from "@/lib/product-card";

/**
 * "Mẹ mua món này thường mua thêm".
 *
 * Tính từ chính lịch sử đơn hàng của cửa hàng: tìm những đơn có chứa sản phẩm
 * đang xem, rồi đếm xem trong các đơn đó còn món nào hay đi cùng nhất.
 *
 * Đây là cách tăng giá trị đơn rẻ nhất — không cần thêm hệ thống nào, chỉ dùng
 * lại dữ liệu đang có.
 */

export type MuaKem = ProductCardData & {
  /** Số đơn đã mua chung với sản phẩm đang xem */
  soDonChung: number;
};

/** Số lượng gợi ý tối đa. Nhiều hơn thì thành danh sách, khách không đọc. */
const SO_GOI_Y = 4;

export async function layMuaKem(productId: string): Promise<MuaKem[]> {
  try {
    // Các đơn từng chứa sản phẩm này. Giới hạn số đơn gần nhất để truy vấn
    // không nặng dần theo năm tháng.
    const donCoSanPham = await prisma.orderItem.findMany({
      where: { productId },
      orderBy: { order: { createdAt: "desc" } },
      take: 500,
      select: { orderId: true },
    });

    if (donCoSanPham.length === 0) return [];

    const orderIds = donCoSanPham.map((item) => item.orderId);

    // Đếm những món khác xuất hiện trong chính các đơn đó
    const cungDon = await prisma.orderItem.groupBy({
      by: ["productId"],
      where: {
        orderId: { in: orderIds },
        // Bỏ chính sản phẩm đang xem, và bỏ dòng đơn mà sản phẩm đã bị xoá
        AND: [
          { productId: { not: productId } },
          { productId: { not: null } },
        ],
      },
      _count: { productId: true },
      orderBy: { _count: { productId: "desc" } },
      take: SO_GOI_Y,
    });

    const ids = cungDon
      .map((item) => item.productId)
      .filter((id): id is string => id !== null);

    if (ids.length === 0) return [];

    const products = await prisma.product.findMany({
      where: { id: { in: ids }, status: "ACTIVE" },
      select: PRODUCT_CARD_SELECT,
    });

    const soLan = new Map(
      cungDon.map((item) => [item.productId, item._count.productId]),
    );

    // Giữ thứ tự theo số lần mua chung, không theo thứ tự database trả về
    return products
      .map((item) => ({ ...item, soDonChung: soLan.get(item.id) ?? 0 }))
      .sort((a, b) => b.soDonChung - a.soDonChung);
  } catch (error) {
    // Gợi ý mua kèm hỏng thì trang sản phẩm vẫn phải xem được
    console.error("Tính gợi ý mua kèm thất bại:", error);
    return [];
  }
}
