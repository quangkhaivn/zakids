import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isVnpayConfigured } from "@/lib/payments/vnpay";
import { getSettings } from "@/lib/settings";
import CheckoutForm from "./CheckoutForm";

export const metadata: Metadata = {
  title: "Thanh toán",
};

export default async function CheckoutPage(props: PageProps<"/thanh-toan">) {
  const searchParams = await props.searchParams;
  const session = await getSession();
  const settings = await getSettings();

  // Điền sẵn thông tin từ địa chỉ mặc định của khách đã đăng nhập
  const address = session
    ? await prisma.address.findFirst({
        where: { userId: session.id, isDefault: true },
      })
    : null;

  const user = session
    ? await prisma.user.findUnique({
        where: { id: session.id },
        select: { name: true, email: true, phone: true },
      })
    : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      <h1 className="text-xl font-extrabold sm:text-2xl">Thanh toán</h1>
      <p className="mt-1 text-sm text-muted">
        Chỉ một trang, không cần đăng ký. Nhân viên gọi xác nhận đơn trong giờ
        làm việc.
      </p>

      <div className="mt-4">
        <CheckoutForm
          vnpayEnabled={isVnpayConfigured()}
          phiGiaoHang={settings.phiGiaoHang}
          nguongMienPhiGiaoHang={settings.nguongMienPhiGiaoHang}
          phiGoiQua={settings.phiGoiQua}
          errorFromGateway={
            typeof searchParams.loi === "string" ? searchParams.loi : undefined
          }
          defaultValues={{
            customerName: address?.recipientName ?? user?.name ?? "",
            customerPhone: address?.phone ?? user?.phone ?? "",
            customerEmail: user?.email ?? "",
            province: address?.province ?? "",
            district: address?.district ?? "",
            ward: address?.ward ?? "",
            street: address?.street ?? "",
          }}
        />
      </div>
    </div>
  );
}
