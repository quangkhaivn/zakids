import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyReturnParams } from "@/lib/payments/vnpay";

/**
 * VNPay chuyển khách về đây sau khi thanh toán.
 *
 * Lưu ý: đây là đường dẫn trình duyệt của khách quay về, khách có thể đóng trình
 * duyệt giữa chừng. Khi chạy thật nên đăng ký thêm IPN (server-to-server) với
 * VNPay để cập nhật trạng thái chắc chắn hơn.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const result = verifyReturnParams(params);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;

  if (!result.isValid || !result.txnRef) {
    return NextResponse.redirect(
      `${siteUrl}/thanh-toan?loi=${encodeURIComponent(result.message)}`,
    );
  }

  const order = await prisma.order.findUnique({
    where: { code: result.txnRef },
    select: { id: true, code: true, total: true, paymentStatus: true },
  });

  if (!order) {
    return NextResponse.redirect(
      `${siteUrl}/thanh-toan?loi=${encodeURIComponent("Không tìm thấy đơn hàng tương ứng")}`,
    );
  }

  // Đối chiếu số tiền cổng báo với số tiền đơn hàng trước khi ghi nhận đã trả
  const amountMatches = result.amount !== null && result.amount === order.total;

  if (result.isSuccess && amountMatches && order.paymentStatus !== "PAID") {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "PAID",
        status: "CONFIRMED",
        paidAt: new Date(),
        vnpTxnRef: result.txnRef,
        vnpTxnNo: result.transactionNo,
      },
    });
  } else if (!result.isSuccess) {
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: "FAILED", vnpTxnRef: result.txnRef },
    });
  }

  const status = result.isSuccess && amountMatches ? "thanh-cong" : "that-bai";

  return NextResponse.redirect(
    `${siteUrl}/dat-hang-thanh-cong/${order.code}?thanhtoan=${status}&thongbao=${encodeURIComponent(result.message)}`,
  );
}
