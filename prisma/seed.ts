/**
 * Dữ liệu mẫu cho Zakids — thời trang trẻ em 0–12 tuổi.
 *
 * Chạy: npm run db:seed
 * Script xoá sạch dữ liệu cũ rồi nạp lại, nên có thể chạy nhiều lần.
 *
 * Ảnh sản phẩm: chưa có ảnh chụp thật nên script tự vẽ ảnh SVG minh hoạ màu
 * pastel vào public/products/ để giao diện có ảnh xem được. Khi có ảnh thật,
 * tải lên trong trang quản trị là ảnh minh hoạ tự bị thay.
 */
import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/password";
import { slugify, generateOrderCode } from "../lib/format";
import { capNhatSearchTextToanBo } from "../lib/product-search";
import type { Gender } from "../lib/generated/prisma/client";

// ---------------------------------------------------------------------------
// Ảnh minh hoạ
// ---------------------------------------------------------------------------

type Shape = "body" | "ao" | "vay" | "quan" | "bo" | "khoac" | "boi" | "mu" | "qua";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Hình dáng món đồ, vẽ trong khung 800×1000, tâm ở giữa. */
function garmentPath(shape: Shape): string {
  switch (shape) {
    case "body":
      return "M300 250 L360 220 Q400 260 440 220 L500 250 L580 330 L540 380 L500 350 L500 600 Q470 690 430 700 L430 640 L370 640 L370 700 Q330 690 300 600 L300 350 L260 380 L220 330 Z";
    case "ao":
      return "M290 260 L360 230 Q400 270 440 230 L510 260 L600 360 L550 410 L510 370 L510 700 L290 700 L290 370 L250 410 L200 360 Z";
    case "vay":
      return "M330 240 L370 225 Q400 255 430 225 L470 240 L480 400 Q560 560 610 740 L190 740 Q240 560 320 400 Z";
    case "quan":
      return "M290 260 L510 260 L540 740 L430 740 L400 430 L370 740 L260 740 Z";
    case "bo":
      return "M300 220 L365 195 Q400 230 435 195 L500 220 L580 300 L540 345 L500 310 L500 470 L300 470 L300 310 L260 345 L220 300 Z M310 490 L490 490 L515 760 L420 760 L400 590 L380 760 L285 760 Z";
    case "khoac":
      return "M285 250 L360 215 L400 300 L440 215 L515 250 L610 380 L560 430 L515 380 L515 720 L405 720 L400 300 L395 720 L285 720 L285 380 L240 430 L190 380 Z";
    case "boi":
      return "M320 250 Q360 240 370 300 Q400 330 430 300 Q440 240 480 250 L500 430 Q560 520 540 640 Q470 600 400 680 Q330 600 260 640 Q240 520 300 430 Z";
    case "mu":
      return "M230 560 Q240 330 400 320 Q560 330 570 560 Q660 580 650 620 Q400 660 150 620 Q140 580 230 560 Z";
    case "qua":
      return "M220 420 L580 420 L580 740 L220 740 Z M200 340 L600 340 L600 420 L200 420 Z";
  }
}

