/**
 * Kiến thức nghề bán quần áo trẻ em: nhóm tuổi, dịp sử dụng, bảng size chuẩn
 * và cách gợi ý size theo chiều cao, cân nặng.
 *
 * File này dùng chung cho máy chủ lẫn trình duyệt (công cụ gợi ý size chạy
 * ngay trên điện thoại của khách), nên KHÔNG được nhập prisma hay thứ gì chỉ
 * chạy được trên máy chủ.
 */

// ---------------------------------------------------------------------------
// Nhóm tuổi — bố mẹ nghĩ theo tuổi của con trước, loại đồ sau
// ---------------------------------------------------------------------------

export type AgeGroup = {
  code: string;
  label: string;
  /** Khoảng tuổi tính bằng tháng, dùng để xếp nhóm cho hồ sơ của bé */
  fromMonths: number;
  toMonths: number;
};

export const AGE_GROUPS: AgeGroup[] = [
  { code: "0-6m", label: "0–6 tháng", fromMonths: 0, toMonths: 6 },
  { code: "6-12m", label: "6–12 tháng", fromMonths: 6, toMonths: 12 },
  { code: "1-3y", label: "1–3 tuổi", fromMonths: 12, toMonths: 48 },
  { code: "4-6y", label: "4–6 tuổi", fromMonths: 48, toMonths: 84 },
  { code: "7-12y", label: "7–12 tuổi", fromMonths: 84, toMonths: 156 },
];

export function ageGroupLabel(code: string): string {
  return AGE_GROUPS.find((group) => group.code === code)?.label ?? code;
}

/** Nhóm tuổi của bé theo số tháng tuổi. */
export function ageGroupForMonths(months: number): AgeGroup | undefined {
  return AGE_GROUPS.find(
    (group) => months >= group.fromMonths && months < group.toMonths,
  );
}

// ---------------------------------------------------------------------------
// Giới tính
// ---------------------------------------------------------------------------

export const GENDERS = [
  { code: "BE_GAI", slug: "be-gai", label: "Bé gái" },
  { code: "BE_TRAI", slug: "be-trai", label: "Bé trai" },
  { code: "UNISEX", slug: "unisex", label: "Dùng chung" },
] as const;

export type GenderCode = (typeof GENDERS)[number]["code"];

export function genderLabel(code: string): string {
  return GENDERS.find((gender) => gender.code === code)?.label ?? code;
}

// ---------------------------------------------------------------------------
// Dịp sử dụng
// ---------------------------------------------------------------------------

export const OCCASIONS = [
  { code: "di-hoc", label: "Đi học", emoji: "🎒" },
  { code: "di-choi", label: "Đi chơi", emoji: "🎈" },
  { code: "do-ngu", label: "Đồ ngủ", emoji: "🌙" },
  { code: "sinh-nhat", label: "Sinh nhật", emoji: "🎂" },
  { code: "tet", label: "Tết", emoji: "🧧" },
  { code: "di-bien", label: "Đi biển", emoji: "🏖️" },
  { code: "day-thang", label: "Đầy tháng, thôi nôi", emoji: "🍼" },
  { code: "qua-tang", label: "Quà tặng", emoji: "🎁" },
] as const;

export function occasionLabel(code: string): string {
  return OCCASIONS.find((occasion) => occasion.code === code)?.label ?? code;
}

// ---------------------------------------------------------------------------
// Bảng size chuẩn
// ---------------------------------------------------------------------------

/**
 * Size đặt theo chiều cao (cm) — cách đặt size phổ biến của đồ trẻ em, dễ đo
 * hơn tuổi vì cùng tuổi mà mỗi bé một khác.
 *
 * Số liệu là bảng tham khảo chung; từng mẫu có thể có bảng đo thực tế riêng
 * (Product.sizeChart) và bảng đó luôn được ưu tiên hiển thị.
 */
