/**
 * Đổi mật khẩu cho một tài khoản.
 *
 * Cách dùng:
 *   npm run doi-mat-khau -- email@cua-ban.com MatKhauMoi123
 *
 * Mật khẩu được mã hoá bcrypt trước khi lưu, không bao giờ lưu dạng chữ thường.
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/password";

async function main() {
  const [email, newPassword] = process.argv.slice(2);

  if (!email || !newPassword) {
    console.error(
      "Thiếu thông tin.\nCách dùng: npm run doi-mat-khau -- email@cua-ban.com MatKhauMoi123",
    );
    process.exit(1);
  }

  if (newPassword.length < 6) {
    console.error("Mật khẩu phải có ít nhất 6 ký tự.");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true, name: true, email: true, role: true },
  });

  if (!user) {
    console.error(`Không tìm thấy tài khoản có email "${email}".`);
    process.exit(1);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword) },
  });

  console.log(
    `Đã đổi mật khẩu cho ${user.name} (${user.email}, quyền ${user.role}).`,
  );
  console.log("Các thiết bị đang đăng nhập vẫn giữ phiên cho tới khi hết hạn.");
}

main()
  .catch((error) => {
    console.error("Đổi mật khẩu thất bại:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
