"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, Sparkles, X } from "lucide-react";
import AiAdvisorChat from "@/components/ai/AiAdvisorChat";
import { zaloHref } from "@/lib/site-config";

/**
 * Nút chat nổi: Zalo, Messenger và trợ lý trả lời tự động 24/7 về size, phí
 * ship, đổi trả. Bố mẹ hỏi lúc 11 giờ đêm khi con đã ngủ vẫn có câu trả lời.
 */
export default function ChatButtons({
  zalo,
  messenger,
}: {
  zalo: string;
  messenger: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  if (pathname.startsWith("/admin") || pathname === "/tu-van-ai") return null;

  return (
    <>
      {open && (
        <div className="fixed bottom-36 right-3 z-50 w-[calc(100vw-1.5rem)] max-w-sm overflow-hidden rounded-2xl shadow-2xl sm:right-6 lg:bottom-24">
          <div className="flex items-center justify-between bg-brand-500 px-4 py-2.5 text-white">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Sparkles className="size-4" aria-hidden />
              Trợ lý Zakids — trả lời ngay
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng hộp chat"
              className="rounded p-1 transition hover:bg-brand-600"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <AiAdvisorChat variant="widget" />
        </div>
      )}

      <div className="fixed bottom-20 right-3 z-50 flex flex-col items-end gap-2 sm:right-6 lg:bottom-6">
        <a
          href={zaloHref(zalo)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat Zalo với Zakids"
          className="grid size-12 place-items-center rounded-full bg-[#0068ff] text-xs font-black text-white shadow-lg transition hover:scale-105"
        >
          Zalo
        </a>
        {messenger && (
          <a
            href={messenger}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat Messenger với Zakids"
            className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-[#00b2ff] to-[#a033ff] text-white shadow-lg transition hover:scale-105"
          >
            <MessageCircle className="size-6" aria-hidden />
          </a>
        )}
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex items-center gap-2 rounded-full bg-accent-500 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-accent-600"
        >
          {open ? <X className="size-5" aria-hidden /> : <Sparkles className="size-5" aria-hidden />}
          <span className="hidden sm:inline">{open ? "Đóng" : "Hỏi size, ship, đổi trả"}</span>
        </button>
      </div>
    </>
  );
}
