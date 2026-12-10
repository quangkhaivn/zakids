import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";

/**
 * Gửi email hệ thống (xác nhận đơn, báo đơn mới, cập nhật trạng thái).
 *
 * Hai nguyên tắc:
 *
 * 1. Gửi email không bao giờ được làm hỏng việc đặt hàng. Máy chủ mail trục
 *    trặc thì đơn vẫn phải vào sổ — nên mọi lỗi đều bị nuốt và ghi vào bảng
 *    EmailLog để nhân viên biết khách nào chưa nhận được thư.
 *
 * 2. Thông tin đăng nhập máy chủ mail đọc từ file .env, không để trong bảng
 *    thiết lập — vì bảng đó hiện ra trong trang quản trị, ai vào được trang
 *    quản trị cũng đọc được mật khẩu.
 *
 * Chưa khai báo SMTP thì email vẫn được ghi vào nhật ký ở trạng thái "chờ
 * gửi", website chạy bình thường.
 */

export type EmailKind = "XAC_NHAN_DON" | "BAO_DON_MOI" | "CAP_NHAT_DON";

type GuiEmailInput = {
  to: string;
  subject: string;
  html: string;
  kind: EmailKind;
  orderId?: string;
};

function docCauHinh() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const port = Number(process.env.SMTP_PORT ?? 587);
  const from = process.env.SMTP_FROM?.trim() || user;

  if (!host || !user || !pass || !from) return null;

  return { host, port, user, pass, from };
}

/** Máy chủ mail đã khai báo trong .env hay chưa. */
export function emailDaCauHinh(): boolean {
  return docCauHinh() !== null;
}

export async function guiEmail(input: GuiEmailInput): Promise<void> {
  const cauHinh = docCauHinh();

  // Ghi vào nhật ký trước khi gửi. Nếu tiến trình chết giữa chừng thì vẫn còn
  // dấu vết là đã định gửi thư gì cho ai.
  const log = await prisma.emailLog
    .create({
      data: {
        to: input.to,
        subject: input.subject,
        kind: input.kind,
        body: input.html,
        orderId: input.orderId ?? null,
        status: "CHO_GUI",
        error: cauHinh
          ? null
          : "Chưa khai báo máy chủ gửi mail trong file .env (SMTP_HOST, SMTP_USER, SMTP_PASS).",
      },
      select: { id: true },
    })
    .catch(() => null);

  if (!cauHinh || !log) return;

  try {
    const transporter = nodemailer.createTransport({
      host: cauHinh.host,
      port: cauHinh.port,
      // Cổng 465 dùng SSL ngay từ đầu; 587 và 25 nâng cấp bảo mật sau khi kết nối
      secure: cauHinh.port === 465,
      auth: { user: cauHinh.user, pass: cauHinh.pass },
    });

    await transporter.sendMail({
      from: cauHinh.from,
      to: input.to,
      subject: input.subject,
      html: input.html,
    });

    await prisma.emailLog.update({
      where: { id: log.id },
      data: { status: "DA_GUI", sentAt: new Date(), error: null },
    });
  } catch (error) {
    console.error("Gửi email thất bại:", error);
    await prisma.emailLog
      .update({
        where: { id: log.id },
        data: {
          status: "LOI",
          error: error instanceof Error ? error.message : String(error),
        },
      })
      .catch(() => null);
  }
}
