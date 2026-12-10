import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { guiEmail } from "@/lib/email";
import {
  emailBaoDonMoi,
  emailCapNhatDon,
  emailXacNhanDon,
  type EmailOrder,
} from "@/lib/email-templates";

/**
 * Ghép dữ liệu đơn hàng rồi gửi email.
 *
 * Tách riêng khỏi hành động đặt hàng vì cả trang thanh toán lẫn trang quản trị
 * đều cần gửi, và vì việc gửi mail phải chạy ngoài giao dịch ghi đơn — đơn đã
 * vào sổ rồi thì email hỏng cũng không được phép làm hỏng đơn.
 */

/** Đơn kèm hai trường mà mẫu email không cần nhưng hàm gửi thì cần. */
type DonDeGui = EmailOrder & { id: string; customerEmail: string | null };

async function docDon(orderCode: string): Promise<DonDeGui | null> {
  const order = await prisma.order.findUnique({
    where: { code: orderCode },
    select: {
      code: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      province: true,
      district: true,
      ward: true,
      street: true,
      note: true,
      subtotal: true,
      shippingFee: true,
      discount: true,
      total: true,
      paymentMethod: true,
      status: true,
      id: true,
      items: {
        select: {
          productName: true,
          size: true,
          color: true,
          quantity: true,
          unitPrice: true,
          lineTotal: true,
        },
      },
      giftWrap: true,
      giftFee: true,
    },
  });

  // paymentMethod và status là enum của Prisma, mẫu email nhận chuỗi
  return order as DonDeGui | null;
}

/**
 * Gửi hai email khi có đơn mới: xác nhận cho khách và báo cho cửa hàng.
 *
 * Khách không để email thì bỏ qua email cho khách, nhưng cửa hàng vẫn phải
 * nhận được thông báo.
 */
export async function guiEmailDonMoi(orderCode: string): Promise<void> {
  try {
    const order = await docDon(orderCode);
    if (!order) return;

    const settings = await getSettings();

    if (order.customerEmail) {
      const { subject, html } = emailXacNhanDon(order, settings);
      await guiEmail({
        to: order.customerEmail,
        subject,
        html,
        kind: "XAC_NHAN_DON",
        orderId: order.id,
      });
    }

    if (settings.emailKinhDoanh) {
      const { subject, html } = emailBaoDonMoi(order, settings);
      await guiEmail({
        to: settings.emailKinhDoanh,
        subject,
        html,
        kind: "BAO_DON_MOI",
        orderId: order.id,
      });
    }
  } catch (error) {
    // Đơn đã vào sổ rồi, lỗi ở đây chỉ là không gửi được thư
    console.error("Gửi email đơn mới thất bại:", error);
  }
}

/** Gửi email báo khách khi nhân viên đổi trạng thái đơn. */
export async function guiEmailCapNhatDon(orderCode: string): Promise<void> {
  try {
    const order = await docDon(orderCode);
    if (!order?.customerEmail) return;

    const settings = await getSettings();
    const { subject, html } = emailCapNhatDon(order, settings);

    await guiEmail({
      to: order.customerEmail,
      subject,
      html,
      kind: "CAP_NHAT_DON",
      orderId: order.id,
    });
  } catch (error) {
    console.error("Gửi email cập nhật đơn thất bại:", error);
  }
}
