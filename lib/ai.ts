import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { buildFaqs, type Faq } from "@/lib/faq";
import { buildCatalogWhere, parseCatalogParams, parseSearchQuery } from "@/lib/catalog";
import {
  adviseSize,
  ageGroupLabel,
  genderLabel,
  occasionLabel,
  sortSizes,
} from "@/lib/kids";
import { boDau, searchTokenPattern } from "@/lib/text";

/**
 * Trợ lý chat 24/7 của Zakids: trả lời câu hỏi về size, giao hàng, đổi trả
 * và gợi ý mẫu còn hàng.
 *
 * Luôn trả lời được: chưa cấu hình ANTHROPIC_API_KEY hoặc gọi API lỗi thì rơi
 * về trả lời theo bộ câu hỏi thường gặp và tìm sản phẩm theo từ khoá.
 */

const MODEL = "claude-opus-5-5";

export function isAiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

function client(): Anthropic {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

const AssistantSchema = z.object({
  reply: z
    .string()
    .describe("Câu trả lời cho khách, tiếng Việt, 1-4 câu, giọng thân thiện"),
  recommendations: z
    .array(
      z.object({
        productId: z.string().describe("id chính xác lấy từ danh sách sản phẩm"),
        reason: z
          .string()
          .describe("Một câu ngắn: vì sao mẫu này hợp với bé, nêu size nên chọn nếu biết"),
      }),
    )
    .describe("Tối đa 3 sản phẩm; để mảng rỗng nếu khách chỉ hỏi chính sách hoặc không có mẫu hợp"),
});

export type AiRecommendation = z.infer<typeof AssistantSchema>;

const PRODUCT_SELECT = {
  id: true,
  name: true,
  price: true,
  salePrice: true,
  gender: true,
  ageGroups: true,
  occasions: true,
  material: true,
  shortDescription: true,
  category: { select: { name: true } },
  variants: { where: { stock: { gt: 0 } }, select: { size: true, color: true } },
} as const;

type Candidate = {
  id: string;
  name: string;
  price: number;
  salePrice: number | null;
  gender: string;
  ageGroups: string[];
  occasions: string[];
  material: string | null;
  shortDescription: string | null;
  category: { name: string };
  variants: { size: string; color: string }[];
};

/** Đọc chiều cao, cân nặng trong câu hỏi: "bé cao 95cm nặng 14kg", "1m05, 18 ký" */
export function docSoDo(question: string): { heightCm: number | null; weightKg: number | null } {
  const text = boDau(question).replace(",", ".");
  const met = text.match(/(\d)\s*m\s*(\d{1,2})\b/);
  const cm = text.match(/(\d{2,3})\s*(cm|phan)\b/) ?? text.match(/cao\s*(\d{2,3})\b/);
  const kg = text.match(/(\d{1,2}(?:\.\d)?)\s*(kg|ky|ki|can)\b/) ?? text.match(/nang\s*(\d{1,2}(?:\.\d)?)\b/);

  const heightCm = met
    ? Number(met[1]) * 100 + Number(met[2].padEnd(2, "0"))
    : cm
      ? Number(cm[1])
      : null;
  return { heightCm, weightKg: kg ? Number(kg[1]) : null };
}

async function findCandidates(question: string): Promise<Candidate[]> {
  const { tokens, ageGroups } = parseSearchQuery(question);
  const base = buildCatalogWhere(parseCatalogParams({}));

  // Ưu tiên mẫu khớp từ khoá; câu hỏi chung chung thì đưa danh sách bán chạy
  const matches = tokens.length
    ? await prisma.product.findMany({
        where: {
          AND: [
            base,
            ...(ageGroups.length ? [{ ageGroups: { hasSome: ageGroups } }] : []),
            { OR: tokens.map((token) => ({ searchText: { contains: searchTokenPattern(token) } })) },
          ],
        },
        orderBy: { soldCount: "desc" },
        take: 30,
        select: PRODUCT_SELECT,
      })
    : [];

  if (matches.length >= 5) return matches;

  const popular = await prisma.product.findMany({
    where: {
      AND: [base, ...(ageGroups.length ? [{ ageGroups: { hasSome: ageGroups } }] : [])],
    },
    orderBy: [{ isFeatured: "desc" }, { soldCount: "desc" }],
    take: 20,
    select: PRODUCT_SELECT,
  });
  const seen = new Set(matches.map((item) => item.id));
  return [...matches, ...popular.filter((item) => !seen.has(item.id))];
}

function catalogToText(products: Candidate[]): string {
  return products
    .map((product) => {
      const sizes = sortSizes(product.variants.map((v) => v.size));
      const colors = [...new Set(product.variants.map((v) => v.color).filter(Boolean))];
      return [
        `id: ${product.id}`,
        `Tên: ${product.name}`,
        `Loại: ${product.category.name}`,
        `Dành cho: ${genderLabel(product.gender)}`,
        `Tuổi: ${product.ageGroups.map(ageGroupLabel).join(", ")}`,
        product.occasions.length ? `Dịp: ${product.occasions.map(occasionLabel).join(", ")}` : null,
        `Giá: ${formatPrice(product.salePrice ?? product.price)}`,
        sizes.length ? `Size còn hàng: ${sizes.join(", ")}` : "Tạm hết hàng",
        colors.length ? `Màu: ${colors.join(", ")}` : null,
        product.material ? `Chất liệu: ${product.material}` : null,
        product.shortDescription ? `Mô tả: ${product.shortDescription}` : null,
      ]
        .filter(Boolean)
        .join(" | ");
    })
    .join("\n");
}

function systemPrompt(faqs: Faq[], hotline: string, zalo: string): string {
  return `Bạn là trợ lý tư vấn của Zakids — shop quần áo trẻ em từ sơ sinh đến 12 tuổi. Người nhắn thường là bố mẹ (phần lớn là mẹ) đang bận, đọc trên điện thoại.

Giọng điệu: ấm áp, gần gũi như người bán hàng tận tâm; xưng "shop", gọi khách là "mẹ" (hoặc "bố mẹ" nếu chưa rõ). Câu ngắn, đi thẳng vào việc, không dùng từ hàn lâm, tối đa một emoji.

Size ở Zakids ghi theo chiều cao của bé (cm). Khi mẹ cho chiều cao/cân nặng, dùng gợi ý size được tính sẵn trong tin nhắn (nếu có) — không tự đoán size khác. Thiếu số đo thì hỏi chiều cao và cân nặng của bé.

Chính sách của shop (chỉ trả lời theo đúng những điều này, không hứa thêm):
${faqs.map((faq) => `- ${faq.q} ${faq.a}`).join("\n")}

Quy tắc:
- CHỈ giới thiệu sản phẩm có trong danh sách được cung cấp, chỉ mẫu còn size hợp với bé. Không bịa tên, giá, chất liệu hay size.
- Câu hỏi về chính sách thì trả lời ngắn, không cần gợi ý sản phẩm.
- Câu nào ngoài phạm vi trên (khiếu nại đơn cụ thể, sức khoẻ của bé, chuyện ngoài mua sắm) thì mời mẹ nhắn Zalo ${zalo} hoặc gọi ${hotline} để nhân viên hỗ trợ.
- Không hỏi hay ghi lại số điện thoại, địa chỉ của khách trong khung chat.`;
}

/** Trả lời theo bộ câu hỏi thường gặp khi không dùng được AI. */
function matchFaq(question: string, faqs: Faq[]): Faq | null {
  const text = boDau(question);
  let best: { faq: Faq; score: number } | null = null;
  for (const faq of faqs) {
    const score = faq.keywords.reduce((sum, kw) => sum + (text.includes(kw) ? kw.length : 0), 0);
    if (score > 0 && (!best || score > best.score)) best = { faq, score };
  }
  return best?.faq ?? null;
}

function fallbackAnswer(
  question: string,
  candidates: Candidate[],
  faqs: Faq[],
  hotline: string,
): AiRecommendation {
  const { heightCm, weightKg } = docSoDo(question);
  const advice = heightCm ? adviseSize({ heightCm, weightKg }) : null;
  const faq = matchFaq(question, faqs);
  const { tokens } = parseSearchQuery(question);

  const phan: string[] = [];
  if (advice) {
    phan.push(
      `Bé cao ${heightCm} cm${weightKg ? `, nặng ${weightKg} kg` : ""} thì mẹ chọn size ${advice.size} nhé${
        advice.roomier ? ` (muốn mặc lâu hơn thì size ${advice.roomier})` : ""
      }.`,
    );
  } else if (faq) {
    phan.push(faq.a);
  }

  // Chấm điểm sản phẩm theo số từ khoá khớp tên/mô tả
  const scored = candidates
    .map((product) => {
      const hay = boDau(`${product.name} ${product.category.name} ${product.material ?? ""} ${product.shortDescription ?? ""}`);
      const score = tokens.filter((token) => token.length > 1 && hay.includes(token)).length;
      const fits = !advice || product.variants.some((v) => v.size === advice.size);
      return { product, score, fits };
    })
    .filter((item) => item.score > 0 && item.fits)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (scored.length > 0) {
    phan.push("Shop gợi ý mấy mẫu còn hàng bên dưới, mẹ xem thử nha.");
  }
  if (phan.length === 0) {
    phan.push(
      `Mẹ cho shop biết bé mấy tuổi, cao và nặng bao nhiêu, cần đồ cho dịp gì nhé — hoặc gọi ${hotline} để nhân viên tư vấn ngay.`,
    );
  }

  return {
    reply: phan.join(" "),
    recommendations: scored.map(({ product }) => ({
      productId: product.id,
      reason: advice
        ? `Còn size ${advice.size}, ${product.material ?? "vải mềm"}.`
        : `${product.category.name}, ${product.ageGroups.map(ageGroupLabel).join(", ")}.`,
    })),
  };
}

export type ChatTurn = { role: "user" | "assistant"; text: string };

/**
 * Trả lời một câu hỏi của khách. `history` là vài lượt chat gần nhất để trợ
 * lý hiểu "bé nhà mình" là bé nào.
 */
export async function recommendProducts(
  question: string,
  history: ChatTurn[] = [],
): Promise<{ result: AiRecommendation; usedAi: boolean }> {
  const [settings, candidates] = await Promise.all([
    getSettings(),
    findCandidates([...history.filter((t) => t.role === "user").map((t) => t.text), question].join(" ")),
  ]);
  const faqs = buildFaqs(settings);
  const fallback = () => fallbackAnswer(question, candidates, faqs, settings.hotlineChinh);

  if (!isAiConfigured()) return { result: fallback(), usedAi: false };

  // Size tính bằng code, không để mô hình tự đoán
  const soDo = docSoDo([...history.map((t) => t.text), question].join(" "));
  const advice = soDo.heightCm
    ? adviseSize({ heightCm: soDo.heightCm, weightKg: soDo.weightKg })
    : null;
  const goiYSize = advice
    ? `\n\n(Gợi ý size tính sẵn từ số đo bé ${soDo.heightCm} cm${soDo.weightKg ? `, ${soDo.weightKg} kg` : ""}: size ${advice.size}${advice.roomier ? `, size rộng hơn ${advice.roomier}` : ""}.)`
    : "";

  try {
    const response = await client().beta.messages.parse({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      // Mô hình từ chối thì máy chủ tự thử lại trên mô hình dự phòng
      fallbacks: "default",
      // Chat tư vấn cần nhanh, chọn trong danh sách có sẵn: không cần suy luận sâu
      output_config: { effort: "low", format: betaZodOutputFormat(AssistantSchema) },
      system: systemPrompt(faqs, settings.hotlineChinh, settings.zalo),
      messages: [
        ...history.slice(-6).map((turn) => ({ role: turn.role, content: turn.text })),
        {
          role: "user" as const,
          content: `Danh sách mẫu đang bán:\n${catalogToText(candidates)}\n\nKhách hỏi: "${question}"${goiYSize}`,
        },
      ],
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return { result: fallback(), usedAi: false };
    }

    // Chặn id không có thật trong danh sách
    const validIds = new Set(candidates.map((product) => product.id));
    return {
      result: {
        reply: response.parsed_output.reply,
        recommendations: response.parsed_output.recommendations
          .filter((item) => validIds.has(item.productId))
          .slice(0, 3),
      },
      usedAi: true,
    };
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      console.error(`Gọi AI tư vấn thất bại (${error.status}):`, error.message);
    } else {
      console.error("Gọi AI tư vấn thất bại:", error);
    }
    return { result: fallback(), usedAi: false };
  }
}

/** Sinh mô tả bán hàng cho sản phẩm — nút "Viết mô tả bằng AI" trong trang quản trị. */
export async function generateProductDescription(input: {
  name: string;
  categoryName: string;
  brandName?: string | null;
  specs: Record<string, string>;
  price: number;
}): Promise<{ text: string; usedAi: boolean }> {
  if (!isAiConfigured()) return { text: "", usedAi: false };

  const specsText = Object.entries(input.specs)
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");

  try {
    const response = await client().beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system:
        "Bạn viết mô tả sản phẩm cho Zakids, shop quần áo trẻ em. Người đọc là bố mẹ. Giọng ấm áp, cụ thể, không sáo rỗng, không phóng đại, không bịa thông tin.",
      messages: [
        {
          role: "user",
          content: `Viết đoạn mô tả cho trang chi tiết sản phẩm.

Tên sản phẩm: ${input.name}
Danh mục: ${input.categoryName}
${input.brandName ? `Thương hiệu: ${input.brandName}` : ""}
Giá bán: ${formatPrice(input.price)}
Thông tin:
${specsText}

Yêu cầu:
- 3-5 câu, một đoạn liền mạch, không gạch đầu dòng.
- Nói bé mặc có thoải mái không, hợp dịp nào, vì sao mẹ nên chọn — dựa trên thông tin thật ở trên.
- Không bịa thêm chất liệu, chứng nhận hay số đo không có trong danh sách.
- Chỉ trả về đoạn mô tả, không thêm tiêu đề hay lời dẫn.`,
        },
      ],
    });

    if (response.stop_reason === "refusal") return { text: "", usedAi: false };

    const text = response.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("\n")
      .trim();

    return { text, usedAi: Boolean(text) };
  } catch (error) {
    console.error("Gọi AI sinh mô tả thất bại:", error);
    return { text: "", usedAi: false };
  }
}
