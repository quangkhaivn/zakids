import type { Metadata } from "next";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";
import { getSettings, telHref, zaloHref } from "@/lib/settings";
import ContactForm from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "Liên hệ",
  description:
    "Địa chỉ, hotline, Zalo và form liên hệ của Zakids. Tư vấn chọn size, đổi trả và đơn sỉ.",
};

export default async function ContactPage() {
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      <h1 className="text-xl font-extrabold sm:text-2xl">Liên hệ</h1>
      <p className="mt-1 text-sm text-muted">
        Nhắn Zalo là nhanh nhất — gửi chiều cao, cân nặng của bé, nhân viên tư
        vấn size ngay. Cần đổi size thì gửi yêu cầu ở trang Đổi size.
      </p>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-2">
          <div className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-sm font-extrabold">Gọi ngay</h2>

            <a
              href={telHref(settings.hotlineChinh)}
              className="mt-3 flex items-center gap-3 rounded-lg bg-brand-50 p-3 transition hover:bg-brand-100"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-500 text-white">
                <Phone className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-xs text-muted">Hotline bán hàng</span>
                <span className="block text-base font-extrabold text-brand-500">
                  {settings.hotlineChinh}
                </span>
              </span>
            </a>

            <a
              href={zaloHref(settings.zalo)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center gap-3 rounded-lg border border-line p-3 transition hover:border-brand-500"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#0068ff] text-white">
                <MessageCircle className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-xs text-muted">
                  Chat Zalo tư vấn size
                </span>
                <span className="block text-base font-bold">
                  {settings.zalo}
                </span>
              </span>
            </a>

            <a
              href={`mailto:${settings.emailKinhDoanh}`}
              className="mt-2 flex items-center gap-3 rounded-lg border border-line p-3 transition hover:border-brand-500"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface">
                <Mail className="size-5 text-muted" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-xs text-muted">Email chăm sóc khách hàng</span>
                <span className="block truncate text-sm font-bold">
                  {settings.emailKinhDoanh}
                </span>
              </span>
            </a>
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-sm font-extrabold">Cửa hàng</h2>
            <p className="mt-2 flex items-start gap-1.5 text-sm text-muted">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
              {settings.diaChi}
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
              <Clock className="size-4 shrink-0" aria-hidden />
              {settings.gioMoCua}
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.diaChi)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-semibold text-brand-600 hover:underline"
            >
              Xem đường đi
            </a>
          </div>
        </div>

        <div className="lg:col-span-3">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
