import Link from "next/link";
import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { getSettings, zaloHref } from "@/lib/settings";
import { buildFaqs, FAQ_TOPICS } from "@/lib/faq";

export const metadata: Metadata = {
  title: "Hỏi đáp",
  description: "Chọn size, giao hàng, đổi trả, thanh toán — những câu bố mẹ hay hỏi nhất.",
};

export default async function FaqPage() {
  const settings = await getSettings();
  const faqs = buildFaqs(settings);

  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <h1 className="text-2xl font-extrabold">Bố mẹ hay hỏi</h1>
      <p className="mt-1 text-sm text-muted">
        Không thấy câu mẹ cần? Nhắn Zalo shop, có người trả lời ngay.
      </p>

      <nav className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4" aria-label="Chủ đề">
        {FAQ_TOPICS.map((topic) => (
          <a
            key={topic.code}
            href={`#${topic.code}`}
            className="shrink-0 rounded-full bg-cream-100 px-3.5 py-2 text-sm font-semibold hover:bg-cream-200"
          >
            {topic.emoji} {topic.label}
          </a>
        ))}
      </nav>

      {FAQ_TOPICS.map((topic) => (
        <section key={topic.code} id={topic.code} className="mt-6 scroll-mt-32">
          <h2 className="text-lg font-extrabold">
            {topic.emoji} {topic.label}
          </h2>
          <div className="mt-2 space-y-2">
            {faqs
              .filter((faq) => faq.topic === topic.code)
              .map((faq) => (
                <details key={faq.q} className="group rounded-2xl border border-line bg-white p-4 open:bg-cream-50">
                  <summary className="cursor-pointer list-none font-bold marker:hidden">
                    <span className="flex items-start justify-between gap-3">
                      {faq.q}
                      <span className="text-brand-600 transition group-open:rotate-45" aria-hidden>
                        +
                      </span>
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed">{faq.a}</p>
                </details>
              ))}
          </div>
        </section>
      ))}

      <div className="mt-8 flex flex-wrap gap-2">
        <a
          href={zaloHref(settings.zalo)}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-white"
        >
          <MessageCircle className="size-4" aria-hidden />
          Nhắn Zalo shop
        </a>
        <Link href="/goi-y-size" className="rounded-full border border-line px-5 py-2.5 text-sm font-bold">
          Gợi ý size
        </Link>
        <Link href="/doi-size" className="rounded-full border border-line px-5 py-2.5 text-sm font-bold">
          Đổi size online
        </Link>
      </div>
    </div>
  );
}
