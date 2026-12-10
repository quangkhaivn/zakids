import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { PRODUCT_CARD_SELECT } from "@/lib/product-card";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { recommendProducts } from "@/lib/ai";

const requestSchema = z.object({
  question: z.string().trim().min(2).max(500),
  sessionId: z.string().trim().max(64).optional(),
  // Vài lượt chat trước để trợ lý nhớ bé bao nhiêu tuổi, cao bao nhiêu
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(1500),
      }),
    )
    .max(10)
    .optional(),
});

export async function POST(request: NextRequest) {
  // Mỗi câu hỏi có thể tốn tiền gọi AI: chặn một máy hỏi dồn dập
  if (!rateLimit(`ai:${clientIp(request.headers)}`, 20, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Mẹ hỏi nhanh quá, đợi vài phút rồi nhắn tiếp giúp shop nhé." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Mẹ nhắn dài hơn một chút giúp shop nhé." },
      { status: 400 },
    );
  }

  const { question, sessionId, history } = parsed.data;
  const { result, usedAi } = await recommendProducts(question, history);

  // Lấy thông tin hiển thị cho các sản phẩm được gợi ý
  const productIds = result.recommendations.map((item) => item.productId);
  const products =
    productIds.length > 0
      ? await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: PRODUCT_CARD_SELECT,
        })
      : [];

  const productById = new Map(products.map((product) => [product.id, product]));

  // Ghi lại để trang quản trị biết khách đang hỏi gì
  try {
    await prisma.aiConsultLog.create({
      data: {
        sessionId: sessionId ?? "khach-vang-lai",
        question,
        answer: result.reply,
        recommendedProducts: productIds,
      },
    });
  } catch (error) {
    console.error("Không ghi được nhật ký tư vấn:", error);
  }

  return NextResponse.json({
    reply: result.reply,
    usedAi,
    products: result.recommendations
      .map((item) => {
        const product = productById.get(item.productId);
        if (!product) return null;
        return { ...product, reason: item.reason };
      })
      .filter(Boolean),
  });
}
