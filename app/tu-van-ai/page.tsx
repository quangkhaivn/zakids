import type { Metadata } from "next";
import { Sparkles, Ruler, ShieldCheck, MessageCircle } from "lucide-react";
import AiAdvisorChat from "@/components/ai/AiAdvisorChat";
import { getSettings, zaloHref } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Hỏi shop 24/7",
  description:
    "Trợ lý Zakids trả lời ngay về size, giao hàng, đổi trả và gợi ý đồ cho bé theo tuổi, chiều cao, cân nặng.",
};

export default async function AssistantPage() {
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-pink-soft px-3 py-1 text-xs font-bold text-accent-600">
          <Sparkles className="size-3.5" aria-hidden />
          Trả lời ngay, cả lúc nửa đêm
        </p>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Hỏi shop 24/7</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
          Hỏi size theo chiều cao cân nặng, phí ship, đổi trả — hoặc nhờ shop
          tìm đồ cho bé theo tuổi và dịp mặc.
        </p>
      </div>

      <div className="mt-5">
        <AiAdvisorChat />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Ruler, title: "Size theo số đo thật", text: "Size tính từ chiều cao, cân nặng của bé — không đoán mò." },
          { icon: ShieldCheck, title: "Chỉ gợi ý hàng còn size", text: "Trợ lý chỉ chọn trong mẫu đang còn size hợp với bé." },
          { icon: MessageCircle, title: "Cần người thật?", text: `Nhắn Zalo ${settings.zalo}, nhân viên trả lời trong giờ ${settings.gioMoCua}.` },
        ].map((item) => (
          <div key={item.title} className="rounded-2xl bg-cream-50 p-4">
            <item.icon className="size-5 text-brand-600" aria-hidden />
            <p className="mt-2 text-sm font-bold">{item.title}</p>
            <p className="mt-1 text-xs text-muted">{item.text}</p>
          </div>
        ))}
      </div>

      <p className="mt-5 text-center">
        <a
          href={zaloHref(settings.zalo)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-white"
        >
          <MessageCircle className="size-4" aria-hidden />
          Chat Zalo với nhân viên
        </a>
      </p>
    </div>
  );
}
