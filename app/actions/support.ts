"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { samePhone } from "@/lib/phone";
import { generateOrderCode, ORDER_STATUS_LABEL } from "@/lib/format";
import {
  EXCHANGE_REASONS,
  EXCHANGE_STATUS_LABEL,
  sortSizes,
  variantLabel,
} from "@/lib/kids";
import type { ActionResult } from "@/app/actions/admin";

/**
 * Tra cứu đơn và đổi size — khách không cần tài khoản, chỉ cần mã đơn và số
 * điện thoại đặt hàng. Cả hai phải khớp: biết mỗi mã đơn thì không xem được
 * đơn của người khác.
 */

const lookupSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6,24}$/, "Mã đơn chưa đúng, mẹ xem lại tin nhắn xác nhận nhé"),
  phone: z.string().trim().min(9, "Nhập số điện thoại đặt hàng"),
});

const KHONG_THAY =
  "Không tìm thấy đơn khớp mã và số điện thoại này. Mẹ kiểm tra lại giúp shop nhé.";

async function timDon(code: string, phone: string) {
  const order = await prisma.order.findUnique({
    where: { code },
    select: {
      id: true,
      code: true,
      customerPhone: true,
      customerName: true,
      district: true,
      province: true,
      street: true,
      ward: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      total: true,
      createdAt: true,
      completedAt: true,
      items: {
        select: {
          id: true,
          productId: true,
          productName: true,
          size: true,
          color: true,
          quantity: true,
          unitPrice: true,
          productSlug: true,
          productImage: true,
        },
      },
      exchanges: {
        orderBy: { createdAt: "desc" },
        select: {
          code: true,
          orderItemId: true,
          newSize: true,
          newColor: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });

  // Cùng một câu báo lỗi cho "sai mã" và "sai số điện thoại", để không ai
  // dò được mã đơn nào có thật.
  if (!order || !samePhone(order.customerPhone, phone)) return null;
  return order;
}

export type OrderLookup = {
  code: string;
  createdAt: string;
  status: string;
  statusLabel: string;
  paymentMethod: string;
  paid: boolean;
  total: number;
  area: string;
  items: { name: string; variant: string; quantity: number; price: number; slug: string | null; image: string | null }[];
  exchanges: { code: string; label: string; status: string; statusLabel: string; createdAt: string }[];
};

export async function traCuuDonAction(
  input: { code: string; phone: string },
): Promise<{ ok: true; order: OrderLookup } | { ok: false; error: string }> {
  const parsed = lookupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const order = await timDon(parsed.data.code, parsed.data.phone).catch(() => null);
  if (!order) return { ok: false, error: KHONG_THAY };

  return {
    ok: true,
    order: {
      code: order.code,
      createdAt: order.createdAt.toISOString(),
      status: order.status,
      statusLabel: ORDER_STATUS_LABEL[order.status] ?? order.status,
      paymentMethod: order.paymentMethod,
      paid: order.paymentStatus === "PAID",
      total: order.total,
      // Chỉ hiện quận/tỉnh, không hiện số nhà
      area: [order.district, order.province].filter(Boolean).join(", "),
      items: order.items.map((item) => ({
        name: item.productName,
        variant: variantLabel(item.size, item.color),
        quantity: item.quantity,
        price: item.unitPrice,
        slug: item.productSlug,
        image: item.productImage,
      })),
      exchanges: order.exchanges.map((item) => ({
        code: item.code,
        label: variantLabel(item.newSize, item.newColor),
        status: item.status,
        statusLabel: EXCHANGE_STATUS_LABEL[item.status] ?? item.status,
        createdAt: item.createdAt.toISOString(),
      })),
    },
  };
}

// ---------------------------------------------------------------------------
// Đổi size
// ---------------------------------------------------------------------------

export type ExchangeItem = {
  id: string;
  name: string;
  image: string | null;
  size: string | null;
  color: string | null;
  quantity: number;
  /** Đã có yêu cầu đổi đang xử lý cho món này */
  pendingCode: string | null;
  options: { size: string; color: string; stock: number }[];
};

export type ExchangeOrder = {
  code: string;
  customerName: string;
  defaultAddress: string;
  deadline: string;
  items: ExchangeItem[];
};

const DANG_XU_LY = ["MOI", "DA_HEN", "DA_LAY_HANG"] as const;

async function kiemTraHanDoi(order: { status: string; completedAt: Date | null; createdAt: Date }) {
  const settings = await getSettings();
  // Đơn cũ chưa có completedAt thì tính từ ngày đặt cộng 5 ngày giao hàng
  const moc =
    order.completedAt ?? new Date(order.createdAt.getTime() + 5 * 86_400_000);
  const han = new Date(moc.getTime() + settings.thoiGianDoiTra * 86_400_000);

  if (order.status !== "COMPLETED") {
    return {
      ok: false as const,
      error:
        order.status === "CANCELLED"
          ? "Đơn này đã huỷ nên không đổi được."
          : "Đơn chưa giao xong. Nhận hàng rồi mẹ mới gửi yêu cầu đổi size được nhé.",
    };
  }
  if (Date.now() > han.getTime()) {
    return {
      ok: false as const,
      error: `Đơn đã quá ${settings.thoiGianDoiTra} ngày đổi size miễn phí. Mẹ nhắn Zalo để shop hỗ trợ riêng nhé.`,
    };
  }
  return { ok: true as const, han };
}

export async function layDonDoiSizeAction(
  input: { code: string; phone: string },
): Promise<{ ok: true; order: ExchangeOrder } | { ok: false; error: string }> {
  const parsed = lookupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const order = await timDon(parsed.data.code, parsed.data.phone).catch(() => null);
  if (!order) return { ok: false, error: KHONG_THAY };

  const han = await kiemTraHanDoi(order);
  if (!han.ok) return han;

  const productIds = order.items
    .map((item) => item.productId)
    .filter((id): id is string => Boolean(id));
  const variants = await prisma.productVariant.findMany({
    where: { productId: { in: productIds } },
    select: { productId: true, size: true, color: true, stock: true },
  });

  return {
    ok: true,
    order: {
      code: order.code,
      customerName: order.customerName,
      defaultAddress: [order.street, order.ward, order.district, order.province]
        .filter(Boolean)
        .join(", "),
      deadline: han.han.toISOString(),
      items: order.items.map((item) => {
        const pending = order.exchanges.find(
          (ex) =>
            ex.orderItemId === item.id &&
            (DANG_XU_LY as readonly string[]).includes(ex.status),
        );
        const options = variants
          .filter((v) => v.productId === item.productId)
          .map(({ size, color, stock }) => ({ size, color, stock }));
        const thuTu = sortSizes(options.map((o) => o.size));
        options.sort((a, b) => thuTu.indexOf(a.size) - thuTu.indexOf(b.size));

        return {
          id: item.id,
          name: item.productName,
          image: item.productImage,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          pendingCode: pending?.code ?? null,
          options,
        };
      }),
    },
  };
}

const exchangeSchema = lookupSchema.extend({
  orderItemId: z.string().min(1),
  newSize: z.string().trim().min(1, "Chọn size muốn đổi"),
  newColor: z.string().trim().max(40).optional().default(""),
  reason: z.enum(EXCHANGE_REASONS.map((item) => item.code) as [string, ...string[]], {
    message: "Chọn lý do đổi",
  }),
  note: z.string().trim().max(500).optional(),
  pickupAddress: z.string().trim().min(10, "Nhập địa chỉ để shop qua lấy hàng").max(300),
  pickupTime: z.string().trim().max(100).optional(),
});

export async function guiDoiSizeAction(
  formData: FormData,
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  const parsed = exchangeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const data = parsed.data;

  try {
    const order = await timDon(data.code, data.phone);
    if (!order) return { ok: false, error: KHONG_THAY };

    const han = await kiemTraHanDoi(order);
    if (!han.ok) return han;

    const item = order.items.find((it) => it.id === data.orderItemId);
    if (!item || !item.productId) {
      return { ok: false, error: "Món hàng này không còn trong hệ thống, mẹ nhắn Zalo giúp shop nhé." };
    }

    const dangXuLy = order.exchanges.find(
      (ex) =>
        ex.orderItemId === item.id &&
        (DANG_XU_LY as readonly string[]).includes(ex.status),
    );
    if (dangXuLy) {
      return { ok: false, error: `Món này đã có yêu cầu đổi ${dangXuLy.code} đang xử lý.` };
    }

    const newColor = data.newColor || item.color || "";
    if (data.newSize === item.size && newColor === (item.color ?? "")) {
      return { ok: false, error: "Mẹ chọn size hoặc màu khác với món đang có nhé." };
    }

    const variant = await prisma.productVariant.findUnique({
      where: {
        productId_size_color: {
          productId: item.productId,
          size: data.newSize,
          color: newColor,
        },
      },
      select: { stock: true },
    });
    if (!variant) return { ok: false, error: "Mẫu này không có size/màu đó." };
    if (variant.stock <= 0) {
      return {
        ok: false,
        error: "Size này vừa hết hàng. Mẹ chọn size khác hoặc nhắn Zalo để shop báo khi có lại.",
      };
    }

    // Mã có tiền tố DS để nhân viên nhìn là biết phiếu đổi size, không lẫn
    // với mã đơn hàng
    const code = generateOrderCode("DS");
    await prisma.exchangeRequest.create({
      data: {
        code,
        orderId: order.id,
        orderItemId: item.id,
        customerPhone: order.customerPhone,
        currentSize: item.size,
        newSize: data.newSize,
        newColor: newColor || null,
        reason: data.reason,
        note: data.note || null,
        pickupAddress: data.pickupAddress,
        pickupTime: data.pickupTime || null,
      },
    });

    revalidatePath("/admin/doi-size");
    return { ok: true, code };
  } catch (error) {
    console.error("Tạo yêu cầu đổi size thất bại:", error);
    return { ok: false, error: "Chưa gửi được yêu cầu, mẹ thử lại sau ít phút nhé." };
  }
}

// ---------------------------------------------------------------------------
// Nhân viên xử lý yêu cầu đổi size
// ---------------------------------------------------------------------------

const capNhatSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["MOI", "DA_HEN", "DA_LAY_HANG", "HOAN_TAT", "TU_CHOI"]),
  staffNote: z.string().trim().max(1000).optional(),
});

export async function capNhatDoiSizeAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("doi-size");
  const parsed = capNhatSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ." };

  try {
    const request = await prisma.exchangeRequest.update({
      where: { id: parsed.data.id },
      data: {
        status: parsed.data.status,
        staffNote: parsed.data.staffNote || null,
      },
      select: { code: true },
    });

    await prisma.adminActivityLog
      .create({
        data: {
          userId: admin.id,
          action: "DOI_SIZE",
          entityType: "ExchangeRequest",
          entityId: parsed.data.id,
          description: `Cập nhật phiếu đổi size ${request.code}: ${EXCHANGE_STATUS_LABEL[parsed.data.status]}`,
        },
      })
      .catch(() => null);

    revalidatePath("/admin/doi-size");
    return { ok: true, message: "Đã cập nhật phiếu đổi size." };
  } catch (error) {
    console.error("Cập nhật đổi size thất bại:", error);
    return { ok: false, error: "Không cập nhật được phiếu này." };
  }
}
