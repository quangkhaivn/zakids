import ExcelJS from "exceljs";
import { capNhatSearchText } from "@/lib/product-search";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { buildProductSearchText, boDau } from "@/lib/text";
import { AGE_GROUPS, OCCASIONS, SIZE_CODES } from "@/lib/kids";
import { syncVariants, type VariantInput } from "@/lib/variants";

/**
 * Nhập sản phẩm hàng loạt từ file Excel.
 *
 * Gõ tay 32 sản phẩm mẫu thì được, nhưng đưa vài nghìn mã hàng thật lên
 * website thì không. Đây là thứ chặn việc thay dữ liệu mẫu bằng catalog thật.
 *
 * Quy trình cố ý chia hai bước: đọc file và soát lỗi trước, ghi vào kho dữ
 * liệu sau. Nhân viên nhìn thấy dòng nào sai, sai chỗ nào trước khi bấm nhận.
 */

/** Tên cột trong file Excel. Nhận cả dạng có dấu lẫn không dấu. */
export const COT = {
  sku: "Mã SKU",
  name: "Tên sản phẩm",
  category: "Danh mục",
  brand: "Thương hiệu",
  price: "Giá bán",
  salePrice: "Giá khuyến mãi",
  variants: "Size và tồn kho",
  gender: "Dành cho",
  ageGroups: "Nhóm tuổi",
  occasions: "Dịp",
  material: "Chất liệu",
  safetyBadges: "Nhãn an toàn",
  shortDescription: "Mô tả ngắn",
  description: "Mô tả chi tiết",
  images: "Ảnh",
  specs: "Thông số",
  status: "Trạng thái",
} as const;

export type DongNhap = {
  /** Số dòng trong file Excel, để nhân viên tìm đúng chỗ mà sửa */
  dong: number;
  sku: string;
  name: string;
  categorySlug: string;
  brandName: string | null;
  price: number;
  salePrice: number | null;
  variants: VariantInput[];
  gender: "BE_TRAI" | "BE_GAI" | "UNISEX";
  ageGroups: string[];
  occasions: string[];
  material: string | null;
  safetyBadges: string[];
  shortDescription: string | null;
  description: string | null;
  images: string[];
  specs: Record<string, string>;
  status: "ACTIVE" | "HIDDEN";
  /** THEM nếu chưa có mã SKU này, CAP_NHAT nếu đã có */
  hanhDong: "THEM" | "CAP_NHAT";
};

export type DongLoi = {
  dong: number;
  sku: string;
  loi: string;
};

export type KetQuaDoc = {
  hopLe: DongNhap[];
  loi: DongLoi[];
  tongDong: number;
};

const dongSchema = z.object({
  sku: z.string().trim().min(1, "Thiếu mã SKU"),
  name: z.string().trim().min(3, "Tên sản phẩm quá ngắn"),
  price: z.number().int().positive("Giá bán phải lớn hơn 0"),
  salePrice: z.number().int().nonnegative().nullable(),
});

/**
 * Cột "Size và tồn kho": "90:5 | 100:3" hoặc có màu "90 Hồng:5 | 90 Xanh:2".
 * Trả về null kèm lý do nếu có ô viết sai.
 */
function docSize(text: string): { ok: true; rows: VariantInput[] } | { ok: false; loi: string } {
  const rows: VariantInput[] = [];
  for (const phan of text.split(/[|\n;]/).map((p) => p.trim()).filter(Boolean)) {
    const viTri = phan.lastIndexOf(":");
    if (viTri <= 0) return { ok: false, loi: `Ô size "${phan}" thiếu số lượng, viết dạng 90:5` };
    const truoc = phan.slice(0, viTri).trim();
    const soLuong = Number(phan.slice(viTri + 1).replace(/[^\d]/g, ""));
    const [size, ...mau] = truoc.split(/\s+/);
    if (!SIZE_CODES.includes(size)) {
      return { ok: false, loi: `Size "${size}" không có trong bảng size (${SIZE_CODES.join(", ")})` };
    }
    rows.push({ size, color: mau.join(" "), stock: Number.isFinite(soLuong) ? soLuong : 0 });
  }
  if (rows.length === 0) return { ok: false, loi: "Thiếu cột Size và tồn kho" };
  return { ok: true, rows };
}