async function writeProductImage(
  fileName: string,
  shape: Shape,
  color: string,
  accent: string,
  label: string,
  view: number,
) {
  const dir = path.join(process.cwd(), "public", "products");
  await mkdir(dir, { recursive: true });

  // Mỗi ảnh trong bộ sưu tập một nền khác nhau để thư viện ảnh nhìn có thay đổi
  const backgrounds = ["#fdf6ec", "#eefaf5", "#fdeef3", "#f3f0fb"];
  const bg = backgrounds[view % backgrounds.length];
  const zoom = view === 2 ? "translate(-200 -250) scale(1.5)" : "";

  const dots = Array.from({ length: 14 }, (_, i) => {
    const x = 120 + ((i * 137) % 560);
    const y = 120 + ((i * 211) % 760);
    return `<circle cx="${x}" cy="${y}" r="${6 + (i % 3) * 3}" fill="${accent}" fill-opacity="0.25"/>`;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" role="img" aria-label="${escape(label)}">
  <rect width="800" height="1000" fill="${bg}"/>
  ${dots}
  <ellipse cx="400" cy="800" rx="250" ry="26" fill="#000" fill-opacity="0.05"/>
  <g transform="${zoom}">
    <path d="${garmentPath(shape)}" fill="${color}" stroke="#ffffff" stroke-width="10" stroke-linejoin="round"/>
    <path d="${garmentPath(shape)}" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="4" stroke-dasharray="10 12" transform="translate(400 500) scale(0.93) translate(-400 -500)"/>
    <circle cx="400" cy="${shape === "mu" ? 470 : 500}" r="34" fill="#ffffff" fill-opacity="0.85"/>
    <text x="400" y="${shape === "mu" ? 482 : 512}" text-anchor="middle" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="30" fill="${accent}">♥</text>
  </g>
  <text x="400" y="900" text-anchor="middle" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="26" font-weight="800" fill="#167a62">Zakids</text>
  <text x="400" y="935" text-anchor="middle" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="16" fill="#9a93a3">Ảnh minh hoạ — thay bằng ảnh chụp thật trong trang quản trị</text>
</svg>`;

  await writeFile(path.join(dir, fileName), svg, "utf8");
}

async function writeBannerImage(
  fileName: string,
  headline: string,
  sub: string,
  from: string,
  to: string,
  ink: string,
) {
  const dir = path.join(process.cwd(), "public", "banners");
  await mkdir(dir, { recursive: true });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 520" width="1200" height="520" role="img" aria-label="${escape(headline)}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}"/>
      <stop offset="100%" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="520" fill="url(#g)"/>
  <circle cx="1010" cy="120" r="210" fill="#ffffff" fill-opacity="0.35"/>
  <circle cx="880" cy="430" r="130" fill="#ffffff" fill-opacity="0.25"/>
  <circle cx="1120" cy="420" r="60" fill="#ffffff" fill-opacity="0.4"/>
  <text x="980" y="300" text-anchor="middle" font-size="150">🧸</text>
  <text x="70" y="220" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="58" font-weight="800" fill="${ink}">${escape(headline)}</text>
  <text x="70" y="285" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="28" fill="${ink}" fill-opacity="0.8">${escape(sub)}</text>
  <rect x="70" y="330" width="240" height="64" rx="32" fill="${ink}"/>
  <text x="190" y="372" text-anchor="middle" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" fill="#ffffff">Xem ngay</text>
</svg>`;

  await writeFile(path.join(dir, fileName), svg, "utf8");
}

/** Ảnh "khách chụp" minh hoạ cho phần đánh giá có ảnh. */
async function writeReviewImage(fileName: string, color: string, emoji: string) {
  const dir = path.join(process.cwd(), "public", "reviews");
  await mkdir(dir, { recursive: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600" role="img" aria-label="Ảnh khách gửi">
  <rect width="600" height="600" fill="${color}"/>
  <circle cx="300" cy="280" r="160" fill="#ffffff" fill-opacity="0.5"/>
  <text x="300" y="340" text-anchor="middle" font-size="170">${emoji}</text>
  <text x="300" y="540" text-anchor="middle" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="22" fill="#6b6573">Ảnh minh hoạ của khách</text>
</svg>`;
  await writeFile(path.join(dir, fileName), svg, "utf8");
}

/** Ảnh bìa minh hoạ cho bài viết Góc của mẹ. */
async function writePostCover(fileName: string, title: string, emoji: string, from: string, to: string) {
  const dir = path.join(process.cwd(), "public", "posts");
  await mkdir(dir, { recursive: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630" role="img" aria-label="${escape(title)}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${from}"/><stop offset="100%" stop-color="${to}"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <circle cx="600" cy="300" r="190" fill="#ffffff" fill-opacity="0.55"/>
  <text x="600" y="370" text-anchor="middle" font-size="190">${emoji}</text>
  <text x="600" y="580" text-anchor="middle" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="30" font-weight="800" fill="#167a62">Góc của mẹ · Zakids</text>
</svg>`;
  await writeFile(path.join(dir, fileName), svg, "utf8");
}

// ---------------------------------------------------------------------------
// Danh mục và sản phẩm
// ---------------------------------------------------------------------------

type SeedCategory = {
  name: string;
  slug: string;
  icon: string;
  description: string;
};

const CATEGORIES: SeedCategory[] = [
  { name: "Đồ sơ sinh", slug: "do-so-sinh", icon: "so-sinh", description: "Body, bộ quần áo sơ sinh, yếm, nón cho bé 0–12 tháng. Vải mềm, cúc bấm dễ thay tã." },
  { name: "Áo thun & áo sơ mi", slug: "ao", icon: "ao", description: "Áo thun cotton, áo polo, sơ mi cho bé đi học, đi chơi." },
  { name: "Váy đầm", slug: "vay-dam", icon: "vay", description: "Váy cotton hằng ngày, váy công chúa dự tiệc, đầm đi biển cho bé gái." },
  { name: "Quần & bộ quần áo", slug: "bo-quan-ao", icon: "ao", description: "Bộ thun, quần short, quần jean kaki co giãn cho bé vận động thoải mái." },
  { name: "Đồ ngủ", slug: "do-ngu", icon: "do-ngu", description: "Đồ ngủ sợi tre, cotton mỏng thoáng, giúp bé ngủ ngon không đổ mồ hôi lưng." },
  { name: "Áo khoác", slug: "ao-khoac", icon: "ao-khoac", description: "Áo khoác nỉ, áo gió, áo chống nắng cho bé." },
  { name: "Đồ bơi & đi biển", slug: "do-boi", icon: "di-bien", description: "Đồ bơi chống UV, nón tai bèo, đầm đi biển." },
  { name: "Đồ lễ, Tết", slug: "do-le-tet", icon: "le-hoi", description: "Áo dài cách tân, bộ vest bé trai, đầm dự tiệc sinh nhật." },
  { name: "Phụ kiện", slug: "phu-kien", icon: "phu-kien", description: "Nón, tất, yếm ăn, kẹp tóc cho bé." },
  { name: "Set quà tặng", slug: "set-qua-tang", icon: "qua-tang", description: "Hộp quà sơ sinh, quà đầy tháng, thôi nôi gói sẵn kèm thiệp." },
];

type SeedProduct = {
  name: string;
  category: string;
  brand: string;
  shape: Shape;
  /** Màu chính của ảnh minh hoạ và màu chấm hoạ tiết */
  tone: [string, string];
  gender: Gender;
  ageGroups: string[];
  occasions: string[];
  material: string;
  safetyBadges?: string[];
  price: number;
  salePrice?: number;
  sizes: string[];
  colors: string[];
  shortDescription: string;
  description: string;
  specs?: Record<string, string>;
  soldCount?: number;
  isFeatured?: boolean;
  /** Mới về: tạo trong vòng vài ngày gần đây */
  newDays?: number;
  sizeChart?: { headers: string[]; rows: string[][] };
  videoUrl?: string;
};

const CARE_COTTON =
  "Giặt tay hoặc giặt máy chế độ nhẹ, nước dưới 30°C. Lộn trái khi giặt và phơi. Không dùng thuốc tẩy, tránh phơi nắng gắt để giữ màu.";
const CARE_TRE =
  "Giặt tay với nước mát, không vắt mạnh. Phơi trong bóng râm. Vải sợi tre mềm hơn sau mỗi lần giặt.";
const CARE_JEAN = "Giặt riêng 2 lần đầu. Lộn trái khi giặt, ủi ở nhiệt độ trung bình.";

const OEKO = ["OEKO-TEX Standard 100", "Không huỳnh quang", "Thuốc nhuộm an toàn"];

const PRODUCTS: SeedProduct[] = [
  // ---- Sơ sinh -------------------------------------------------------------
  {
    name: "Body đùi cotton organic cúc vai",
    category: "do-so-sinh", brand: "Zakids", shape: "body", tone: ["#cdeee0", "#167a62"],
    gender: "UNISEX", ageGroups: ["0-6m", "6-12m"], occasions: ["di-choi", "day-thang"],
    material: "100% cotton organic", safetyBadges: [...OEKO, "Cúc bấm không niken"],
    price: 149000, salePrice: 119000, sizes: ["59", "66", "73", "80"], colors: ["Xanh mint", "Trắng kem", "Hồng phấn"],
    shortDescription: "Body đùi cúc vai và cúc đáy, thay tã trong 10 giây. Cotton organic mềm, không gây hăm.",
    description: "Body đùi là món mẹ dùng nhiều nhất những tháng đầu.\n\n## Vì sao mẹ chọn\n- Cúc vai mở rộng cổ, mặc qua đầu bé không bị cấn\n- 3 cúc đáy thay tã nhanh, không cần cởi cả bộ\n- Đường may lộn ra ngoài, không cọ vào da bé\n\nVải cotton organic dệt kim 180gsm, co giãn 4 chiều, giặt nhiều lần không bai cổ.",
    specs: { "Kiểu dáng": "Body đùi, cúc vai + cúc đáy", "Định lượng vải": "180gsm", "Xuất xứ": "Việt Nam" },
    soldCount: 1240, isFeatured: true,
    sizeChart: { headers: ["Size", "Chiều dài (cm)", "Ngang ngực (cm)", "Cân nặng (kg)"], rows: [["59", "36", "22", "3–5"], ["66", "39", "23.5", "5–7"], ["73", "42", "25", "7–9"], ["80", "45", "26.5", "9–11"]] },
  },
  {
    name: "Bộ sơ sinh dài tay sợi tre in gấu",
    category: "do-so-sinh", brand: "Mầm Xanh", shape: "bo", tone: ["#fde2c4", "#d98b3a"],
    gender: "UNISEX", ageGroups: ["0-6m", "6-12m"], occasions: ["do-ngu", "di-choi"],
    material: "70% sợi tre, 30% cotton", safetyBadges: OEKO,
    price: 189000, sizes: ["59", "66", "73", "80"], colors: ["Be sữa", "Xám tro"],
    shortDescription: "Áo cài lệch, quần cạp chun mềm. Sợi tre kháng khuẩn tự nhiên, thấm mồ hôi gấp 3 cotton.",
    description: "Bộ dài tay cho bé nằm điều hoà mà không lo lạnh bụng.\n\n- Áo cài lệch, không phải chui qua đầu\n- Quần cạp chun bản to, không hằn bụng\n- Bo gấu ống quần, không tuột khi bé đạp\n\nVải sợi tre mát hơn cotton thường, rất hợp bé hay đổ mồ hôi.",
    soldCount: 860, newDays: 6,
  },
  {
    name: "Yếm váy xô muslin hoa nhí",
    category: "do-so-sinh", brand: "Mầm Xanh", shape: "vay", tone: ["#f9cfdc", "#c93466"],
    gender: "BE_GAI", ageGroups: ["6-12m", "1-3y"], occasions: ["di-choi", "day-thang"],
    material: "100% xô muslin 2 lớp", safetyBadges: OEKO,
    price: 169000, salePrice: 139000, sizes: ["73", "80", "90"], colors: ["Hồng hoa nhí", "Vàng hoa nhí"],
    shortDescription: "Yếm váy xô 2 lớp, thoáng như không mặc. Dây vai cài nút gỗ chỉnh được 2 nấc.",
    description: "Vải xô muslin càng giặt càng mềm, phù hợp mùa hè nắng nóng.\n\n- Dây vai 2 nấc nút, mặc được lâu hơn khi bé lớn\n- Có quần chip lót bên trong",
    soldCount: 430,
  },
  {
    name: "Set quà sơ sinh 7 món hộp gấu",
    category: "set-qua-tang", brand: "Zakids", shape: "qua", tone: ["#cdeee0", "#e07a9b"],
    gender: "UNISEX", ageGroups: ["0-6m"], occasions: ["qua-tang", "day-thang"],
    material: "Cotton organic", safetyBadges: OEKO,
    price: 549000, salePrice: 489000, sizes: ["59", "66"], colors: ["Xanh mint", "Hồng phấn"],
    shortDescription: "2 body, 1 bộ dài tay, nón, bao tay, bao chân, khăn sữa — gói hộp quà sẵn kèm thiệp.",
    description: "Món quà đi thăm em bé mà mẹ nào nhận cũng dùng được ngay.\n\n## Trong hộp có\n- 2 body đùi cotton organic\n- 1 bộ dài tay cài lệch\n- Nón sơ sinh, bao tay, bao chân\n- 1 khăn sữa xô 4 lớp\n\nHộp cứng in hình gấu, kèm thiệp viết tay miễn phí.",
    soldCount: 320, isFeatured: true,
  },
  // ---- Áo ------------------------------------------------------------------
  {
    name: "Áo thun cotton khủng long bé trai",
    category: "ao", brand: "Zakids", shape: "ao", tone: ["#bfe3f5", "#2f7fb0"],
    gender: "BE_TRAI", ageGroups: ["1-3y", "4-6y"], occasions: ["di-hoc", "di-choi"],
    material: "100% cotton 2 chiều", safetyBadges: OEKO,
    price: 129000, salePrice: 99000, sizes: ["90", "100", "110", "120", "130"], colors: ["Xanh dương", "Vàng nghệ", "Trắng"],
    shortDescription: "In khủng long bằng mực gốc nước, không bong tróc. Cổ bo rib không bai sau 50 lần giặt.",
    description: "Áo thun mặc hằng ngày đi học, đi chơi.\n\n- Mực in gốc nước, mềm, không cứng mặt in\n- Cổ bo rib co giãn, dễ chui đầu",
    soldCount: 2150, isFeatured: true,
  },
  {
    name: "Áo polo pique bé trai đi học",
    category: "ao", brand: "Zakids", shape: "ao", tone: ["#d5e8d4", "#3f7a3c"],
    gender: "BE_TRAI", ageGroups: ["4-6y", "7-12y"], occasions: ["di-hoc"],
    material: "95% cotton, 5% spandex",
    price: 179000, sizes: ["110", "120", "130", "140", "150"], colors: ["Trắng", "Xanh navy", "Xanh mint"],
    shortDescription: "Polo vải cá sấu thấm hút tốt, hợp đồng phục đi học. Cổ dệt đứng form.",
    description: "Áo polo dáng suông, đủ rộng để bé chạy nhảy giờ ra chơi.",
    soldCount: 640, newDays: 3,
  },
  {
    name: "Áo thun bé gái tay bèo in thỏ",
    category: "ao", brand: "Mầm Xanh", shape: "ao", tone: ["#fbd3e0", "#c93466"],
    gender: "BE_GAI", ageGroups: ["1-3y", "4-6y"], occasions: ["di-choi", "di-hoc"],
    material: "100% cotton", safetyBadges: OEKO,
    price: 139000, sizes: ["90", "100", "110", "120"], colors: ["Hồng phấn", "Tím lavender"],
    shortDescription: "Tay bèo nhún dễ thương, in thỏ ôm cà rốt. Cotton 100% thoáng mát.",
    description: "Áo thun bé gái mặc với chân váy hoặc quần short đều xinh.",
    soldCount: 910,
  },
  {
    name: "Áo sơ mi linen bé trai cổ tàu",
    category: "ao", brand: "Bông Nhỏ", shape: "ao", tone: ["#efe6da", "#8a6d4d"],
    gender: "BE_TRAI", ageGroups: ["4-6y", "7-12y"], occasions: ["tet", "sinh-nhat", "di-choi"],
    material: "70% linen, 30% cotton",
    price: 259000, salePrice: 219000, sizes: ["100", "110", "120", "130", "140"], colors: ["Be", "Trắng"],
    shortDescription: "Linen pha cotton ít nhăn, cổ tàu lịch sự. Mặc đi tiệc, chụp ảnh Tết đều hợp.",
    description: "Linen mát, thấm hút tốt, hợp khí hậu nóng ẩm.\n\n- Cúc gỗ tự nhiên\n- Đã xử lý co rút trước khi may",
    soldCount: 280,
  },
  // ---- Váy -----------------------------------------------------------------
  {
    name: "Váy công chúa voan tầng sinh nhật",
    category: "vay-dam", brand: "Bông Nhỏ", shape: "vay", tone: ["#f8c8d8", "#b4235a"],
    gender: "BE_GAI", ageGroups: ["1-3y", "4-6y", "7-12y"], occasions: ["sinh-nhat", "tet"],
    material: "Voan lưới mềm, lót cotton",
    price: 399000, salePrice: 329000, sizes: ["90", "100", "110", "120", "130", "140"], colors: ["Hồng phấn", "Trắng kem", "Xanh baby"],
    shortDescription: "Váy 4 tầng voan bồng, lót cotton không ngứa. Nơ lưng tháo rời, khoá kéo giấu.",
    description: "Váy cho ngày bé làm công chúa.\n\n- Lớp lót cotton 100% tiếp xúc da, không ngứa như voan thường\n- Khoá kéo giấu sau lưng, mẹ mặc cho bé nhanh\n- Nơ lưng tháo rời để giặt",
    soldCount: 760, isFeatured: true,
    sizeChart: { headers: ["Size", "Dài váy (cm)", "Ngang ngực (cm)", "Chiều cao bé (cm)"], rows: [["90", "52", "26", "81–90"], ["100", "56", "27", "91–100"], ["110", "60", "28.5", "101–110"], ["120", "65", "30", "111–120"], ["130", "70", "31.5", "121–130"], ["140", "75", "33", "131–140"]] },
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    name: "Đầm cotton hoa cúc cổ sen",
    category: "vay-dam", brand: "Mầm Xanh", shape: "vay", tone: ["#fff1b8", "#c9a227"],
    gender: "BE_GAI", ageGroups: ["1-3y", "4-6y"], occasions: ["di-choi", "di-hoc"],
    material: "100% cotton poplin", safetyBadges: OEKO,
    price: 229000, sizes: ["90", "100", "110", "120"], colors: ["Vàng hoa cúc", "Xanh hoa cúc"],
    shortDescription: "Cổ sen viền ren, tay phồng nhẹ. Cotton poplin mát, ít nhăn sau giặt.",
    description: "Đầm mặc hằng ngày dễ phối, đi học hay đi chơi cuối tuần.",
    soldCount: 540, newDays: 2,
  },
  {
    name: "Váy yếm jean mềm bé gái",
    category: "vay-dam", brand: "Zakids", shape: "vay", tone: ["#c7d8ef", "#355c91"],
    gender: "BE_GAI", ageGroups: ["4-6y", "7-12y"], occasions: ["di-hoc", "di-choi"],
    material: "Denim cotton mỏng 6oz",
    price: 269000, salePrice: 229000, sizes: ["110", "120", "130", "140", "150"], colors: ["Xanh jean nhạt"],
    shortDescription: "Denim mỏng mềm, dây yếm chỉnh dài ngắn. Túi trước in hình mèo.",
    description: "Jean đã wash mềm, không cứng như jean người lớn.",
    soldCount: 390,
  },
  // ---- Quần & bộ -----------------------------------------------------------
  {
    name: "Bộ thun cộc tay kẻ sọc mùa hè",
    category: "bo-quan-ao", brand: "Zakids", shape: "bo", tone: ["#cdeee0", "#167a62"],
    gender: "UNISEX", ageGroups: ["1-3y", "4-6y"], occasions: ["di-choi", "do-ngu"],
    material: "100% cotton", safetyBadges: OEKO,
    price: 159000, salePrice: 129000, sizes: ["80", "90", "100", "110", "120"], colors: ["Xanh mint", "Cam đào", "Xám"],
    shortDescription: "Bộ cộc tay mặc nhà, đi chơi, ngủ trưa đều được. Quần cạp chun mềm.",
    description: "Bộ quần áo mẹ mua 3–4 bộ để thay hằng ngày.",
    soldCount: 3020, isFeatured: true,
  },
  {
    name: "Quần jean co giãn bé trai lưng chun",
    category: "bo-quan-ao", brand: "Bông Nhỏ", shape: "quan", tone: ["#b9cbe6", "#2b4f80"],
    gender: "BE_TRAI", ageGroups: ["4-6y", "7-12y"], occasions: ["di-hoc", "di-choi"],
    material: "Cotton denim co giãn 4 chiều",
    price: 219000, sizes: ["100", "110", "120", "130", "140", "150"], colors: ["Xanh đậm", "Xanh nhạt"],
    shortDescription: "Lưng chun có dây rút, bé tự mặc được. Co giãn 4 chiều thoải mái ngồi xổm.",
    description: "Jean nhưng mềm như quần thun, bé ngồi học cả ngày không bị cấn.",
    soldCount: 470,
  },
  {
    name: "Quần short kaki bé trai",
    category: "bo-quan-ao", brand: "Zakids", shape: "quan", tone: ["#e6dccb", "#7d6a4f"],
    gender: "BE_TRAI", ageGroups: ["1-3y", "4-6y", "7-12y"], occasions: ["di-choi", "di-bien"],
    material: "Kaki cotton mềm",
    price: 149000, sizes: ["90", "100", "110", "120", "130", "140"], colors: ["Be", "Xanh rêu", "Xanh navy"],
    shortDescription: "Kaki mềm đã wash, lưng chun phía sau. Túi hộp hai bên đựng được đồ chơi nhỏ.",
    description: "Quần short đa dụng cho mùa hè.",
    soldCount: 690,
  },
  {
    name: "Bộ nỉ da cá bé gái thêu thỏ",
    category: "bo-quan-ao", brand: "Mầm Xanh", shape: "bo", tone: ["#e6dbf5", "#7a5bb0"],
    gender: "BE_GAI", ageGroups: ["1-3y", "4-6y"], occasions: ["di-choi", "di-hoc"],
    material: "Nỉ da cá cotton 280gsm",
    price: 279000, salePrice: 239000, sizes: ["90", "100", "110", "120"], colors: ["Tím lavender", "Hồng phấn"],
    shortDescription: "Nỉ da cá mặt trong mềm, ấm vừa phải cho mùa thu và phòng điều hoà.",
    description: "Thêu thỏ nổi trên ngực, không in nên không bong.",
    soldCount: 350, newDays: 1,
  },
  // ---- Đồ ngủ -------------------------------------------------------------
  {
    name: "Đồ ngủ sợi tre dài tay in mây",
    category: "do-ngu", brand: "Mầm Xanh", shape: "bo", tone: ["#d9ecfb", "#4f86b8"],
    gender: "UNISEX", ageGroups: ["1-3y", "4-6y", "7-12y"], occasions: ["do-ngu"],
    material: "95% sợi tre, 5% spandex", safetyBadges: OEKO,
    price: 249000, salePrice: 199000, sizes: ["80", "90", "100", "110", "120", "130"], colors: ["Xanh mây", "Hồng mây", "Vàng sao"],
    shortDescription: "Sợi tre mát lạnh, bé nằm điều hoà không đổ mồ hôi lưng. Ôm vừa người, không vướng khi ngủ.",
    description: "Đồ ngủ bán chạy nhất của Zakids.\n\n- Sợi tre kháng khuẩn, khử mùi tự nhiên\n- Dáng ôm vừa, không xô lên khi bé lăn\n- Không nhãn mác cổ, in thông tin trực tiếp lên vải",
    soldCount: 2780, isFeatured: true,
  },
  {
    name: "Váy ngủ cotton công chúa",
    category: "do-ngu", brand: "Bông Nhỏ", shape: "vay", tone: ["#fde0ea", "#c93466"],
    gender: "BE_GAI", ageGroups: ["4-6y", "7-12y"], occasions: ["do-ngu"],
    material: "100% cotton",
    price: 179000, sizes: ["100", "110", "120", "130", "140"], colors: ["Hồng phấn", "Trắng hoa"],
    shortDescription: "Váy ngủ cotton suông, tay ngắn viền bèo. Mát và rộng rãi.",
    description: "Váy ngủ mặc mùa hè cho bé gái.",
    soldCount: 410,
  },
  // ---- Áo khoác -------------------------------------------------------------
  {
    name: "Áo khoác gió 2 lớp có mũ",
    category: "ao-khoac", brand: "Zakids", shape: "khoac", tone: ["#ffd9b3", "#d4721d"],
    gender: "UNISEX", ageGroups: ["4-6y", "7-12y"], occasions: ["di-hoc", "di-choi"],
    material: "Vải gió chống thấm nhẹ, lót lưới",
    price: 329000, salePrice: 279000, sizes: ["100", "110", "120", "130", "140", "150"], colors: ["Cam", "Xanh navy", "Vàng"],
    shortDescription: "Chống gió, chống mưa nhỏ. Mũ tháo rời, phản quang ở tay áo khi đi tối.",
    description: "Áo khoác đi học buổi sáng sớm, gấp gọn bỏ cặp được.",
    soldCount: 520,
  },
  {
    name: "Áo chống nắng tai mèo UPF50+",
    category: "ao-khoac", brand: "Mầm Xanh", shape: "khoac", tone: ["#cdeee0", "#167a62"],
    gender: "UNISEX", ageGroups: ["1-3y", "4-6y", "7-12y"], occasions: ["di-choi", "di-bien"],
    material: "Vải thun lạnh chống UV",
    price: 199000, sizes: ["90", "100", "110", "120", "130", "140"], colors: ["Xanh mint", "Hồng phấn", "Trắng"],
    shortDescription: "Chặn 98% tia UV, vải thun lạnh mát. Mũ có tai mèo, xỏ ngón tay che mu bàn tay.",
    description: "Đi đường nắng hay ra biển đều dùng được.",
    soldCount: 880, newDays: 4,
  },
  // ---- Đồ bơi -------------------------------------------------------------
  {
    name: "Đồ bơi liền thân chống UV bé gái",
    category: "do-boi", brand: "Zakids", shape: "boi", tone: ["#f9c6d6", "#2fa99b"],
    gender: "BE_GAI", ageGroups: ["1-3y", "4-6y", "7-12y"], occasions: ["di-bien"],
    material: "82% polyamide, 18% spandex — UPF 50+",
    price: 259000, salePrice: 209000, sizes: ["90", "100", "110", "120", "130"], colors: ["Hồng san hô", "Xanh ngọc"],
    shortDescription: "Chống UV 50+, khoá kéo sau lưng dễ mặc. Vải nhanh khô, không bạc màu nước clo.",
    description: "Đồ bơi tay dài bảo vệ da bé khi đi biển.",
    soldCount: 360,
  },
  {
    name: "Quần bơi bé trai in cá mập",
    category: "do-boi", brand: "Bông Nhỏ", shape: "quan", tone: ["#bfe3f5", "#2f7fb0"],
    gender: "BE_TRAI", ageGroups: ["1-3y", "4-6y", "7-12y"], occasions: ["di-bien"],
    material: "Polyester nhanh khô, lót lưới",
    price: 149000, sizes: ["90", "100", "110", "120", "130", "140"], colors: ["Xanh biển", "Cam"],
    shortDescription: "Lưng chun dây rút, lót lưới bên trong. Nhanh khô sau 15 phút.",
    description: "Quần bơi mặc ra biển hoặc đi bể bơi.",
    soldCount: 300,
  },
  // ---- Lễ Tết ---------------------------------------------------------------
  {
    name: "Áo dài cách tân bé gái gấm hoa",
    category: "do-le-tet", brand: "Bông Nhỏ", shape: "vay", tone: ["#f7b7c3", "#c0392b"],
    gender: "BE_GAI", ageGroups: ["1-3y", "4-6y", "7-12y"], occasions: ["tet", "sinh-nhat"],
    material: "Gấm lụa, lót cotton",
    price: 359000, salePrice: 299000, sizes: ["90", "100", "110", "120", "130", "140"], colors: ["Đỏ", "Hồng"],
    shortDescription: "Áo dài gấm kèm quần, lót cotton bên trong không ngứa. Kèm băng đô cùng màu.",
    description: "Bé diện Tết, chụp ảnh đầu năm.\n\n- Lót cotton toàn thân\n- Khoá kéo bên hông, không phải cài nút",
    soldCount: 690, isFeatured: true,
  },
  {
    name: "Bộ vest bé trai nơ cổ",
    category: "do-le-tet", brand: "Bông Nhỏ", shape: "khoac", tone: ["#d6dbe3", "#2e3a4d"],
    gender: "BE_TRAI", ageGroups: ["1-3y", "4-6y", "7-12y"], occasions: ["sinh-nhat", "tet"],
    material: "Vải tuyết mưa co giãn, lót lụa",
    price: 459000, salePrice: 389000, sizes: ["90", "100", "110", "120", "130", "140"], colors: ["Xám ghi", "Xanh navy"],
    shortDescription: "Set 4 món: áo vest, sơ mi, quần âu lưng chun, nơ cổ. Lịch sự mà vẫn thoải mái.",
    description: "Cho bé trai đi đám cưới, dự tiệc, chụp ảnh gia đình.",
    soldCount: 210,
  },
  // ---- Phụ kiện -------------------------------------------------------------
  {
    name: "Nón tai bèo vải xô chống nắng",
    category: "phu-kien", brand: "Mầm Xanh", shape: "mu", tone: ["#fff1b8", "#c9a227"],
    gender: "UNISEX", ageGroups: ["6-12m", "1-3y", "4-6y"], occasions: ["di-choi", "di-bien"],
    material: "Xô muslin 2 lớp",
    price: 89000, sizes: ["80", "100", "120"], colors: ["Vàng", "Be", "Xanh mint"],
    shortDescription: "Vành rộng che gáy, dây quai cài nút không siết cổ. Gấp gọn bỏ túi.",
    description: "Size nón theo chiều cao bé: 80 (6–18 tháng), 100 (2–3 tuổi), 120 (4–6 tuổi).",
    soldCount: 540,
  },
];

/** Số pseudo-random cố định để mỗi lần seed tồn kho giống nhau. */
function hashNumber(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// ---------------------------------------------------------------------------
// Bài viết và trang chính sách
// ---------------------------------------------------------------------------

const PAGES = [
  {
    title: "Giới thiệu Zakids",
    slug: "gioi-thieu",
    excerpt: "Zakids làm quần áo cho bé 0–12 tuổi: vải mềm, size chuẩn, mẹ mua online không lo sai size.",
    content:
      "Zakids bắt đầu từ một câu hỏi rất quen: mua đồ online cho con, làm sao chọn đúng size?\n\n## Điều Zakids cam kết\n- Vải tiếp xúc da bé đạt chuẩn OEKO-TEX, không huỳnh quang\n- Mỗi mẫu có bảng size đo thực tế, không chỉ ghi theo tuổi\n- Công cụ gợi ý size theo chiều cao, cân nặng của bé\n- Đổi size miễn phí 7 ngày, shipper đến tận nhà lấy\n\n## Mục tiêu của chúng tôi\nTỉ lệ đổi hàng do sai size dưới 5%. Mỗi lần mẹ phải đổi size là một lần Zakids xem lại bảng size của mẫu đó.",
  },
  {
    title: "Chính sách đổi size và đổi trả",
    slug: "chinh-sach-doi-tra",
    excerpt: "Đổi size miễn phí trong 7 ngày kể từ khi nhận hàng, shipper đến tận nhà lấy.",
    content:
      "## Đổi size miễn phí\n- Trong 7 ngày kể từ khi đơn giao thành công\n- Sản phẩm còn tem mác, chưa giặt, chưa qua sử dụng\n- Đổi online tại mục Đổi size: nhập mã đơn và số điện thoại, chọn size mới, hẹn giờ lấy hàng\n- Zakids chịu phí vận chuyển cả hai chiều cho lần đổi size đầu tiên\n\n## Đổi trả do lỗi\n- Lỗi đường may, phai màu, sai mẫu: đổi mới hoặc hoàn tiền 100%\n- Gửi ảnh lỗi qua Zalo để được xử lý trong ngày\n\n## Không áp dụng đổi\n- Đồ bơi, đồ lót, tất vì lý do vệ sinh (trừ khi lỗi sản xuất)",
  },
  {
    title: "Chính sách giao hàng",
    slug: "chinh-sach-giao-hang",
    excerpt: "Giao toàn quốc 2–4 ngày, nội thành 1–2 ngày. Miễn phí giao hàng đơn từ 399.000đ.",
    content:
      "## Thời gian giao\n- Nội thành TP.HCM, Hà Nội: 1–2 ngày\n- Tỉnh thành khác: 2–4 ngày\n\n## Phí giao hàng\n- Đồng giá 25.000đ\n- Miễn phí cho đơn từ 399.000đ\n\nMẹ được kiểm tra hàng trước khi thanh toán.",
  },
  {
    title: "Hướng dẫn thanh toán",
    slug: "huong-dan-thanh-toan",
    excerpt: "COD, chuyển khoản, quét mã QR, ví điện tử và thẻ.",
    content:
      "## Các cách thanh toán\n- Thanh toán khi nhận hàng (COD)\n- Chuyển khoản ngân hàng hoặc quét mã VietQR — mã QR điền sẵn số tiền và mã đơn\n- Ví điện tử và thẻ ATM, Visa, Mastercard qua cổng VNPay\n\nĐơn chuyển khoản được xác nhận tự động trong giờ làm việc.",
  },
  {
    title: "Chính sách bảo mật",
    slug: "chinh-sach-bao-mat",
    excerpt: "Zakids chỉ dùng thông tin của mẹ để giao hàng và chăm sóc đơn.",
    content:
      "## Thông tin thu thập\n- Họ tên, số điện thoại, địa chỉ giao hàng\n- Số đo của bé (nếu mẹ lưu hồ sơ bé) để gợi ý size\n\n## Cam kết\n- Không bán, không chia sẻ thông tin cho bên thứ ba ngoài đơn vị vận chuyển\n- Ảnh đánh giá có mặt bé chỉ được đăng sau khi nhân viên kiểm duyệt\n- Mẹ có thể yêu cầu xoá tài khoản và dữ liệu bất kỳ lúc nào",
  },
];

const POST_COVERS: Record<string, [string, string, string]> = {
  "cach-do-chieu-cao-can-nang-chon-size": ["📏", "#cdeee0", "#fdf6ec"],
  "chon-chat-lieu-vai-cho-be": ["🧵", "#fde0ea", "#fff6e5"],
  "danh-sach-do-so-sinh": ["👶", "#d9ecfb", "#fdf6ec"],
  "mac-gi-cho-be-di-bien": ["🏖️", "#fff1b8", "#d9ecfb"],
};

const POSTS = [
  {
    title: "Cách đo chiều cao, cân nặng để chọn size quần áo cho bé",
    slug: "cach-do-chieu-cao-can-nang-chon-size",
    excerpt: "Chọn size theo chiều cao chính xác hơn theo tuổi. Mẹ chỉ cần thước dây và 2 phút.",
    tags: ["chọn size", "mẹo hay"],
    content:
      "Cùng 2 tuổi nhưng có bé cao 85cm, có bé đã 95cm. Vì vậy Zakids đặt size theo chiều cao.\n\n## Đo chiều cao\n- Bé dưới 2 tuổi: đặt bé nằm thẳng, đo từ đỉnh đầu tới gót chân\n- Bé trên 2 tuổi: cho bé đứng sát tường, không mang dép\n\n## Khi bé nằm giữa hai size\n- Chọn size lớn hơn nếu bé lớn nhanh hoặc mẹ muốn mặc lâu\n- Đồ ngủ dáng ôm nên chọn đúng size\n\nMẹ có thể nhập số đo vào công cụ Gợi ý size để được tư vấn ngay.",
  },
  {
    title: "Vải sợi tre, cotton organic, xô muslin: chọn loại nào cho bé?",
    slug: "chon-chat-lieu-vai-cho-be",
    excerpt: "Mỗi loại vải hợp một mùa và một làn da. Bảng so sánh nhanh cho mẹ.",
    tags: ["chất liệu", "sơ sinh"],
    content:
      "## Cotton organic\nMềm, bền, thấm hút tốt. Hợp mặc hằng ngày, kể cả bé da nhạy cảm.\n\n## Sợi tre\nMát hơn cotton, kháng khuẩn tự nhiên. Rất hợp đồ ngủ và bé hay đổ mồ hôi.\n\n## Xô muslin\nDệt thưa nhiều lớp, thoáng khí nhất. Càng giặt càng mềm, hợp mùa hè.\n\n## Lưu ý chung\n- Giặt đồ mới trước khi cho bé mặc\n- Dùng nước giặt dành cho trẻ em, không dùng nước xả có hương nặng",
  },
  {
    title: "Chuẩn bị đồ sơ sinh: danh sách đủ dùng, không thừa",
    slug: "danh-sach-do-so-sinh",
    excerpt: "Mẹ bầu tháng cuối hay mua quá nhiều size 59. Đây là danh sách vừa đủ.",
    tags: ["sơ sinh", "mẹ bầu"],
    content:
      "Bé sơ sinh lớn rất nhanh, size 59 thường chỉ mặc được 4–6 tuần.\n\n## Gợi ý số lượng\n- Body đùi size 59: 4 cái, size 66: 6 cái\n- Bộ dài tay: 3 bộ\n- Nón, bao tay, bao chân: 2–3 bộ\n- Khăn sữa xô: 10 cái\n\nƯu tiên cúc bấm và áo cài lệch để thay đồ nhanh.",
  },
  {
    title: "Mặc gì cho bé đi biển để không bị cháy nắng",
    slug: "mac-gi-cho-be-di-bien",
    excerpt: "Đồ bơi tay dài, nón rộng vành và áo chống nắng UPF — bộ ba nên có.",
    tags: ["đi biển", "chống nắng"],
    content:
      "Da bé mỏng hơn da người lớn nên dễ cháy nắng.\n\n- Đồ bơi tay dài chống UV 50+\n- Nón tai bèo che gáy\n- Áo khoác chống nắng khi đi đường\n\nTránh cho bé tắm biển từ 10h đến 15h.",
  },
];

// ---------------------------------------------------------------------------

async function main() {
  console.log("Xoá dữ liệu cũ ...");
  await prisma.adminActivityLog.deleteMany();
  await prisma.exchangeRequest.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.priceHistory.deleteMany();
  await prisma.emailLog.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.review.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.flashSaleItem.deleteMany();
  await prisma.flashSale.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.post.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.childProfile.deleteMany();
  await prisma.address.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.user.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.aiConsultLog.deleteMany();
  await prisma.searchLog.deleteMany();

  console.log("Tạo tài khoản ...");
  const [adminHash, staffHash, customerHash] = await Promise.all([
    hashPassword("admin123"),
    hashPassword("nhanvien123"),
    hashPassword("khach123"),
  ]);

  const admin = await prisma.user.create({
    data: { name: "Chủ shop Zakids", email: "admin@zakids.vn", phone: "0909123456", passwordHash: adminHash, role: "ADMIN" },
  });
  await prisma.user.createMany({
    data: [
      { name: "Lan (kho)", email: "kho@zakids.vn", passwordHash: staffHash, role: "NHAN_VIEN_KHO" },
      { name: "Thảo (bán hàng)", email: "banhang@zakids.vn", passwordHash: staffHash, role: "NHAN_VIEN_BAN_HANG" },
      { name: "Minh (quản lý)", email: "quanly@zakids.vn", passwordHash: staffHash, role: "QUAN_LY" },
    ],
  });
  const customer = await prisma.user.create({
    data: {
      name: "Nguyễn Thu Hà",
      email: "me.bong@example.com",
      phone: "0912345678",
      passwordHash: customerHash,
      addresses: {
        create: {
          recipientName: "Nguyễn Thu Hà",
          phone: "0912345678",
          province: "TP. Hồ Chí Minh",
          district: "Quận 3",
          ward: "Phường Võ Thị Sáu",
          street: "45 Trần Quốc Thảo",
          isDefault: true,
        },
      },
      children: {
        create: [
          { name: "Bông", gender: "BE_GAI", birthDate: new Date(Date.now() - 30 * 30 * 24 * 3600 * 1000), heightCm: 94, weightKg: 13.5 },
          { name: "Bi", gender: "BE_TRAI", birthDate: new Date(Date.now() - 8 * 30 * 24 * 3600 * 1000), heightCm: 71, weightKg: 8.4 },
        ],
      },
    },
  });

  console.log("Tạo danh mục, thương hiệu ...");
  const categoryIds = new Map<string, string>();
  for (const [index, category] of CATEGORIES.entries()) {
    const created = await prisma.category.create({
      data: { ...category, position: index },
    });
    categoryIds.set(category.slug, created.id);
  }

  const brandIds = new Map<string, string>();
  for (const name of [...new Set(PRODUCTS.map((p) => p.brand))]) {
    const created = await prisma.brand.create({ data: { name, slug: slugify(name) } });
    brandIds.set(name, created.id);
  }

  console.log(`Tạo ${PRODUCTS.length} sản phẩm kèm size, màu và ảnh minh hoạ ...`);
  const productIds = new Map<string, { id: string; name: string; slug: string; image: string; price: number; sizes: string[]; colors: string[] }>();
  for (const [index, product] of PRODUCTS.entries()) {
    const slug = slugify(product.name);
    const sku = `ZK${String(index + 1).padStart(4, "0")}`;
    const images: string[] = [];
    for (let view = 0; view < 3; view++) {
      const file = `${slug}-${view + 1}.svg`;
      await writeProductImage(file, product.shape, product.tone[0], product.tone[1], product.name, view);
      images.push(`/products/${file}`);
    }

    const variants = product.sizes.flatMap((size, si) =>
      product.colors.map((color, ci) => {
        const h = hashNumber(`${slug}-${size}-${color}`);
        // Khoảng 1/9 biến thể hết hàng để thấy được ô size bị khoá
        const stock = h % 9 === 0 ? 0 : 3 + (h % 18);
        return {
          size,
          color,
          sku: `${sku}-${size}-${ci + 1}`,
          stock,
          position: si * 10 + ci,
        };
      }),
    );
    const stock = variants.reduce((sum, v) => sum + v.stock, 0);
    const care = product.material.toLowerCase().includes("tre")
      ? CARE_TRE
      : product.material.toLowerCase().includes("denim") || product.material.toLowerCase().includes("kaki")
        ? CARE_JEAN
        : CARE_COTTON;

    const created = await prisma.product.create({
      data: {
        name: product.name,
        slug,
        sku,
        shortDescription: product.shortDescription,
        description: product.description,
        price: product.price,
        salePrice: product.salePrice ?? null,
        stock,
        images,
        specs: {
          "Chất liệu": product.material,
          "Thương hiệu": product.brand,
          ...(product.specs ?? { "Xuất xứ": "Việt Nam" }),
        },
        gender: product.gender,
        ageGroups: product.ageGroups,
        occasions: product.occasions,
        material: product.material,
        safetyBadges: product.safetyBadges ?? ["Không huỳnh quang"],
        careGuide: care,
        sizeChart: product.sizeChart ?? undefined,
        videoUrl: product.videoUrl ?? null,
        isFeatured: product.isFeatured ?? false,
        soldCount: product.soldCount ?? 0,
        viewCount: (product.soldCount ?? 0) * 7,
        categoryId: categoryIds.get(product.category)!,
        brandId: brandIds.get(product.brand) ?? null,
        // Hàng "mới về" có ngày tạo gần đây, còn lại lùi về 1–3 tháng trước
        createdAt: new Date(Date.now() - (product.newDays ?? 30 + (index % 60)) * 24 * 3600 * 1000),
        variants: { create: variants },
      },
    });
    productIds.set(slug, { id: created.id, name: product.name, slug, image: images[0], price: product.salePrice ?? product.price, sizes: product.sizes, colors: product.colors });
  }

  console.log("Dựng chỉ mục tìm kiếm không dấu ...");
  await capNhatSearchTextToanBo();

  console.log("Tạo đánh giá mẫu ...");
  const reviewImages = [
    ["anh-khach-1.svg", "#fde0ea", "👧"],
    ["anh-khach-2.svg", "#d9ecfb", "👦"],
    ["anh-khach-3.svg", "#eefaf5", "👶"],
    ["anh-khach-4.svg", "#fff1b8", "🧒"],
  ] as const;
  for (const [file, color, emoji] of reviewImages) await writeReviewImage(file, color, emoji);

  const REVIEWS: { slug: string; author: string; rating: number; comment: string; size: string; fit: string; images?: string[]; reply?: string }[] = [
    { slug: "body-dui-cotton-organic-cuc-vai", author: "Mẹ Bin", rating: 5, comment: "Vải mềm thật sự, bé nhà mình da nhạy cảm mặc không bị mẩn. Cúc vai tiện lắm.", size: "66", fit: "VUA", images: ["/reviews/anh-khach-3.svg"], reply: "Cảm ơn mẹ Bin đã tin chọn Zakids! Bé lớn lên size 73 mẹ nhắn shop giữ hàng nhé." },
    { slug: "body-dui-cotton-organic-cuc-vai", author: "Thảo Nguyễn", rating: 5, comment: "Mua lần thứ 3 rồi, giặt máy vẫn không bai cổ.", size: "73", fit: "VUA" },
    { slug: "body-dui-cotton-organic-cuc-vai", author: "Mẹ Sóc", rating: 4, comment: "Đẹp, nhưng bé mình 8kg mặc 73 hơi rộng, chắc tháng sau là vừa.", size: "73", fit: "RONG" },
    { slug: "do-ngu-soi-tre-dai-tay-in-may", author: "Hương Lê", rating: 5, comment: "Bé ngủ điều hoà cả đêm không đổ mồ hôi lưng như đồ cotton cũ. Sẽ mua thêm màu hồng.", size: "100", fit: "VUA", images: ["/reviews/anh-khach-1.svg"] },
    { slug: "do-ngu-soi-tre-dai-tay-in-may", author: "Mẹ Cún", rating: 5, comment: "Bé 96cm mặc size 100 vừa in, đúng như công cụ gợi ý.", size: "100", fit: "VUA" },
    { slug: "do-ngu-soi-tre-dai-tay-in-may", author: "Phương Anh", rating: 4, comment: "Vải mát, nhưng dáng ôm nên bé nhà mình hơi mũm mĩm thì nên lên 1 size.", size: "110", fit: "NHO" },
    { slug: "vay-cong-chua-voan-tang-sinh-nhat", author: "Mẹ Na", rating: 5, comment: "Mặc sinh nhật 4 tuổi, cả lớp khen. Lót trong mềm, bé mặc cả buổi không kêu ngứa.", size: "110", fit: "VUA", images: ["/reviews/anh-khach-1.svg", "/reviews/anh-khach-4.svg"], reply: "Chúc bé Na thêm tuổi mới thật vui! Shop cảm ơn mẹ đã gửi ảnh ạ." },
    { slug: "vay-cong-chua-voan-tang-sinh-nhat", author: "Lan Phạm", rating: 5, comment: "Giao nhanh, hộp quà đẹp có cả thiệp.", size: "120", fit: "VUA" },
    { slug: "ao-thun-cotton-khung-long-be-trai", author: "Bố Tũn", rating: 5, comment: "Hình in không bong sau cả chục lần giặt. Giá tốt.", size: "100", fit: "VUA", images: ["/reviews/anh-khach-2.svg"] },
    { slug: "ao-thun-cotton-khung-long-be-trai", author: "Mẹ Su", rating: 4, comment: "Áo đẹp, form hơi rộng một chút.", size: "110", fit: "RONG" },
    { slug: "bo-thun-coc-tay-ke-soc-mua-he", author: "Ngọc Trâm", rating: 5, comment: "Mua 4 bộ cho bé mặc nhà, vải thoáng, giá hợp lý.", size: "90", fit: "VUA" },
    { slug: "ao-dai-cach-tan-be-gai-gam-hoa", author: "Mẹ Bống", rating: 5, comment: "Áo dài đẹp, đường may kỹ. Bé chụp ảnh Tết xinh lắm.", size: "100", fit: "VUA", images: ["/reviews/anh-khach-4.svg"] },
    { slug: "set-qua-so-sinh-7-mon-hop-gau", author: "Chị Hằng", rating: 5, comment: "Mua tặng em gái mới sinh, hộp quà sang, đồ bên trong mềm. Shop viết thiệp tay rất dễ thương.", size: "59", fit: "VUA" },
  ];
  for (const review of REVIEWS) {
    const product = productIds.get(review.slug);
    if (!product) throw new Error(`Không thấy sản phẩm ${review.slug} cho đánh giá mẫu`);
    await prisma.review.create({
      data: {
        productId: product.id,
        authorName: review.author,
        rating: review.rating,
        comment: review.comment,
        isApproved: true,
        isVerifiedPurchase: true,
        sizeBought: review.size,
        fit: review.fit,
        images: review.images ?? [],
        reply: review.reply ?? null,
        repliedAt: review.reply ? new Date() : null,
        userId: review.author === "Mẹ Bin" ? customer.id : null,
      },
    });
  }

  console.log("Tạo đơn hàng mẫu ...");
  const doNgu = productIds.get("do-ngu-soi-tre-dai-tay-in-may")!;
  const body = productIds.get("body-dui-cotton-organic-cuc-vai")!;
  const doNguVariant = await prisma.productVariant.findFirst({ where: { productId: doNgu.id, size: "100", color: "Xanh mây" } });
  const bodyVariant = await prisma.productVariant.findFirst({ where: { productId: body.id, size: "73", color: "Xanh mint" } });

  const completedOrder = await prisma.order.create({
    data: {
      code: generateOrderCode(),
      userId: customer.id,
      customerName: customer.name,
      customerPhone: "0912345678",
      customerEmail: customer.email,
      province: "TP. Hồ Chí Minh",
      district: "Quận 3",
      ward: "Phường Võ Thị Sáu",
      street: "45 Trần Quốc Thảo",
      subtotal: doNgu.price * 2 + body.price,
      shippingFee: 0,
      total: doNgu.price * 2 + body.price,
      status: "COMPLETED",
      paymentMethod: "COD",
      paymentStatus: "PAID",
      paidAt: new Date(Date.now() - 2 * 24 * 3600 * 1000),
      completedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000),
      createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000),
      items: {
        create: [
          { productId: doNgu.id, productName: doNgu.name, productSlug: doNgu.slug, productImage: doNgu.image, variantId: doNguVariant?.id, size: "100", color: "Xanh mây", unitPrice: doNgu.price, quantity: 2, lineTotal: doNgu.price * 2 },
          { productId: body.id, productName: body.name, productSlug: body.slug, productImage: body.image, variantId: bodyVariant?.id, size: "73", color: "Xanh mint", unitPrice: body.price, quantity: 1, lineTotal: body.price },
        ],
      },
    },
  });

  const vay = productIds.get("vay-cong-chua-voan-tang-sinh-nhat")!;
  const vayVariant = await prisma.productVariant.findFirst({ where: { productId: vay.id, size: "110" } });
  const shippingOrder = await prisma.order.create({
    data: {
      code: generateOrderCode(),
      customerName: "Trần Mai Anh",
      customerPhone: "0987654321",
      province: "Hà Nội",
      district: "Cầu Giấy",
      ward: "Dịch Vọng",
      street: "12 ngõ 68 Trần Thái Tông",
      subtotal: vay.price,
      shippingFee: 25000,
      giftWrap: true,
      giftMessage: "Chúc mừng sinh nhật bé Na 4 tuổi!",
      giftFee: 15000,
      total: vay.price + 25000 + 15000,
      status: "SHIPPING",
      paymentMethod: "BANK_TRANSFER",
      paymentStatus: "PAID",
      paidAt: new Date(),
      items: {
        create: [
          { productId: vay.id, productName: vay.name, productSlug: vay.slug, productImage: vay.image, variantId: vayVariant?.id, size: "110", color: vayVariant?.color ?? "", unitPrice: vay.price, quantity: 1, lineTotal: vay.price },
        ],
      },
    },
  });

  console.log("Tạo banner, mã giảm giá, giờ vàng ...");
  await writeBannerImage("bst-he.svg", "Bộ sưu tập Hè mát", "Sợi tre, xô muslin — bé chơi cả ngày không ướt lưng", "#cdeee0", "#fdf6ec", "#0f5c49");
  await writeBannerImage("chon-size.svg", "Chọn đúng size trong 10 giây", "Nhập chiều cao, cân nặng — Zakids gợi ý size ngay", "#fde0ea", "#fff6e5", "#9c2350");
  await writeBannerImage("qua-tang.svg", "Quà đầy tháng, thôi nôi", "Gói quà miễn phí kèm thiệp viết tay", "#e6dbf5", "#fdeef3", "#5b3e8f");
  await prisma.banner.createMany({
    data: [
      { title: "Bộ sưu tập Hè mát", image: "/banners/bst-he.svg", link: "/san-pham?chat-lieu=soi-tre,xo-muslin", order: 0 },
      { title: "Gợi ý size", image: "/banners/chon-size.svg", link: "/goi-y-size", order: 1 },
      { title: "Quà tặng", image: "/banners/qua-tang.svg", link: "/san-pham?dip=qua-tang", order: 2 },
    ],
  });

  await prisma.coupon.createMany({
    data: [
      { code: "ZAKIDS10", description: "Giảm 10% cho đơn đầu tiên, tối đa 50.000đ", type: "PERCENT", value: 10, minOrder: 200000, maxDiscount: 50000 },
      { code: "FREESHIP", description: "Giảm 25.000đ phí ship cho đơn từ 250.000đ", type: "FIXED", value: 25000, minOrder: 250000 },
    ],
  });

  const now = Date.now();
  const flashSlugs = ["bo-thun-coc-tay-ke-soc-mua-he", "ao-chong-nang-tai-meo-upf50", "dam-cotton-hoa-cuc-co-sen", "quan-short-kaki-be-trai"];
  await prisma.flashSale.create({
    data: {
      name: "Giờ vàng giá sốc",
      startsAt: new Date(now - 3600 * 1000),
      endsAt: new Date(now + 2 * 24 * 3600 * 1000),
      items: {
        create: flashSlugs.map((slug, index) => {
          const product = productIds.get(slug)!;
          return {
            productId: product.id,
            dealPrice: Math.round((product.price * 0.7) / 1000) * 1000,
            soLuong: 30,
            daBan: 8 + index * 5,
          };
        }),
      },
    },
  });

  console.log("Tạo bài viết Góc của mẹ và trang chính sách ...");
  await prisma.post.createMany({
    data: PAGES.map((page) => ({ ...page, type: "TRANG" as const, isPublished: true, publishedAt: new Date(), authorId: admin.id })),
  });
  for (const post of POSTS) {
    const [emoji, from, to] = POST_COVERS[post.slug] ?? ["🧸", "#cdeee0", "#fdf6ec"];
    await writePostCover(`${post.slug}.svg`, post.title, emoji, from, to);
  }
  await prisma.post.createMany({
    data: POSTS.map((post, index) => ({
      ...post,
      coverImage: `/posts/${post.slug}.svg`,
      type: "BAI_VIET" as const,
      isPublished: true,
      publishedAt: new Date(now - index * 3 * 24 * 3600 * 1000),
      authorId: admin.id,
    })),
  });

  console.log("Tạo thiết lập website ...");
  await prisma.setting.createMany({
    data: [
      { key: "hotline_chinh", value: "0909 123 456", label: "Hotline chính", group: "LIENHE" },
      { key: "hotline_phu", value: "0909 654 321", label: "Hotline phụ", group: "LIENHE" },
      { key: "email_kinh_doanh", value: "cskh@zakids.vn", label: "Email chăm sóc khách hàng", group: "LIENHE" },
      { key: "zalo", value: "0909123456", label: "Số Zalo tư vấn", group: "LIENHE" },
      { key: "dia_chi", value: "12 Nguyễn Trãi, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh", label: "Địa chỉ cửa hàng", group: "LIENHE" },
      { key: "gio_mo_cua", value: "8:30 – 21:30 (Thứ 2 – Chủ nhật)", label: "Giờ mở cửa", group: "LIENHE" },
      { key: "messenger", value: "", label: "Link Messenger (để trống là ẩn)", group: "MANGXAHOI" },
      { key: "shopee", value: "", label: "Link gian hàng Shopee", group: "MANGXAHOI" },
      { key: "lazada", value: "", label: "Link gian hàng Lazada", group: "MANGXAHOI" },
      { key: "phi_giao_hang", value: "25000", label: "Phí giao hàng (đồng)", group: "VANCHUYEN", description: "Áp dụng cho đơn dưới mức miễn phí" },
      { key: "nguong_mien_phi_giao_hang", value: "399000", label: "Đơn từ bao nhiêu thì miễn phí giao hàng (đồng)", group: "VANCHUYEN" },
      { key: "phi_goi_qua", value: "15000", label: "Phí gói quà kèm thiệp (đồng)", group: "VANCHUYEN" },
      { key: "thoi_gian_doi_tra", value: "7", label: "Số ngày được đổi size miễn phí", group: "CHINHSACH" },
      { key: "ten_cong_ty", value: "Công ty TNHH Zakids", label: "Tên công ty", group: "DOANHNGHIEP" },
      { key: "ma_so_doanh_nghiep", value: "", label: "Mã số doanh nghiệp", group: "DOANHNGHIEP" },
      { key: "ngan_hang", value: "", label: "Mã ngân hàng VietQR (VCB, MB, TCB...)", group: "DOANHNGHIEP" },
      { key: "so_tai_khoan", value: "", label: "Số tài khoản nhận chuyển khoản", group: "DOANHNGHIEP" },
      { key: "chu_tai_khoan", value: "", label: "Tên chủ tài khoản", group: "DOANHNGHIEP" },
    ],
  });

  await prisma.adminActivityLog.createMany({
    data: [
      { userId: admin.id, action: "UPDATE", entityType: "Order", entityId: completedOrder.id, description: `Cập nhật đơn ${completedOrder.code} sang Hoàn tất` },
      { userId: admin.id, action: "UPDATE", entityType: "Order", entityId: shippingOrder.id, description: `Cập nhật đơn ${shippingOrder.code} sang Đang giao` },
    ],
  });

  const totals = {
    "Danh mục": await prisma.category.count(),
    "Sản phẩm": await prisma.product.count(),
    "Biến thể size/màu": await prisma.productVariant.count(),
    "Đánh giá": await prisma.review.count(),
    "Đơn hàng": await prisma.order.count(),
    "Bài viết và trang": await prisma.post.count(),
  };
  console.log("\nHoàn tất. Dữ liệu đã nạp:");
  for (const [label, value] of Object.entries(totals)) console.log(`  ${label}: ${value}`);
  console.log(`\n  Chủ shop: ${admin.email} / admin123`);
  console.log("  Nhân viên (mật khẩu nhanvien123): kho@zakids.vn, banhang@zakids.vn, quanly@zakids.vn");
  console.log(`  Khách hàng: ${customer.email} / khach123`);
  console.log(`  Tra cứu đơn mẫu: ${completedOrder.code} — SĐT 0912345678 (đã giao, đổi size được)`);
  console.log(`                   ${shippingOrder.code} — SĐT 0987654321 (đang giao)\n`);
}

main()
  .catch((error) => {
    console.error("Nạp dữ liệu thất bại:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
