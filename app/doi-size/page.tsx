import type { Metadata } from "next";
import { RefreshCw, Truck, PackageCheck } from "lucide-react";
import { getSettings } from "@/lib/settings";
import ExchangeForm from "./ExchangeForm";

export const metadata: Metadata = {
  title: "Đổi size online",
  description:
    "Bé mặc không vừa? Gửi yêu cầu đổi size online, shop qua tận nhà lấy hàng và giao size mới.",
};

export default async function ExchangePage(props: PageProps<"/doi-size">) {
  const searchParams = await props.searchParams;
  const ma = typeof searchParams.ma === "string" ? searchParams.ma.slice(0, 24) : "";
  const settings = await getSettings();

  const buoc = [
    { icon: RefreshCw, text: "Chọn món và size muốn đổi" },
    { icon: Truck, text: "Shop hẹn giờ, qua tận nhà lấy hàng" },
    { icon: PackageCheck, text: "Giao size mới, không mất phí" },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">Đổi size online</h1>
      <p className="mt-1 text-sm text-muted">
        Miễn phí trong {settings.thoiGianDoiTra} ngày kể từ khi nhận hàng. Áo
        quần còn tem mác, chưa giặt, chưa qua sử dụng.
      </p>

      <ol className="mt-4 grid grid-cols-3 gap-2">
        {buoc.map((item, index) => (
          <li key={item.text} className="rounded-2xl bg-cream-50 p-3 text-center text-xs">
            <item.icon className="mx-auto size-5 text-brand-600" aria-hidden />
            <span className="mt-1 block font-semibold">
              {index + 1}. {item.text}
            </span>
          </li>
        ))}
      </ol>

      <ExchangeForm defaultCode={ma} />
    </div>
  );
}