/** "Bé gái", "be trai", "unisex"... */
function docGioiTinh(text: string): "BE_TRAI" | "BE_GAI" | "UNISEX" {
  const giaTri = boDau(text);
  if (giaTri.includes("gai")) return "BE_GAI";
  if (giaTri.includes("trai")) return "BE_TRAI";
  return "UNISEX";
}

/** Nhận cả mã ("1-3y") lẫn nhãn ("1–3 tuổi", "1-3 tuoi") ngăn bằng dấu phẩy. */
function docDanhSachMa(
  text: string,
  danhSach: readonly { code: string; label: string }[],
): string[] {
  const chuan = (value: string) => boDau(value).replace(/[–—]/g, "-").replace(/\s+/g, " ");
  return text
    .split(/[,|\n]/)
    .map((phan) => chuan(phan))
    .filter(Boolean)
    .map((phan) => danhSach.find((item) => item.code === phan || chuan(item.label) === phan)?.code)
    .filter((code): code is string => Boolean(code));
}

function doc(row: ExcelJS.Row, cot: Map<string, number>, ten: string): string {
  const index = cot.get(ten);
  if (!index) return "";

  const value = row.getCell(index).value;
  if (value === null || value === undefined) return "";

  // Ô công thức trả về object có .result; ô liên kết trả về .text
  if (typeof value === "object") {
    if ("result" in value) return String(value.result ?? "").trim();
    if ("text" in value) return String(value.text ?? "").trim();
    if ("richText" in value) {
      return value.richText.map((phan) => phan.text).join("").trim();
    }
    return "";
  }

  return String(value).trim();
}

/** "25.990.000" hoặc "25990000 đ" đều ra 25990000. */
function docSo(text: string): number | null {
  if (!text) return null;
  const so = text.replace(/[^\d]/g, "");
  if (!so) return null;
  const n = Number(so);
  return Number.isFinite(n) ? n : null;
}

/**
 * Đọc cột Trạng thái. Mặc định là đang bán, chỉ ẩn khi ghi rõ.
 *
 * So khớp trọn giá trị chứ không tìm chuỗi con: chữ "đang bán" bỏ dấu thành
 * "dang ban", mà tìm chuỗi con "an" trong đó thì lại hoá ra ẩn.
 */
function docTrangThai(text: string): "ACTIVE" | "HIDDEN" {
  const giaTri = boDau(text);
  const LA_AN = new Set([
    "an",
    "tam an",
    "ngung ban",
    "ngung kinh doanh",
    "hidden",
    "0",
    "khong",
  ]);

  return LA_AN.has(giaTri) ? "HIDDEN" : "ACTIVE";
}

/** "CPU: Core i5 | RAM: 16GB" thành { CPU: "Core i5", RAM: "16GB" }. */
function docThongSo(text: string): Record<string, string> {
  if (!text) return {};

  const ketQua: Record<string, string> = {};
  for (const phan of text.split(/[|\n]/)) {
    const viTri = phan.indexOf(":");
    if (viTri <= 0) continue;

    const khoa = phan.slice(0, viTri).trim();
    const giaTri = phan.slice(viTri + 1).trim();
    if (khoa && giaTri) ketQua[khoa] = giaTri;
  }

  return ketQua;
}

/**
 * Đọc file Excel và soát lỗi từng dòng.
 *
 * Không ghi gì vào kho dữ liệu. Chỉ trả về danh sách dòng hợp lệ và danh sách
 * dòng sai kèm lý do.
 */
