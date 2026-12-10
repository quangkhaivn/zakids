/**
 * Dựng lại chuỗi tìm kiếm không dấu cho toàn bộ sản phẩm.
 *
 * Chạy sau khi nhập hàng loạt từ Excel, hoặc sau khi đổi cách ghép chuỗi tìm
 * kiếm trong lib/text.ts.
 *
 * Cách dùng: npm run cap-nhat-tim-kiem
 */
import "dotenv/config";
import { capNhatSearchTextToanBo } from "../lib/product-search";
import { prisma } from "../lib/prisma";

async function main() {
  const soLuong = await capNhatSearchTextToanBo();
  console.log(`Đã cập nhật chuỗi tìm kiếm cho ${soLuong} sản phẩm.`);
}

main()
  .catch((error) => {
    console.error("Cập nhật thất bại:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
