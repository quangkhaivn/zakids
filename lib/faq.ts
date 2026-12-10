import { formatPrice } from "@/lib/format";
import type { SiteSettings } from "@/lib/site-config";

/**
 * Câu hỏi thường gặp. Dùng chung cho trang /hoi-dap và trợ lý chat, để câu
 * trả lời ở hai nơi không bao giờ lệch nhau.
 */

export type FaqTopic = "size" | "ship" | "doi-tra" | "thanh-toan" | "chat-lieu" | "don-hang";

export type Faq = {
  topic: FaqTopic;
  q: string;
  a: string;
  /** Từ khoá không dấu để trợ lý chat nhận ra câu hỏi */
  keywords: string[];
};

export const FAQ_TOPICS: { code: FaqTopic; label: string; emoji: string }[] = [
  { code: "size", label: "Chọn size", emoji: "📏" },
  { code: "ship", label: "Giao hàng", emoji: "🚚" },
  { code: "doi-tra", label: "Đổi trả", emoji: "🔄" },
  { code: "thanh-toan", label: "Thanh toán", emoji: "💳" },
  { code: "chat-lieu", label: "Chất liệu, giặt", emoji: "🧺" },
  { code: "don-hang", label: "Đơn hàng", emoji: "📦" },
];

export function buildFaqs(settings: SiteSettings): Faq[] {
  const freeship = formatPrice(settings.nguongMienPhiGiaoHang);
  const phiShip = formatPrice(settings.phiGiaoHang);

  return [
    {
      topic: "size",
      q: "Chọn size cho bé thế nào cho đúng?",
      a: "Size ở Zakids tính theo chiều cao của bé (cm): bé cao 95 cm thì chọn size 100. Bé mũm mĩm, cân nặng vượt bảng thì lên thêm 1 size. Mỗi trang sản phẩm có ô “Gợi ý size” — nhập chiều cao, cân nặng là ra size ngay, kèm bảng số đo thực tế của mẫu đó.",
      keywords: ["size", "chon size", "mac size", "co nao", "kich thuoc", "bao nhieu kg", "cao bao nhieu", "bang size"],
    },
    {
      topic: "size",
      q: "Bé đang ở giữa hai size thì chọn size nào?",
      a: "Chọn size lớn hơn. Trẻ lớn nhanh, đồ rộng một chút mặc được lâu hơn và thoải mái hơn. Riêng đồ bơi, đồ ôm thì chọn đúng size theo chiều cao.",
      keywords: ["giua hai size", "giua 2 size", "len size", "size lon", "size nho"],
    },
    {
      topic: "size",
      q: "Đo chiều cao cho bé thế nào?",
      a: "Bé dưới 2 tuổi: cho bé nằm thẳng, đo từ đỉnh đầu đến gót chân. Bé lớn hơn: đứng sát tường, không mang giày, đặt quyển sách phẳng trên đầu rồi đo từ sàn lên.",
      keywords: ["do chieu cao", "cach do", "do cho be"],
    },
    {
      topic: "ship",
      q: "Phí giao hàng và thời gian nhận hàng?",
      a: `Đơn từ ${freeship} được miễn phí giao hàng, dưới mức này phí ${phiShip}. Nội thành 1–2 ngày, các tỉnh 2–5 ngày. Mẹ được kiểm tra hàng trước khi nhận.`,
      keywords: ["ship", "phi ship", "giao hang", "van chuyen", "bao lau", "may ngay", "freeship", "mien phi"],
    },
    {
      topic: "doi-tra",
      q: "Bé mặc không vừa có đổi được không?",
      a: `Được, đổi size miễn phí trong ${settings.thoiGianDoiTra} ngày kể từ khi nhận hàng — shop cho người qua tận nhà lấy hàng và giao size mới. Món đổi cần còn tem mác, chưa giặt. Gửi yêu cầu tại trang “Đổi size online” chỉ với mã đơn và số điện thoại.`,
      keywords: ["doi", "doi size", "doi tra", "tra hang", "khong vua", "chat", "rong", "hoan tien"],
    },
    {
      topic: "doi-tra",
      q: "Hàng lỗi thì sao?",
      a: "Hàng lỗi do sản xuất (bung chỉ, lỗi vải, sai mẫu) shop đổi mới hoặc hoàn tiền 100%, chịu phí vận chuyển hai chiều. Mẹ chụp ảnh lỗi gửi Zalo shop là được.",
      keywords: ["loi", "hong", "bung chi", "sai mau", "giao nham"],
    },
    {
      topic: "thanh-toan",
      q: "Có những cách thanh toán nào?",
      a: "Thanh toán khi nhận hàng (COD), chuyển khoản hoặc quét mã QR ngân hàng, ví điện tử và thẻ qua VNPay. Không cần tạo tài khoản vẫn đặt hàng được.",
      keywords: ["thanh toan", "cod", "chuyen khoan", "qr", "the", "vi", "momo", "vnpay", "tra tien"],
    },
    {
      topic: "chat-lieu",
      q: "Vải có an toàn cho da bé không?",
      a: "Mỗi sản phẩm ghi rõ thành phần vải (cotton, sợi tre, vải xô...) và nhãn an toàn nếu có. Shop ưu tiên vải mềm, thấm hút, nhuộm màu an toàn, không chất tẩy huỳnh quang.",
      keywords: ["vai", "chat lieu", "cotton", "an toan", "di ung", "da be", "nong", "mat"],
    },
    {
      topic: "chat-lieu",
      q: "Giặt đồ cho bé thế nào để bền màu?",
      a: "Lộn trái, giặt nước lạnh hoặc ấm dưới 30°C, dùng nước giặt cho trẻ em, không dùng thuốc tẩy. Phơi trong bóng râm. Lần đầu nên giặt riêng đồ màu đậm.",
      keywords: ["giat", "bao quan", "phai mau", "xu long", "co rut"],
    },
    {
      topic: "don-hang",
      q: "Làm sao biết đơn hàng đang ở đâu?",
      a: "Vào trang “Tra cứu đơn”, nhập mã đơn và số điện thoại đặt hàng để xem đơn đang ở bước nào. Mã đơn có trong tin nhắn và email xác nhận.",
      keywords: ["don hang", "tra cuu", "kiem tra don", "don o dau", "theo doi"],
    },
    {
      topic: "don-hang",
      q: "Shop có gói quà không?",
      a: `Có. Khi thanh toán, tick “Gói quà kèm thiệp” (phí ${formatPrice(settings.phiGoiQua)}) và viết lời chúc — shop gói hộp xinh và không để hoá đơn giá tiền trong hộp.`,
      keywords: ["goi qua", "qua tang", "thiep", "tang"],
    },
  ];
}
