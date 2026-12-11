/**
 * Xử lý chữ tiếng Việt dùng chung cho cả máy chủ lẫn trình duyệt.
 *
 * Không nhập Prisma hay thư viện máy chủ nào ở đây — file này bị component
 * phía trình duyệt nhập vào.
 */

/**
 * Bỏ dấu tiếng Việt và viết thường, để so khớp khi khách gõ không dấu.
 *
 * "Màn hình Dell" và "man hinh dell" đều thành "man hinh dell".
 */
export function boDau(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

/**
 * Gộp mọi thứ khách có thể gõ khi tìm một sản phẩm vào một chuỗi đã bỏ dấu.
 *
 * Lưu sẵn vào cột Product.searchText mỗi lần lưu sản phẩm, để lúc tìm chỉ cần
 * một phép so khớp chuỗi thay vì dò qua nhiều bảng.
 */
export function buildProductSearchText(input: {
  name: string;
  sku: string;
  shortDescription?: string | null;
  brandName?: string | null;
  categoryName?: string | null;
  specs?: unknown;
  /** Từ khoá thêm: giới tính, độ tuổi, dịp, chất liệu, màu... */
  extra?: string[];
}): string {
  const phan: string[] = [
    input.name,
    input.sku,
    input.shortDescription ?? "",
    input.brandName ?? "",
    input.categoryName ?? "",
    ...(input.extra ?? []),
  ];

  // Thông tin thêm cũng là thứ khách hay gõ thẳng: "cotton", "cổ tròn"
  if (input.specs && typeof input.specs === "object") {
    for (const value of Object.values(input.specs as Record<string, unknown>)) {
      if (typeof value === "string" || typeof value === "number") {
        phan.push(String(value));
      }
    }
  }

  // Bọc hai đầu bằng dấu cách để so khớp được theo cả từ (xem searchTokenPattern)
  const words = tachTuKhoa(phan.filter(Boolean).join(" "));
  return ` ${words.join(" ")} `;
}

/**
 * Mẫu so khớp một từ khoá với cột searchText.
 *
 * Từ ngắn (≤ 3 ký tự) phải khớp nguyên từ: không thì "ngu" (ngủ) khớp cả
 * "ngua" (ngứa) và "do" (đồ) khớp "doc", ra toàn kết quả lạc đề. Từ dài hơn
 * khớp phần đầu từ, để khách gõ dở "cotto" hay "khoa" vẫn ra "cotton", "khoác".
 */
export function searchTokenPattern(token: string): string {
  return token.length <= 3 ? ` ${token} ` : ` ${token}`;
}

/**
 * Tách từ khoá khách gõ thành các từ rời đã bỏ dấu.
 *
 * Tìm theo từng từ thay vì cả cụm, để "dell inspiron 15" vẫn ra máy có tên
 * "Laptop Dell Inspiron 3520 15 inch".
 */
export function tachTuKhoa(keyword: string): string[] {
  return boDau(keyword)
    .split(/[^a-z0-9]+/)
    .filter((tu) => tu.length > 0);
}

/**
 * Chuyển tên thành slug dùng cho đường dẫn: "Tin công nghệ" → "tin-cong-nghe".
 */
export function taoSlug(text: string): string {
  return boDau(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