export type SizeInfo = {
  code: string;
  /** Chiều cao phù hợp (cm), tính cả hai đầu */
  heightFrom: number;
  heightTo: number;
  /** Cân nặng phù hợp (kg) */
  weightFrom: number;
  weightTo: number;
  ageLabel: string;
};

export const SIZES: SizeInfo[] = [
  { code: "59", heightFrom: 52, heightTo: 59, weightFrom: 3, weightTo: 5, ageLabel: "0–3 tháng" },
  { code: "66", heightFrom: 60, heightTo: 66, weightFrom: 5, weightTo: 7, ageLabel: "3–6 tháng" },
  { code: "73", heightFrom: 67, heightTo: 73, weightFrom: 7, weightTo: 9, ageLabel: "6–9 tháng" },
  { code: "80", heightFrom: 74, heightTo: 80, weightFrom: 9, weightTo: 11, ageLabel: "9–12 tháng" },
  { code: "90", heightFrom: 81, heightTo: 90, weightFrom: 11, weightTo: 13, ageLabel: "1–2 tuổi" },
  { code: "100", heightFrom: 91, heightTo: 100, weightFrom: 13, weightTo: 16, ageLabel: "2–3 tuổi" },
  { code: "110", heightFrom: 101, heightTo: 110, weightFrom: 16, weightTo: 19, ageLabel: "4–5 tuổi" },
  { code: "120", heightFrom: 111, heightTo: 120, weightFrom: 19, weightTo: 23, ageLabel: "5–6 tuổi" },
  { code: "130", heightFrom: 121, heightTo: 130, weightFrom: 23, weightTo: 28, ageLabel: "7–8 tuổi" },
  { code: "140", heightFrom: 131, heightTo: 140, weightFrom: 28, weightTo: 34, ageLabel: "9–10 tuổi" },
  { code: "150", heightFrom: 141, heightTo: 152, weightFrom: 34, weightTo: 42, ageLabel: "11–12 tuổi" },
];

export const SIZE_CODES = SIZES.map((size) => size.code);

export function sizeInfo(code: string): SizeInfo | undefined {
  return SIZES.find((size) => size.code === code);
}

/** "90" -> "Size 90 (1–2 tuổi)" */
export function sizeLabel(code: string, withAge = false): string {
  const info = sizeInfo(code);
  if (!info || !withAge) return `Size ${code}`;
  return `Size ${code} (${info.ageLabel})`;
}

