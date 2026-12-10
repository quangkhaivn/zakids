import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Đăng nhập",
};

export default async function LoginPage(
  props: PageProps<"/tai-khoan/dang-nhap">,
) {
  const session = await getSession();
  if (session) redirect("/tai-khoan/don-hang");

  const searchParams = await props.searchParams;
  const next = typeof searchParams.next === "string" ? searchParams.next : undefined;

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-xl border border-line bg-white p-6">
        <h1 className="text-xl font-extrabold">Đăng nhập</h1>
        <p className="mt-1 text-sm text-muted">
          Đăng nhập để theo dõi đơn hàng và thanh toán nhanh hơn.
        </p>

        <div className="mt-5">
          <LoginForm next={next} />
        </div>
      </div>

      <p className="mt-4 rounded-lg border border-dashed border-line bg-white px-4 py-3 text-xs text-muted">
        <strong className="text-ink">Tài khoản dùng thử:</strong>
        <br />
        Chủ shop: admin@zakids.vn / admin123
        <br />
        Mẹ bé (khách hàng): me.bong@example.com / khach123
        <br />
        Nhân viên (mật khẩu nhanvien123): kho@, banhang@, quanly@zakids.vn
      </p>
    </div>
  );
}
