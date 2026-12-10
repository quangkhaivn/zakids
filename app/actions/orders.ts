"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { generateOrderCode } from "@/lib/format";
import { createPaymentUrl, isVnpayConfigured } from "@/lib/payments/vnpay";
import { getSettings, calculateShippingFee } from "@/lib/settings";
import { guiEmailDonMoi } from "@/lib/order-email";
import { layDealTheoSanPham, ghiNhanBanDeal } from "@/lib/flash-sale";
import { variantLabel } from "@/lib/kids";

class HetHangError extends Error {}


export type CheckoutResult =
  | { ok: true; orderCode: string; paymentUrl?: string }
  | { ok: false; error: string };

export type CouponPreview =
  | { ok: true; code: string; discount: number; description: string | null }
  | { ok: false; error: string };

/** Kiểm tra mã giảm giá trước khi đặt hàng để khách thấy ngay số tiền được giảm. */
export async function previewCouponAction(
  rawCode: string,
  subtotal: number,
): Promise<CouponPreview> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, error: "Bạn chưa nhập mã giảm giá." };

  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.isActive) {
    return { ok: false, error: "Mã giảm giá không tồn tại." };
  }

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    return { ok: false, error: "Mã giảm giá chưa tới ngày áp dụng." };
  }
  if (coupon.endsAt && coupon.endsAt < now) {
    return { ok: false, error: "Mã giảm giá đã hết hạn." };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, error: "Mã giảm giá đã hết lượt sử dụng." };
  }
  if (subtotal < coupon.minOrder) {
    return {
      ok: false,
      error: `Mã này áp dụng cho đơn từ ${coupon.minOrder.toLocaleString("vi-VN")}₫.`,
    };
  }

  const discount =
    coupon.type === "PERCENT"
      ? Math.min(
          Math.floor((subtotal * coupon.value) / 100),
          coupon.maxDiscount ?? Number.MAX_SAFE_INTEGER,
        )
      : coupon.value;

  return {
    ok: true,
    code: coupon.code,
    discount: Math.min(discount, subtotal),
    description: coupon.description,
  };
}

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Vui lòng nhập họ tên người nhận"),
  customerPhone: z
    .string()
    .trim()
    .regex(/^0\d{9,10}$/, "Số điện thoại không hợp lệ (ví dụ 0912345678)"),
  customerEmail: z
    .string()
    .trim()
    .email("Email không hợp lệ")
    .optional()
    .or(z.literal("")),
  province: z.string().trim().min(1, "Vui lòng nhập tỉnh/thành phố"),
  district: z.string().trim().min(1, "Vui lòng nhập quận/huyện"),
  ward: z.string().trim().min(1, "Vui lòng nhập phường/xã"),
  street: z.string().trim().min(3, "Vui lòng nhập số nhà, tên đường"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  paymentMethod: z.enum(["COD", "VNPAY", "BANK_TRANSFER"]),
  couponCode: z.string().trim().optional().or(z.literal("")),
  giftWrap: z.boolean().default(false),
  giftMessage: z.string().trim().max(200).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().positive().max(20),
      }),
    )
    .min(1, "Giỏ hàng đang trống"),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export async function createOrderAction(
  input: CheckoutInput,
): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const data = parsed.data;

  if (data.paymentMethod === "VNPAY" && !isVnpayConfigured()) {
    return {
      ok: false,
      error:
        "Thanh toán VNPay chưa được cấu hình. Bạn vui lòng chọn COD hoặc chuyển khoản.",
    };
  }

  // Luôn lấy lại giá và tồn kho từ cơ sở dữ liệu, không tin trình duyệt
  const variants = await prisma.productVariant.findMany({
    where: {
      id: { in: data.items.map((item) => item.variantId) },
      product: { status: "ACTIVE" },
    },
    select: {
      id: true,
      size: true,
      color: true,
      stock: true,
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          images: true,
          price: true,
          salePrice: true,
        },
      },
    },
  });

  const variantById = new Map(variants.map((variant) => [variant.id, variant]));

  // Giá giờ vàng do máy chủ tra lại, không lấy theo giá trình duyệt gửi lên.
  // Khách mở trang từ trước, đồng hồ đã hết giờ thì phải tính giá thường.
  const dealTheoSanPham = await layDealTheoSanPham(
    variants.map((variant) => variant.product.id),
  );
  // Suất giờ vàng tính theo mẫu, không theo size: cộng dồn mọi size của một
  // mẫu trong giỏ để không vượt quá số suất còn lại
  const daDungTheoSanPham = new Map<string, number>();
  const daDungDeal: { productId: string; quantity: number }[] = [];

  const lines: {
    productId: string;
    variantId: string;
    size: string;
    color: string;
    productName: string;
    productSlug: string;
    productImage: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[] = [];

  for (const item of data.items) {
    const variant = variantById.get(item.variantId);
    if (!variant) {
      return {
        ok: false,
        error: "Một sản phẩm trong giỏ không còn được bán. Vui lòng kiểm tra lại giỏ hàng.",
      };
    }
    const product = variant.product;
    if (variant.stock < item.quantity) {
      return {
        ok: false,
        error:
          variant.stock === 0
            ? `"${product.name}" ${variantLabel(variant.size, variant.color)} vừa hết hàng. Bạn chọn size khác giúp shop nhé.`
            : `"${product.name}" ${variantLabel(variant.size, variant.color)} chỉ còn ${variant.stock} chiếc.`,
      };
    }

    const giaThuong = product.salePrice ?? product.price;
    const deal = dealTheoSanPham.get(product.id);

    // Chỉ lấy giá deal khi còn đủ suất cho cả số lượng khách mua, và khi giá
    // deal thật sự rẻ hơn giá đang bán
    const daDung = daDungTheoSanPham.get(product.id) ?? 0;
    const dungDeal =
      deal !== undefined &&
      deal.conLai - daDung >= item.quantity &&
      deal.dealPrice < giaThuong;

    const unitPrice = dungDeal ? deal.dealPrice : giaThuong;
    if (dungDeal) {
      daDungDeal.push({ productId: product.id, quantity: item.quantity });
      daDungTheoSanPham.set(product.id, daDung + item.quantity);
    }

    lines.push({
      productId: product.id,
      variantId: variant.id,
      size: variant.size,
      color: variant.color,
      productName: product.name,
      productSlug: product.slug,
      productImage: product.images[0] ?? null,
      unitPrice,
      quantity: item.quantity,
      lineTotal: unitPrice * item.quantity,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);

  // Mã giảm giá
  let discount = 0;
  let appliedCoupon: string | null = null;

  if (data.couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: data.couponCode.toUpperCase() },
    });

    const now = new Date();
    const usable =
      coupon &&
      coupon.isActive &&
      subtotal >= coupon.minOrder &&
      (!coupon.startsAt || coupon.startsAt <= now) &&
      (!coupon.endsAt || coupon.endsAt >= now) &&
      (coupon.usageLimit === null || coupon.usedCount < coupon.usageLimit);

    if (!usable) {
      return {
        ok: false,
        error: "Mã giảm giá không hợp lệ hoặc chưa đủ điều kiện áp dụng.",
      };
    }

    discount =
      coupon.type === "PERCENT"
        ? Math.min(
            Math.floor((subtotal * coupon.value) / 100),
            coupon.maxDiscount ?? Number.MAX_SAFE_INTEGER,
          )
        : coupon.value;
    discount = Math.min(discount, subtotal);
    appliedCoupon = coupon.code;
  }

  // Phí giao hàng lấy từ thiết lập website để nhân viên đổi được mà không sửa mã
  const settings = await getSettings();
  const shippingFee = calculateShippingFee(subtotal - discount, settings);
  const giftFee = data.giftWrap ? settings.phiGoiQua : 0;
  const total = subtotal - discount + shippingFee + giftFee;

  const session = await getSession();
  const orderCode = generateOrderCode();

  try {
    await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          code: orderCode,
          userId: session?.id ?? null,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: data.customerEmail || null,
          province: data.province,
          district: data.district,
          ward: data.ward,
          street: data.street,
          note: data.note || null,
          subtotal,
          shippingFee,
          discount,
          total,
          couponCode: appliedCoupon,
          giftWrap: data.giftWrap,
          giftMessage: data.giftWrap ? data.giftMessage || null : null,
          giftFee,
          paymentMethod: data.paymentMethod,
          // Đơn VNPay giữ trạng thái chưa thanh toán tới khi cổng xác nhận
          paymentStatus: "UNPAID",
          status: "PENDING",
          items: { create: lines },
        },
      });

      // Trừ tồn kho của đúng size, cộng số đã bán, đồng thời ghi sổ xuất kho.
      // Điều kiện stock >= số lượng nằm ngay trong câu lệnh cập nhật: hai mẹ
      // cùng bấm mua chiếc size 90 cuối cùng thì chỉ một người được.
      for (const line of lines) {
        const tru = await tx.productVariant.updateMany({
          where: { id: line.variantId, stock: { gte: line.quantity } },
          data: { stock: { decrement: line.quantity } },
        });
        if (tru.count === 0) {
          throw new HetHangError(`${line.productName} ${variantLabel(line.size, line.color)}`);
        }

        const updated = await tx.product.update({
          where: { id: line.productId },
          data: {
            stock: { decrement: line.quantity },
            soldCount: { increment: line.quantity },
          },
          select: { stock: true },
        });

        await tx.stockMovement.create({
          data: {
            productId: line.productId,
            type: "SALE",
            quantity: -line.quantity,
            stockAfter: updated.stock,
            variantLabel: variantLabel(line.size, line.color),
            orderId: created.id,
            note: `Xuất bán theo đơn ${orderCode}`,
          },
        });
      }

      // Trừ suất giờ vàng trong cùng giao dịch, để hai khách bấm mua cùng lúc
      // không cùng lấy được suất cuối cùng
      for (const item of daDungDeal) {
        await ghiNhanBanDeal(tx, item.productId, item.quantity);
      }

      if (appliedCoupon) {
        await tx.coupon.update({
          where: { code: appliedCoupon },
          data: { usedCount: { increment: 1 } },
        });
      }
    });
  } catch (error) {
    if (error instanceof HetHangError) {
      return {
        ok: false,
        error: `"${error.message}" vừa có người mua mất chiếc cuối. Bạn chọn size khác giúp shop nhé.`,
      };
    }
    console.error("Tạo đơn hàng thất bại:", error);
    return {
      ok: false,
      error: `Không tạo được đơn hàng. Bạn thử lại hoặc gọi hotline ${settings.hotlineChinh}.`,
    };
  }

  // Đơn đã vào sổ. Gửi thư xác nhận cho khách và báo đơn mới cho cửa hàng —
  // hàm này tự nuốt mọi lỗi nên không ảnh hưởng tới kết quả đặt hàng.
  await guiEmailDonMoi(orderCode);

  if (data.paymentMethod === "VNPAY") {
    const headerList = await headers();
    const forwardedFor = headerList.get("x-forwarded-for");
    const ipAddress = forwardedFor?.split(",")[0].trim() || "127.0.0.1";
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

    try {
      const paymentUrl = createPaymentUrl({
        txnRef: orderCode,
        amount: total,
        orderInfo: `Thanh toan don hang ${orderCode}`,
        ipAddress,
        returnUrl: `${siteUrl}/api/payment/vnpay/return`,
      });

      return { ok: true, orderCode, paymentUrl };
    } catch (error) {
      console.error("Tạo link VNPay thất bại:", error);
      // Đơn đã tạo xong, chỉ là chưa thanh toán được — cho khách xem đơn và trả sau
      return { ok: true, orderCode };
    }
  }

  return { ok: true, orderCode };
}