export async function docFileExcel(buffer: ArrayBuffer): Promise<KetQuaDoc> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return { hopLe: [], loi: [], tongDong: 0 };
  }

  // Dòng đầu là tên cột. Ghi nhớ cột nào nằm ở vị trí nào, để nhân viên xếp
  // lại thứ tự cột trong Excel vẫn nhập được.
  const cot = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, colNumber) => {
    const ten = String(cell.value ?? "").trim();
    if (ten) cot.set(ten, colNumber);
  });

  const [categories, brands, sanPhamCu] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
    prisma.brand.findMany({ select: { id: true, name: true } }),
    prisma.product.findMany({ select: { sku: true } }),
  ]);

  const danhMucTheoTen = new Map(
    categories.flatMap((item) => [
      [item.name.toLowerCase(), item.slug],
      [item.slug.toLowerCase(), item.slug],
    ]),
  );
  const hangDaCo = new Set(brands.map((item) => item.name.toLowerCase()));
  const skuDaCo = new Set(sanPhamCu.map((item) => item.sku.toLowerCase()));

  const hopLe: DongNhap[] = [];
  const loi: DongLoi[] = [];
  const skuTrongFile = new Set<string>();
  let tongDong = 0;

  for (let i = 2; i <= sheet.rowCount; i++) {
    const row = sheet.getRow(i);
    const sku = doc(row, cot, COT.sku);
    const name = doc(row, cot, COT.name);

    // Dòng trống hoàn toàn thì bỏ qua, không tính là lỗi
    if (!sku && !name) continue;
    tongDong++;

    const tenDanhMuc = doc(row, cot, COT.category);
    const categorySlug = danhMucTheoTen.get(tenDanhMuc.toLowerCase());

    if (!categorySlug) {
      loi.push({
        dong: i,
        sku: sku || "(trống)",
        loi: tenDanhMuc
          ? `Không có danh mục "${tenDanhMuc}" trong hệ thống`
          : "Thiếu danh mục",
      });
      continue;
    }

    if (skuTrongFile.has(sku.toLowerCase())) {
      loi.push({ dong: i, sku, loi: "Mã SKU bị lặp trong chính file này" });
      continue;
    }

    const parsed = dongSchema.safeParse({
      sku,
      name,
      price: docSo(doc(row, cot, COT.price)) ?? 0,
      salePrice: docSo(doc(row, cot, COT.salePrice)),
    });

    if (!parsed.success) {
      loi.push({
        dong: i,
        sku: sku || "(trống)",
        loi: parsed.error.issues[0].message,
      });
      continue;
    }

    const { price, salePrice } = parsed.data;
    if (salePrice !== null && salePrice > 0 && salePrice >= price) {
      loi.push({
        dong: i,
        sku,
        loi: "Giá khuyến mãi phải nhỏ hơn giá bán",
      });
      continue;
    }

    const sizes = docSize(doc(row, cot, COT.variants));
    if (!sizes.ok) {
      loi.push({ dong: i, sku, loi: sizes.loi });
      continue;
    }

    const ageGroups = docDanhSachMa(doc(row, cot, COT.ageGroups), AGE_GROUPS);
    if (ageGroups.length === 0) {
      loi.push({ dong: i, sku, loi: "Thiếu hoặc sai cột Nhóm tuổi (ví dụ: 1–3 tuổi, 4–6 tuổi)" });
      continue;
    }

    const tenHang = doc(row, cot, COT.brand);

    skuTrongFile.add(sku.toLowerCase());
    hopLe.push({
      dong: i,
      sku: parsed.data.sku,
      name: parsed.data.name,
      categorySlug,
      brandName: tenHang || null,
      price,
      salePrice: salePrice && salePrice > 0 ? salePrice : null,
      variants: sizes.rows,
      gender: docGioiTinh(doc(row, cot, COT.gender)),
      ageGroups,
      occasions: docDanhSachMa(doc(row, cot, COT.occasions), OCCASIONS),
      material: doc(row, cot, COT.material) || null,
      safetyBadges: doc(row, cot, COT.safetyBadges)
        .split(/[|,\n]/)
        .map((item) => item.trim())
        .filter(Boolean),
      shortDescription: doc(row, cot, COT.shortDescription) || null,
      description: doc(row, cot, COT.description) || null,
      images: doc(row, cot, COT.images)
        .split(/[|,\n]/)
        .map((item) => item.trim())
        .filter(Boolean),
      specs: docThongSo(doc(row, cot, COT.specs)),
      status: docTrangThai(doc(row, cot, COT.status)),
      hanhDong: skuDaCo.has(sku.toLowerCase()) ? "CAP_NHAT" : "THEM",
    });

    // Hãng chưa có trong hệ thống thì sẽ được tạo mới lúc ghi; ghi nhớ ở đây
    // để hai dòng cùng hãng mới không báo trùng
    if (tenHang) hangDaCo.add(tenHang.toLowerCase());
  }

  return { hopLe, loi, tongDong };
}