/** Sắp xếp danh sách size theo thứ tự trong bảng chuẩn, size lạ xếp cuối. */
export function sortSizes(codes: string[]): string[] {
  const order = (code: string) => {
    const index = SIZE_CODES.indexOf(code);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  return [...new Set(codes)].sort((a, b) => order(a) - order(b));
}

// ---------------------------------------------------------------------------
// Gợi ý size
// ---------------------------------------------------------------------------

export type SizeAdvice = {
  /** Size nên mua */
  size: string;
  /** Lý do ngắn, hiện cho bố mẹ đọc */
  reasons: string[];
  /** Size theo chiều cao, trước khi điều chỉnh theo cân nặng */
  byHeight: string;
  /** true khi đã tăng một size vì bé nặng hơn khung của size đó */
  bumpedForWeight: boolean;
  /** true khi bé sắp vượt khung size — nên cân nhắc lấy lên một size */
  nearUpperLimit: boolean;
  /** Size khác nếu bố mẹ muốn mặc rộng rãi, dùng được lâu hơn */
  roomier?: string;
};

/**
 * Gợi ý size theo chiều cao và cân nặng.
 *
 * Chiều cao quyết định chính, vì độ dài tay áo và ống quần theo chiều cao.
 * Cân nặng dùng để điều chỉnh: bé nặng hơn khung của size thì vòng bụng, vòng
 * ngực sẽ chật — tăng một size ("bé mũm mĩm nên tăng 1 size").
 *
 * Nếu sản phẩm chỉ còn một số size, truyền availableSizes để gợi ý size gần
 * nhất mà cửa hàng thật sự có.
 */
export function adviseSize(input: {
  heightCm: number;
  weightKg?: number | null;
  availableSizes?: string[];
}): SizeAdvice | null {
  const { heightCm, weightKg } = input;
  if (!Number.isFinite(heightCm) || heightCm < 40 || heightCm > 175) {
    return null;
  }

  const reasons: string[] = [];

  let index = SIZES.findIndex(
    (size) => heightCm >= size.heightFrom && heightCm <= size.heightTo,
  );
  if (index === -1) {
    index = heightCm < SIZES[0].heightFrom ? 0 : SIZES.length - 1;
  }
  const byHeight = SIZES[index].code;
  reasons.push(`Chiều cao ${heightCm} cm hợp với size ${byHeight}.`);

  let bumpedForWeight = false;
  if (weightKg && Number.isFinite(weightKg)) {
    const current = SIZES[index];
    if (weightKg > current.weightTo && index < SIZES.length - 1) {
      index += 1;
      bumpedForWeight = true;
      reasons.push(
        `Bé nặng ${weightKg} kg, hơn khung ${current.weightFrom}–${current.weightTo} kg của size ${current.code}, nên tăng lên size ${SIZES[index].code} để vòng bụng không chật.`,
      );
    } else if (weightKg < current.weightFrom) {
      reasons.push(
        `Bé nặng ${weightKg} kg, hơi nhẹ so với size ${current.code}; đồ sẽ hơi rộng ngang nhưng vừa chiều dài.`,
      );
    }
  }

  const chosen = SIZES[index];
  // Bé còn dưới 2 cm là chạm đỉnh khung — vài tháng nữa sẽ chật
  const nearUpperLimit = !bumpedForWeight && chosen.heightTo - heightCm <= 2;
  if (nearUpperLimit && index < SIZES.length - 1) {
    reasons.push(
      `Bé sắp chạm giới hạn chiều cao của size ${chosen.code}; muốn mặc được lâu thì lấy size ${SIZES[index + 1].code}.`,
    );
  }

  let size = chosen.code;
  const roomier = index < SIZES.length - 1 ? SIZES[index + 1].code : undefined;

  // Chỉ gợi ý size cửa hàng đang có: ưu tiên size lớn hơn gần nhất (rộng một
  // chút vẫn mặc được, chật thì không)
  const available = input.availableSizes?.filter(Boolean);
  if (available && available.length > 0 && !available.includes(size)) {
    const larger = SIZES.slice(index + 1).find((item) =>
      available.includes(item.code),
    );
    const smaller = [...SIZES.slice(0, index)]
      .reverse()
      .find((item) => available.includes(item.code));
    const fallback = larger ?? smaller;
    if (fallback) {
      reasons.push(
        `Mẫu này không có size ${size}; size gần nhất đang có là ${fallback.code}.`,
      );
      size = fallback.code;
    }
  }

  return {
    size,
    reasons,
    byHeight,
    bumpedForWeight,
    nearUpperLimit,
    roomier: roomier && roomier !== size ? roomier : undefined,
  };
}

/** Số tháng tuổi tính từ ngày sinh. */
export function monthsOld(birthDate: Date, now = new Date()): number {
  return (
    (now.getFullYear() - birthDate.getFullYear()) * 12 +
    (now.getMonth() - birthDate.getMonth()) -
    (now.getDate() < birthDate.getDate() ? 1 : 0)
  );
}

/** "1 tuổi 3 tháng", "8 tháng" */
export function ageText(months: number): string {
  if (months < 12) return `${Math.max(0, months)} tháng`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest > 0 ? `${years} tuổi ${rest} tháng` : `${years} tuổi`;
}

// ---------------------------------------------------------------------------
// Bảng size đo thực tế của từng mẫu
// ---------------------------------------------------------------------------

export type SizeChart = { headers: string[]; rows: string[][] };

/**
 * Đọc bảng size nhân viên gõ trong trang quản trị.
 *
 * Mỗi dòng một hàng, các cột cách nhau bằng dấu "|". Dòng đầu là tiêu đề:
 *
 *   Size | Dài áo (cm) | Ngang ngực (cm)
 *   90   | 38          | 30
 */
export function parseSizeChart(text: string): SizeChart | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split("|").map((cell) => cell.trim()));

  if (lines.length < 2) return null;
  const [headers, ...rows] = lines;
  return { headers, rows: rows.map((row) => headers.map((_, i) => row[i] ?? "")) };
}

