import { NextResponse, type NextRequest } from "next/server";

/**
 * Chặn sớm người chưa đăng nhập ở khu vực quản trị.
 *
 * Đây chỉ là lớp kiểm tra nhanh dựa trên sự có mặt của cookie phiên. Việc xác
 * thực chữ ký và kiểm tra quyền ADMIN thật sự nằm ở app/admin/layout.tsx
 * (requireAdmin) — nơi đọc được cơ sở dữ liệu.
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("tgth_session");

  if (!hasSession) {
    const loginUrl = new URL("/tai-khoan/dang-nhap", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