export type KetQuaGhi = {
  daThem: number;
  daCapNhat: number;
  hangMoi: string[];
  /** Dòng ghi hỏng. File nghìn dòng thì vài dòng hỏng không được làm đổ cả lần nhập. */
  ghiHong: DongLoi[];
};

/**
 * Tìm đường dẫn chưa ai dùng cho sản phẩm mới.
 *
 * Hai sản phẩm khác mã nhưng trùng tên sẽ sinh ra cùng một đường dẫn — ví dụ
 * hai phiên bản RAM khác nhau của cùng một mẫu máy. Gặp trùng thì gắn thêm mã
 * SKU vào sau, vẫn đọc được mà chắc chắn không đụng nhau.
 */
async function timSlugTrong(name: string, sku: string): Promise<string> {
  const goc = slugify(name) || slugify(sku);

  const daDung = await prisma.product.findUnique({
    where: { slug: goc },
    select: { id: true },
  });
  if (!daDung) return goc;

  const kemSku = `${goc}-${slugify(sku)}`;
  const daDung2 = await prisma.product.findUnique({
    where: { slug: kemSku },
    select: { id: true },
  });
  if (!daDung2) return kemSku;

  // Cùng tên lẫn cùng mã thì thêm số đếm. Vòng lặp có trần để không quay mãi.
  for (let i = 2; i < 100; i++) {
    const thu = `${kemSku}-${i}`;
    const co = await prisma.product.findUnique({
      where: { slug: thu },
      select: { id: true },
    });
    if (!co) return thu;
  }

  return `${kemSku}-${Date.now()}`;
}

/**
 * Ghi danh sách dòng đã soát vào kho dữ liệu.
 *
 * Mỗi dòng ghi riêng chứ không gộp một giao dịch lớn: file vài nghìn dòng mà
 * gộp hết vào một giao dịch thì chỉ cần một dòng hỏng là mất sạch, và khoá
 * bảng sản phẩm lâu tới mức website ngoài kia đứng hình.
 */
export async function ghiSanPham(
  danhSach: DongNhap[],
  adminId: string,
): Promise<KetQuaGhi> {
  const [categories, brands] = await Promise.all([
    prisma.category.findMany({ select: { id: true, slug: true, name: true } }),
    prisma.brand.findMany({ select: { id: true, name: true } }),
  ]);

  const danhMucTheoSlug = new Map(categories.map((c) => [c.slug, c]));
  const hangTheoTen = new Map(
    brands.map((b) => [b.name.toLowerCase(), b.id] as const),
  );

  let daThem = 0;
  let daCapNhat = 0;
  const hangMoi: string[] = [];
  const ghiHong: DongLoi[] = [];

  for (const dong of danhSach) {
    try {
      const ketQua = await ghiMotDong(
        dong,
        danhMucTheoSlug,
        hangTheoTen,
        hangMoi,
        adminId,
      );
      if (ketQua === "THEM") daThem++;
      else if (ketQua === "CAP_NHAT") daCapNhat++;
    } catch (error) {
      console.error(`Ghi dòng ${dong.dong} (${dong.sku}) thất bại:`, error);
      ghiHong.push({
        dong: dong.dong,
        sku: dong.sku,
        loi: error instanceof Error ? error.message : "Lỗi không xác định",
      });
    }
  }

  return { daThem, daCapNhat, hangMoi, ghiHong };
}

