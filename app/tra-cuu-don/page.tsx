import type { Metadata } from "next";
import OrderLookupForm from "./OrderLookupForm";

export const metadata: Metadata = {
  title: "Tra cứu đơn hàng",
  description: "Nhập mã đơn và số điện thoại để xem đơn đang ở bước nào.",
  robots: { index: false },
};

export default async function OrderLookupPage(props: PageProps<"/tra-cuu-don">) {
  const searchParams = await props.searchParams;
  const ma = typeof searchParams.ma === "string" ? searchParams.ma.slice(0, 24) : "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">Tra cứu đơn hàng</h1>
      <p className="mt-1 text-sm text-muted">
        Không cần đăng nhập — chỉ cần mã đơn (trong tin nhắn/email xác nhận) và
        số điện thoại đã đặt hàng.
      </p>
      <OrderLookupForm defaultCode={ma} />
    </div>
  );
}
