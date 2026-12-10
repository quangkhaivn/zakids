"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Loader2 } from "lucide-react";
import { formatPrice } from "@/lib/format";

type SuggestedProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  salePrice: number | null;
  images: string[];
  stock: number;
  reason: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  products?: SuggestedProduct[];
};

const SUGGESTIONS = [
  "Bé cao 95cm nặng 14kg mặc size nào?",
  "Phí ship bao nhiêu?",
  "Mặc không vừa có đổi được không?",
  "Váy đi tiệc cho bé gái 4 tuổi",
];

export default function AiAdvisorChat({
  variant = "page",
}: {
  variant?: "page" | "widget";
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Chào mẹ 👋 Shop có thể giúp chọn size, tìm đồ theo tuổi, hoặc giải đáp về giao hàng, đổi trả. Mẹ cứ nhắn nhé!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Luôn cuộn xuống tin nhắn mới nhất
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  async function ask(question: string) {
    if (!question.trim() || loading) return;

    // Gửi kèm vài lượt trước để trợ lý nhớ tuổi, số đo của bé
    const history = messages
      .slice(1)
      .slice(-6)
      .map(({ role, text }) => ({ role, text }));

    setMessages((current) => [...current, { role: "user", text: question }]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/tu-van", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Không gọi được trợ lý");
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", text: data.reply, products: data.products },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text:
            error instanceof Error && error.message.includes("nhanh quá")
              ? error.message
              : "Xin lỗi mẹ, shop chưa trả lời được lúc này. Mẹ nhắn Zalo hoặc gọi hotline để nhân viên hỗ trợ ngay nhé.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const heightClass = variant === "widget" ? "h-96" : "h-[26rem]";

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
      <div
        ref={scrollRef}
        className={`${heightClass} space-y-3 overflow-y-auto p-4`}
      >
        {messages.map((message, index) => (
          <div key={index}>
            <div
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                  message.role === "user"
                    ? "bg-brand-500 text-white"
                    : "bg-surface text-ink"
                }`}
              >
                {message.text}
              </div>
            </div>

            {message.products && message.products.length > 0 && (
              <ul className="mt-2 space-y-2">
                {message.products.map((product) => (
                  <li key={product.id}>
                    <Link
                      href={`/san-pham/${product.slug}`}
                      className="flex gap-3 rounded-xl border border-line p-2 transition hover:border-brand-500"
                    >
                      <span className="relative size-16 shrink-0 overflow-hidden rounded-md bg-surface">
                        <Image
                          src={product.images[0] ?? "/products/placeholder.svg"}
                          alt={product.name}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block text-xs font-semibold">
                          {product.name}
                        </span>
                        <span className="mt-0.5 block text-sm font-extrabold text-accent-600">
                          {formatPrice(product.salePrice ?? product.price)}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[11px] text-muted">
                          {product.reason}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Shop đang trả lời...
          </div>
        )}

        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => ask(suggestion)}
                className="rounded-full border border-line px-3 py-1.5 text-xs text-muted transition hover:border-brand-500 hover:text-brand-500"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          ask(input);
        }}
        className="flex gap-2 border-t border-line p-3"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ví dụ: bé 2 tuổi cao 90cm mặc size nào?"
          aria-label="Nhắn cho shop"
          className="flex-1 rounded-full border border-line px-4 py-2 text-sm outline-none focus:border-brand-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
        >
          <Send className="size-4" aria-hidden />
          <span className="hidden sm:inline">Gửi</span>
        </button>
      </form>

      <p className="flex items-center gap-1.5 border-t border-line bg-surface px-3 py-2 text-[11px] text-muted">
        <Sparkles className="size-3" aria-hidden />
        Trợ lý tự động trả lời 24/7 dựa trên kho hàng và chính sách của shop.
        Cần người thật? Bấm nút Zalo nhé.
      </p>
    </div>
  );
}