/** Ghi một dòng. Tách riêng để lỗi của dòng này không ảnh hưởng dòng khác. */
async function ghiMotDong(
  dong: DongNhap,
  danhMucTheoSlug: Map<string, { id: string; slug: string; name: string }>,
  hangTheoTen: Map<string, string>,
  hangMoi: string[],
  adminId: string,
): Promise<"THEM" | "CAP_NHAT" | null> {
  const category = danhMucTheoSlug.get(dong.categorySlug);
  if (!category) return null;

  let brandId: string | null = null;
  if (dong.brandName) {
      const khoa = dong.brandName.toLowerCase();
      let id = hangTheoTen.get(khoa);

      if (!id) {
        // Hãng mới thì tạo luôn, đỡ bắt nhân viên khai báo trước khi nhập file
        const brand = await prisma.brand.create({
          data: { name: dong.brandName, slug: slugify(dong.brandName) },
          select: { id: true },
        });
        id = brand.id;
        hangTheoTen.set(khoa, id);
        hangMoi.push(dong.brandName);
      }

      brandId = id;
    }

    const searchText = buildProductSearchText({
      name: dong.name,
      sku: dong.sku,
      shortDescription: dong.shortDescription,
      brandName: dong.brandName,
      categoryName: category.name,
      specs: dong.specs,
    });

    const chung = {
      name: dong.name,
      categoryId: category.id,
      brandId,
      price: dong.price,
      salePrice: dong.salePrice,
      gender: dong.gender,
      ageGroups: dong.ageGroups,
      occasions: dong.occasions,
      material: dong.material,
      safetyBadges: dong.safetyBadges,
      shortDescription: dong.shortDescription,
      description: dong.description,
      specs: dong.specs,
      status: dong.status,
      searchText,
    };

    const cu = await prisma.product.findUnique({
      where: { sku: dong.sku },
      select: { id: true, price: true, salePrice: true },
    });

    if (cu) {
      await prisma.product.update({
        where: { id: cu.id },
        data: {
          ...chung,
          // File không ghi ảnh thì giữ nguyên ảnh cũ, đừng xoá mất
          ...(dong.images.length > 0 ? { images: dong.images } : {}),
        },
      });

      if (cu.price !== dong.price || cu.salePrice !== dong.salePrice) {
        await prisma.priceHistory.create({
          data: {
            productId: cu.id,
            oldPrice: cu.price,
            newPrice: dong.price,
            oldSalePrice: cu.salePrice,
            newSalePrice: dong.salePrice,
            reason: "Nhập hàng loạt từ file Excel",
            changedById: adminId,
          },
        });
      }

      await ghiSize(cu.id, dong, adminId, `Cập nhật tồn kho từ file Excel (dòng ${dong.dong})`);
      await capNhatSearchText(cu.id);

      return "CAP_NHAT";
    } else {
      const moi = await prisma.product.create({
        data: {
          ...chung,
          sku: dong.sku,
          slug: await timSlugTrong(dong.name, dong.sku),
          images: dong.images,
        },
        select: { id: true },
      });

      await ghiSize(moi.id, dong, adminId, `Tồn kho ban đầu khi nhập từ file Excel (dòng ${dong.dong})`);
      await capNhatSearchText(moi.id);

      return "THEM";
  }
}

async function ghiSize(productId: string, dong: DongNhap, adminId: string, note: string) {
  await prisma.$transaction(async (tx) => {
    const stock = await syncVariants(tx, {
      productId,
      productSku: dong.sku,
      variants: dong.variants,
      userId: adminId,
      note,
    });
    await tx.product.update({ where: { id: productId }, data: { stock } });
  });
}

