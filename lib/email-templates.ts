import { formatPrice, ORDER_STATUS_LABEL } from "@/lib/format";
import type { SiteSettings } from "@/lib/site-config";

/**
 * Nội dung các email hệ thống gửi cho khách và cho cửa hàng.
 *
 * Viết bằng HTML dạng bảng và kiểu nội tuyến, không dùng Tailwind hay CSS
 * ngoài: Gmail, Outlook và phần lớn ứng dụng mail đều cắt bỏ thẻ <style>.
 */

// Màu thương hiệu Zakids: xanh mint đậm
const XANH = "#167a62";
const XAM = "#6b6573";
const VIEN = "#efe6da";

export type EmailOrder = {
  code: string;
  customerName: string;
  customerPhone: string;
  province: string;
  district: string;
  ward: string;
  street: string;
  note: string | null;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  paymentMethod: string;
  status: string;
  giftWrap?: boolean;
  giftFee?: number;
  items: {
    productName: string;
    size?: string | null;
    color?: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
};

const PHUONG_THUC: Record<string, string> = {
  COD: "Thanh toán khi nhận hàng",
  VNPAY: "Thanh toán qua VNPay",
  BANK_TRANSFER: "Chuyển khoản ngân hàng",
};

function khung(noiDung: string, settings: SiteSettings): string {
  return `
<div style="background:#fffaf0;padding:24px 12px;font-family:'Segoe UI',Arial,sans-serif;color:#2e2a33">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden">
    <div style="background:${XANH};padding:20px 24px">
      <div style="color:#ffffff;font-size:20px;font-weight:800;letter-spacing:.02em">🧸 Zakids</div>
      <div style="color:#d4f2e6;font-size:13px;margin-top:2px">Mặc thoải mái – Lớn lên vui tươi</div>
    </div>
    <div style="padding:24px">${noiDung}</div>
    <div style="border-top:1px solid ${VIEN};padding:16px 24px;font-size:12px;color:${XAM}">
      Cần hỗ trợ, mẹ gọi <strong style="color:#2e2a33">${settings.hotlineChinh}</strong>,
      nhắn Zalo ${settings.zalo} hoặc trả lời thẳng email này.<br>
      Bé mặc không vừa? Đổi size miễn phí trong ${settings.thoiGianDoiTra} ngày.<br>
      ${settings.tenCongTy}
    </div>
  </div>
</div>`.trim();
}

function bangSanPham(order: EmailOrder): string {
  const dong = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid ${VIEN};font-size:14px">
          ${item.productName}
          <div style="color:${XAM};font-size:12px">${[item.size ? `Size ${item.size}` : "", item.color ?? ""].filter(Boolean).join(" · ")}${item.size || item.color ? " · " : ""}${item.quantity} × ${formatPrice(item.unitPrice)}</div>
        </td>
        <td style="padding:8px 0;border-bottom:1px solid ${VIEN};text-align:right;font-size:14px;white-space:nowrap">
          ${formatPrice(item.lineTotal)}
        </td>
      </tr>`,
    )
    .join("");

  const dongTien = (nhan: string, tien: string, dam = false) => `
      <tr>
        <td style="padding:4px 0;font-size:14px;color:${dam ? "#1a1a1a" : XAM}">${nhan}</td>
        <td style="padding:4px 0;text-align:right;font-size:${dam ? "17px" : "14px"};font-weight:${dam ? "700" : "400"};color:${dam ? XANH : "#1a1a1a"};white-space:nowrap">${tien}</td>
      </tr>`;

  return `
    <table style="width:100%;border-collapse:collapse;margin-top:8px">
      ${dong}
      ${dongTien("Tạm tính", formatPrice(order.subtotal))}
      ${order.giftWrap && (order.giftFee ?? 0) > 0 ? dongTien("Gói quà + thiệp", formatPrice(order.giftFee ?? 0)) : ""}
      ${order.discount > 0 ? dongTien("Giảm giá", `- ${formatPrice(order.discount)}`) : ""}
      ${dongTien("Phí giao hàng", order.shippingFee === 0 ? "Miễn phí" : formatPrice(order.shippingFee))}
      ${dongTien("Tổng cộng", formatPrice(order.total), true)}
    </table>`;
}

function diaChi(order: EmailOrder): string {
  return [order.street, order.ward, order.district, order.province]
    .filter(Boolean)
    .join(", ");
}

/** Email gửi cho khách ngay sau khi đặt hàng thành công. */
export function emailXacNhanDon(
  order: EmailOrder,
  settings: SiteSettings,
): { subject: string; html: string } {
  const html = khung(
    `
    <div style="font-size:15px">Chào ${order.customerName},</div>
    <div style="font-size:15px;margin-top:8px;line-height:1.6">
      Zakids đã nhận đơn hàng của mẹ. Nhân viên sẽ gọi hoặc nhắn Zalo xác nhận
      trong giờ làm việc trước khi giao.
    </div>

    <div style="background:#eefaf5;border-radius:8px;padding:12px 16px;margin-top:16px">
      <div style="font-size:12px;color:${XAM}">Mã đơn hàng</div>
      <div style="font-size:20px;font-weight:700;color:${XANH};letter-spacing:.02em">${order.code}</div>
      <div style="font-size:12px;color:${XAM};margin-top:4px">
        Giữ lại mã này để tra cứu đơn hoặc hỏi khi gọi hotline.
      </div>
    </div>

    <div style="font-size:14px;font-weight:700;margin-top:20px">Sản phẩm đã đặt</div>
    ${bangSanPham(order)}

    <div style="font-size:14px;font-weight:700;margin-top:20px">Giao tới</div>
    <div style="font-size:14px;color:${XAM};line-height:1.6;margin-top:4px">
      ${order.customerName} · ${order.customerPhone}<br>
      ${diaChi(order)}<br>
      Hình thức thanh toán: ${PHUONG_THUC[order.paymentMethod] ?? order.paymentMethod}
      ${order.note ? `<br>Ghi chú: ${order.note}` : ""}
    </div>
  `,
    settings,
  );

  return { subject: `Đơn hàng ${order.code} đã được ghi nhận`, html };
}

/** Email báo cho bộ phận kinh doanh khi có đơn mới. */
export function emailBaoDonMoi(
  order: EmailOrder,
  settings: SiteSettings,
): { subject: string; html: string } {
  const html = khung(
    `
    <div style="font-size:16px;font-weight:700">Có đơn hàng mới</div>
    <div style="background:#eefaf5;border-radius:8px;padding:12px 16px;margin-top:12px">
      <div style="font-size:20px;font-weight:700;color:${XANH}">${order.code}</div>
      <div style="font-size:14px;margin-top:4px">
        ${order.customerName} · <a href="tel:${order.customerPhone.replace(/\s/g, "")}" style="color:${XANH}">${order.customerPhone}</a>
      </div>
      <div style="font-size:13px;color:${XAM};margin-top:2px">${diaChi(order)}</div>
      <div style="font-size:13px;color:${XAM};margin-top:2px">
        ${PHUONG_THUC[order.paymentMethod] ?? order.paymentMethod}
      </div>
      ${order.note ? `<div style="font-size:13px;color:${XAM};margin-top:2px">Ghi chú: ${order.note}</div>` : ""}
    </div>
    ${bangSanPham(order)}
    <div style="font-size:13px;color:${XAM};margin-top:16px">
      Vào trang quản trị mục Đơn hàng để xác nhận và xuất kho.
    </div>
  `,
    settings,
  );

  return {
    subject: `[Đơn mới] ${order.code} · ${formatPrice(order.total)} · ${order.customerName}`,
    html,
  };
}

/** Email báo khách khi đơn đổi trạng thái. */
export function emailCapNhatDon(
  order: EmailOrder,
  settings: SiteSettings,
): { subject: string; html: string } {
  const nhan = ORDER_STATUS_LABEL[order.status] ?? order.status;

  const loiNhan: Record<string, string> = {
    CONFIRMED:
      "Đơn của bạn đã được xác nhận. Cửa hàng đang chuẩn bị hàng để giao.",
    PACKING: "Hàng của bạn đang được đóng gói.",
    SHIPPING:
      "Đơn của bạn đã rời kho và đang trên đường giao. Bạn để ý điện thoại giúp cửa hàng nhé.",
    COMPLETED:
      "Đơn của bạn đã giao xong. Cảm ơn mẹ đã tin chọn Zakids cho bé! Bé mặc không vừa thì mẹ đổi size online bằng mã đơn này nhé.",
    CANCELLED:
      "Đơn của bạn đã được huỷ. Nếu đây là nhầm lẫn, bạn gọi ngay hotline để cửa hàng xử lý.",
  };

  const html = khung(
    `
    <div style="font-size:15px">Chào ${order.customerName},</div>
    <div style="font-size:15px;margin-top:8px;line-height:1.6">
      ${loiNhan[order.status] ?? `Đơn hàng của bạn chuyển sang trạng thái: ${nhan}.`}
    </div>

    <div style="background:#eefaf5;border-radius:8px;padding:12px 16px;margin-top:16px">
      <div style="font-size:12px;color:${XAM}">Mã đơn hàng</div>
      <div style="font-size:20px;font-weight:700;color:${XANH}">${order.code}</div>
      <div style="font-size:14px;margin-top:6px">
        Trạng thái: <strong>${nhan}</strong>
      </div>
    </div>

    ${bangSanPham(order)}
  `,
    settings,
  );

  return { subject: `Đơn ${order.code}: ${nhan}`, html };
}
