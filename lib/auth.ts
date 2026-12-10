import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/generated/prisma/client";
import { coQuyen, laNhanVien, type KhuVuc } from "@/lib/permissions";

export { hashPassword, verifyPassword } from "@/lib/password";

const COOKIE_NAME = "tgth_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

/** Giá trị mẫu đi kèm .env.example — chỉ dùng để chạy thử trên máy. */
const PLACEHOLDER_SECRET = "CHI-DUNG-DE-CHAY-THU-TREN-MAY-HAY-DOI-KHI-TRIEN-KHAI";

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 16) {
    throw new Error(
      "Thiếu AUTH_SECRET trong .env (cần chuỗi ngẫu nhiên tối thiểu 16 ký tự).",
    );
  }

  // Khoá mẫu nằm công khai trong mã nguồn nên ai cũng giả mạo được phiên đăng
  // nhập. Chặn hẳn ở môi trường chạy thật thay vì để lọt âm thầm.
  if (process.env.NODE_ENV === "production" && secret === PLACEHOLDER_SECRET) {
    throw new Error(
      "AUTH_SECRET đang là giá trị mẫu. Hãy tạo chuỗi bí mật riêng trước khi chạy thật:\n" +
        '  node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"',
    );
  }

  return new TextEncoder().encode(secret);
}

/** Ký JWT và đặt cookie phiên đăng nhập. */
export async function createSession(user: SessionUser): Promise<void> {
  const token = await new SignJWT({
    name: user.name,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

/**
 * Đọc phiên từ cookie. Trả về null khi chưa đăng nhập hoặc token không hợp lệ.
 * Luôn đối chiếu lại với cơ sở dữ liệu để tài khoản bị xoá/đổi quyền không còn hiệu lực.
 */
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true },
    });

    return user;
  } catch {
    return null;
  }
}

/** Dùng trong trang cần đăng nhập; tự chuyển hướng sang trang đăng nhập nếu chưa. */
export async function requireUser(redirectTo = "/tai-khoan/dang-nhap"): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect(redirectTo);
  return user;
}

/**
 * Dùng trong khu vực quản trị.
 *
 * Truyền khu vực để chặn đúng theo vai trò: nhân viên kho vào mục đơn hàng thì
 * bị đẩy về trang tổng quan, chứ không phải đẩy ra ngoài website.
 *
 * Không truyền gì thì chỉ cần là nhân viên. Mọi hành động ghi dữ liệu đều phải
 * gọi hàm này kèm khu vực tương ứng — giấu nút trên giao diện không phải là
 * phân quyền, ai cũng gọi thẳng được hành động máy chủ.
 */
export async function requireAdmin(khuVuc?: KhuVuc): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect("/tai-khoan/dang-nhap?next=/admin");
  if (!laNhanVien(user.role)) redirect("/");
  if (khuVuc && !coQuyen(user.role, khuVuc)) redirect("/admin");
  return user;
}