/** Sinh file Excel mẫu, có sẵn tên cột và một dòng ví dụ. */
export async function taoFileMau(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Zakids";
  const sheet = workbook.addWorksheet("Sản phẩm");

  const cot = [
    { key: COT.sku, width: 14 },
    { key: COT.name, width: 46 },
    { key: COT.category, width: 20 },
    { key: COT.brand, width: 14 },
    { key: COT.price, width: 14 },
    { key: COT.salePrice, width: 16 },
    { key: COT.variants, width: 34 },
    { key: COT.gender, width: 12 },
    { key: COT.ageGroups, width: 22 },
    { key: COT.occasions, width: 22 },
    { key: COT.material, width: 14 },
    { key: COT.safetyBadges, width: 36 },
    { key: COT.shortDescription, width: 40 },
    { key: COT.description, width: 40 },
    { key: COT.images, width: 30 },
    { key: COT.specs, width: 50 },
    { key: COT.status, width: 12 },
  ];

  sheet.columns = cot.map((item) => ({ header: item.key, width: item.width }));

  const header = sheet.getRow(1);
  header.font = { bold: true, name: "Arial", size: 11 };
  header.alignment = { vertical: "middle" };
  header.height = 22;

  sheet.addRow([
    "ZK-9001",
    "Đồ bộ cotton bé gái 1–3 tuổi họa tiết thỏ",
    "Đồ bộ",
    "Zakids",
    189000,
    159000,
    "90 Hồng:5 | 100 Hồng:5 | 90 Vàng kem:3 | 100 Vàng kem:3",
    "Bé gái",
    "1–3 tuổi",
    "Đi chơi, Đồ ngủ",
    "Cotton",
    "Cotton 100% | Không chất huỳnh quang | Cúc bấm an toàn",
    "Mềm, thoáng, mặc cả ngày không bí",
    "Mô tả dài hiển thị ở trang chi tiết sản phẩm.",
    "/products/do-bo-tho.svg",
    "Thành phần: 100% cotton | Xuất xứ: Việt Nam",
    "Đang bán",
  ]);

  // Ghi chú cách dùng, đặt cách bảng vài dòng để không bị đọc nhầm thành dữ liệu
  const huongDan = [
    "",
    "HƯỚNG DẪN",
    "Xoá dòng ví dụ phía trên trước khi nhập dữ liệu thật.",
    "Mã SKU đã có trong hệ thống thì sản phẩm được cập nhật, chưa có thì thêm mới.",
    "Danh mục phải trùng tên danh mục đang có trên website.",
    "Thương hiệu chưa có sẽ được tạo tự động.",
    "Size và tồn kho: mỗi ô dạng  size màu:số lượng  ngăn nhau bằng |, ví dụ  90 Hồng:5 | 100 Hồng:3. Một màu thì bỏ chữ màu: 90:5",
    "Size hợp lệ: 59, 66, 73, 80, 90, 100, 110, 120, 130, 140, 150 (đặt theo chiều cao cm).",
    "Dành cho: Bé gái, Bé trai hoặc Dùng chung. Nhóm tuổi: 0–6 tháng, 6–12 tháng, 1–3 tuổi, 4–6 tuổi, 7–12 tuổi.",
    "Dịp: Đi học, Đi chơi, Đồ ngủ, Sinh nhật, Tết, Đi biển, Đầy tháng thôi nôi, Quà tặng — ngăn bằng dấu phẩy.",
    "Nhiều ảnh thì ngăn nhau bằng dấu gạch đứng |",
    "Thông số viết dạng  Tên: Giá trị  và ngăn nhau bằng dấu gạch đứng |",
    "Cột Trạng thái để trống hoặc ghi Đang bán; ghi Ẩn nếu chưa muốn hiện.",
  ];

  huongDan.forEach((dong, i) => {
    const row = sheet.getRow(4 + i);
    row.getCell(1).value = dong;
    if (dong === "HƯỚNG DẪN") row.getCell(1).font = { bold: true };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
