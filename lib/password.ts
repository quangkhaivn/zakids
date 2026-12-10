import bcrypt from "bcryptjs";

/**
 * Tách riêng khỏi lib/auth.ts để script nạp dữ liệu (chạy bằng Node thuần)
 * dùng được mà không kéo theo các API chỉ chạy trong Server Component.
 */

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
