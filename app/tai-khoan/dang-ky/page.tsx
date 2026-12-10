import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import RegisterForm from "./RegisterForm";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản",
};

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect("/tai-khoan/don-hang");

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-xl border border-line bg-white p-6">
        <h1 className="text-xl font-extrabold">Đăng ký tài khoản</h1>
        <p className="mt-1 text-sm text-muted">
          Tạo tài khoản để lưu địa chỉ giao hàng và xem lại lịch sử mua hàng.
        </p>

        <div className="mt-5">
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