export function sizeChartToText(chart: unknown): string {
  const parsed = asSizeChart(chart);
  if (!parsed) return "";
  return [parsed.headers, ...parsed.rows].map((row) => row.join(" | ")).join("\n");
}

export function asSizeChart(value: unknown): SizeChart | null {
  if (!value || typeof value !== "object") return null;
  const chart = value as Partial<SizeChart>;
  if (!Array.isArray(chart.headers) || !Array.isArray(chart.rows)) return null;
  return { headers: chart.headers.map(String), rows: chart.rows.map((row) => (row as unknown[]).map(String)) };
}

// ---------------------------------------------------------------------------
// Đổi size
// ---------------------------------------------------------------------------

export const EXCHANGE_REASONS = [
  { code: "NHO", label: "Bé mặc bị chật" },
  { code: "RONG", label: "Bé mặc bị rộng" },
  { code: "MAU", label: "Muốn đổi màu khác" },
  { code: "KHAC", label: "Lý do khác" },
] as const;

export const EXCHANGE_STATUS_LABEL: Record<string, string> = {
  MOI: "Mới gửi",
  DA_HEN: "Đã hẹn lấy hàng",
  DA_LAY_HANG: "Đã lấy hàng cũ",
  HOAN_TAT: "Đã giao size mới",
  TU_CHOI: "Không đủ điều kiện",
};

/** "Size 90 · Hồng phấn" */
export function variantLabel(size?: string | null, color?: string | null): string {
  return [size ? `Size ${size}` : "", color ?? ""].filter(Boolean).join(" · ");
}

/** Độ vừa khách chọn khi đánh giá — gom lại thành "đa số khách thấy vừa". */
export const FIT_OPTIONS = [
  { code: "NHO", label: "Hơi chật" },
  { code: "VUA", label: "Vừa đúng size" },
  { code: "RONG", label: "Hơi rộng" },
] as const;

export function fitLabel(code: string | null | undefined): string | null {
  return FIT_OPTIONS.find((item) => item.code === code)?.label ?? null;
}

// ---------------------------------------------------------------------------
// Màu hiển thị cho ô chọn màu
// ---------------------------------------------------------------------------

/** Từ khoá (không dấu) → mã màu. Từ cụ thể đứng trước từ chung. */
const COLOR_SWATCHES: [string, string][] = [
  ["hong phan", "#f9c9d6"],
  ["hong dao", "#f4a6b8"],
  ["hong", "#f7b3c6"],
  ["mint", "#bfe8d6"],
  ["xanh la", "#9fd5a6"],
  ["xanh reu", "#7d8f5a"],
  ["navy", "#2b3a67"],
  ["xanh than", "#2b3a67"],
  ["xanh duong", "#8cbcec"],
  ["xanh da troi", "#b5d8f7"],
  ["xanh", "#a8d1f0"],
  ["vang kem", "#fbe8b0"],
  ["vang", "#f9d96b"],
  ["kem", "#f6ecd6"],
  ["be", "#e8d5b9"],
  ["trang", "#ffffff"],
  ["do", "#e06060"],
  ["cam", "#f6a96b"],
  ["tim", "#c9b2e8"],
  ["xam", "#c4c4c8"],
  ["den", "#2e2a33"],
  ["nau", "#a47551"],
];

export function colorSwatch(name: string): string | null {
  const key = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
  return COLOR_SWATCHES.find(([word]) => key.includes(word))?.[1] ?? null;
}
