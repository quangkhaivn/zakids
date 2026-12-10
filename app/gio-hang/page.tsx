import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import CartView from "./CartView";

export const metadata: Metadata = {
  title: "Giỏ hàng",
};

export default async function CartPage() {
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      <h1 className="text-xl font-extrabold sm:text-2xl">Giỏ hàng của bạn</h1>
      <div className="mt-4">
        <CartView
          phiGiaoHang={settings.phiGiaoHang}
          nguongMienPhiGiaoHang={settings.nguongMienPhiGiaoHang}
        />
      </div>
    </div>
  );
}
