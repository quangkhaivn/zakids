import "server-only";

import crypto from "node:crypto";

/**
 * Tích hợp cổng thanh toán VNPay (chuẩn pay 2.1.0).
 *
 * Cần 2 giá trị lấy từ tài khoản merchant VNPay, khai trong .env:
 *   VNP_TMN_CODE      — mã website do VNPay cấp
 *   VNP_HASH_SECRET   — chuỗi bí mật để ký dữ liệu
 *
 * Khi chưa có, isVnpayConfigured() trả về false và website tự ẩn phương thức
 * thanh toán online, chỉ còn COD và chuyển khoản.
 */

export function isVnpayConfigured(): boolean {
  return Boolean(process.env.VNP_TMN_CODE && process.env.VNP_HASH_SECRET);
}

/** Giờ Việt Nam (GMT+7) theo định dạng yyyyMMddHHmmss mà VNPay yêu cầu. */
function formatVnpDate(date: Date): string {
  const vietnamTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, "0");

  return [
    vietnamTime.getUTCFullYear(),
    pad(vietnamTime.getUTCMonth() + 1),
    pad(vietnamTime.getUTCDate()),
    pad(vietnamTime.getUTCHours()),
    pad(vietnamTime.getUTCMinutes()),
    pad(vietnamTime.getUTCSeconds()),
  ].join("");
}

/**
 * Chuẩn hoá tham số trước khi ký: sắp xếp theo tên, mã hoá giá trị và thay
 * khoảng trắng bằng dấu "+". Đây đúng là cách VNPay tính chữ ký — sai một bước
 * là cổng báo "chữ ký không hợp lệ".
 */
function buildSignData(params: Record<string, string>): string {
  return Object.keys(params)
    .sort()
    .map(
      (key) =>
        `${key}=${encodeURIComponent(params[key]).replace(/%20/g, "+")}`,
    )
    .join("&");
}

function sign(signData: string, secret: string): string {
  return crypto
    .createHmac("sha512", secret)
    .update(Buffer.from(signData, "utf-8"))
    .digest("hex");
}

export type CreatePaymentUrlInput = {
  /** Mã tham chiếu giao dịch, phải là duy nhất — dùng mã đơn hàng */
  txnRef: string;
  /** Số tiền tính bằng đồng (VNPay nhận đơn vị x100) */
  amount: number;
  orderInfo: string;
  /** IP của khách, lấy từ header request */
  ipAddress: string;
  returnUrl: string;
  locale?: "vn" | "en";
};

export function createPaymentUrl(input: CreatePaymentUrlInput): string {
  const tmnCode = process.env.VNP_TMN_CODE;
  const hashSecret = process.env.VNP_HASH_SECRET;
  const gatewayUrl =
    process.env.VNP_URL ??
    "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";

  if (!tmnCode || !hashSecret) {
    throw new Error(
      "Chưa cấu hình VNP_TMN_CODE / VNP_HASH_SECRET trong .env nên không tạo được link thanh toán.",
    );
  }

  const now = new Date();
  // Hết hạn sau 15 phút để đơn treo tự huỷ ở phía cổng
  const expire = new Date(now.getTime() + 15 * 60 * 1000);

  const params: Record<string, string> = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: tmnCode,
    vnp_Amount: String(Math.round(input.amount) * 100),
    vnp_CurrCode: "VND",
    vnp_TxnRef: input.txnRef,
    vnp_OrderInfo: input.orderInfo,
    vnp_OrderType: "other",
    vnp_Locale: input.locale ?? "vn",
    vnp_ReturnUrl: input.returnUrl,
    vnp_IpAddr: input.ipAddress,
    vnp_CreateDate: formatVnpDate(now),
    vnp_ExpireDate: formatVnpDate(expire),
  };

  const signData = buildSignData(params);
  const secureHash = sign(signData, hashSecret);

  return `${gatewayUrl}?${signData}&vnp_SecureHash=${secureHash}`;
}

export type VnpayVerifyResult = {
  isValid: boolean;
  isSuccess: boolean;
  txnRef: string | null;
  transactionNo: string | null;
  amount: number | null;
  responseCode: string | null;
  message: string;
};

/** Ý nghĩa mã lỗi hay gặp, để hiển thị cho khách bằng tiếng Việt. */
const RESPONSE_MESSAGES: Record<string, string> = {
  "00": "Giao dịch thành công",
  "07": "Giao dịch bị nghi ngờ gian lận",
  "09": "Thẻ/tài khoản chưa đăng ký dịch vụ InternetBanking",
  "10": "Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần",
  "11": "Đã hết hạn chờ thanh toán",
  "12": "Thẻ/tài khoản bị khoá",
  "13": "Nhập sai mật khẩu xác thực (OTP)",
  "24": "Khách hàng huỷ giao dịch",
  "51": "Tài khoản không đủ số dư",
  "65": "Tài khoản đã vượt hạn mức giao dịch trong ngày",
  "75": "Ngân hàng thanh toán đang bảo trì",
  "79": "Nhập sai mật khẩu thanh toán quá số lần quy định",
  "99": "Lỗi không xác định",
};

/**
 * Kiểm tra chữ ký dữ liệu VNPay trả về.
 * Luôn phải xác thực chữ ký trước khi tin bất kỳ thông tin nào trong đó —
 * người dùng có thể tự sửa tham số trên thanh địa chỉ.
 */
export function verifyReturnParams(
  searchParams: URLSearchParams,
): VnpayVerifyResult {
  const hashSecret = process.env.VNP_HASH_SECRET;
  const receivedHash = searchParams.get("vnp_SecureHash");

  const params: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    if (key !== "vnp_SecureHash" && key !== "vnp_SecureHashType") {
      params[key] = value;
    }
  });

  const responseCode = searchParams.get("vnp_ResponseCode");
  const amountRaw = searchParams.get("vnp_Amount");

  const base: VnpayVerifyResult = {
    isValid: false,
    isSuccess: false,
    txnRef: searchParams.get("vnp_TxnRef"),
    transactionNo: searchParams.get("vnp_TransactionNo"),
    amount: amountRaw ? Number(amountRaw) / 100 : null,
    responseCode,
    message: RESPONSE_MESSAGES[responseCode ?? ""] ?? "Giao dịch không thành công",
  };

  if (!hashSecret || !receivedHash) {
    return { ...base, message: "Thiếu thông tin xác thực giao dịch" };
  }

  const expectedHash = sign(buildSignData(params), hashSecret);

  // So sánh theo thời gian hằng định để không lộ thông tin qua thời gian phản hồi
  const isValid =
    expectedHash.length === receivedHash.length &&
    crypto.timingSafeEqual(
      Buffer.from(expectedHash, "utf-8"),
      Buffer.from(receivedHash, "utf-8"),
    );

  if (!isValid) {
    return { ...base, message: "Chữ ký giao dịch không hợp lệ" };
  }

  return {
    ...base,
    isValid: true,
    isSuccess: responseCode === "00",
  };
}
