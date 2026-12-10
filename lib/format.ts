/** Các hàm định dạng dùng chung cho toàn site. */

/** 25990000 -> "25.990.000₫" */
export function formatPrice(value: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

/** 25990000 -> "25.990.000" (không kèm ký hiệu tiền) */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat("vi-VN").format(value);
}

export function formatDate(value: Date | string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

/** Giá bán thực tế: ưu tiên giá khuyến mãi nếu có. */
export function effectivePrice(product: {
  price: number;
  salePrice: number | null;
}): number {
  return product.salePrice ?? product.price;
}

/** Phần trăm giảm giá, làm tròn xuống. Trả về 0 nếu không giảm. */
export function discountPercent(product: {
  price: number;
  salePrice: number | null;
}): number {
  if (!product.salePrice || product.salePrice >= product.price) return 0;
  return Math.floor(((product.price - product.salePrice) / product.price) * 100);
}

/** "Váy công chúa hồng" -> "vay-cong-chua-hong" */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Mã đơn hàng dạng ZK241210A7K2QX.
 *
 * Phần ngẫu nhiên dài 6 ký tự để không đoán mò ra được đơn của người khác:
 * trang xác nhận đơn mở được chỉ bằng mã đơn.
 */
export function generateOrderCode(prefix = "ZK"): string {
  const now = new Date();
  const datePart = [
    String(now.getFullYear()).slice(2),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const randomPart = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `${prefix}${datePart}${randomPart}`;
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PACKING: "Đang đóng gói",
  SHIPPING: "Đang giao",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã huỷ",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán lỗi",
  REFUNDED: "Đã hoàn tiền",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  COD: "Thanh toán khi nhận hàng (COD)",
  VNPAY: "Thẻ, ví điện tử qua VNPay",
  BANK_TRANSFER: "Chuyển khoản / quét mã QR",
};
