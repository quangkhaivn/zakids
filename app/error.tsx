"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCw, Home, Phone } from "lucide-react";
import { DEFAULT_SETTINGS, telHref } from "@/lib/site-config";

/**
 * Màn hình khi có lỗi bất ngờ ở phía máy chủ.
 *
 * Nguyên nhân hay gặp nhất khi chạy trên máy là quên bật PostgreSQL, nên trang
 * này nói thẳng cách xử lý thay vì để khách nhìn màn hình lỗi kỹ thuật.
 * Số hotline lấy từ giá trị mặc định vì lúc này database có thể đang không đọc được.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Lỗi trang:", error);
  }, [error]);

  const isDatabaseError =
    error.message.includes("ECONNREFUSED") ||
    error.message.includes("PrismaClient") ||
    error.message.includes("database");

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-amber-100 text-amber-700">
        <AlertTriangle className="size-7" aria-hidden />
      </span>

      <h1 className="mt-4 text-xl font-extrabold sm:text-2xl">
        Trang này đang gặp sự cố
      </h1>

      <p className="mt-2 text-sm text-muted">
        {isDatabaseError
          ? "Website không kết nối được tới cơ sở dữ liệu. Nếu bạn đang chạy trên máy cá nhân, nhiều khả năng máy chủ dữ liệu chưa được bật."
          : "Đã có lỗi ngoài dự tính. Bạn thử tải lại trang, nếu vẫn không được thì gọi cho cửa hàng."}
      </p>

      {isDatabaseError && (
        <p className="mt-3 rounded-lg bg-surface px-4 py-3 text-left text-xs text-muted">
          Cách xử lý: mở cửa sổ dòng lệnh trong thư mục dự án và chạy
          <code className="mx-1 rounded bg-white px-1.5 py-0.5 font-mono">
            npm run db:start
          </code>
          rồi tải lại trang này.
        </p>
      )}

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => retry()}
          className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          <RotateCw className="size-4" aria-hidden />
          Thử lại
        </button>
        <Link
          href="/"
          className="flex items-center gap-1.5 rounded-lg border border-line px-5 py-2.5 text-sm font-semibold transition hover:border-brand-500"
        >
          <Home className="size-4" aria-hidden />
          Về trang chủ
        </Link>
        <a
          href={telHref(DEFAULT_SETTINGS.hotlineChinh)}
          className="flex items-center gap-1.5 rounded-lg border border-line px-5 py-2.5 text-sm font-semibold transition hover:border-brand-500"
        >
          <Phone className="size-4" aria-hidden />
          {DEFAULT_SETTINGS.hotlineChinh}
        </a>
      </div>

      {error.digest && (
        <p className="mt-4 font-mono text-xs text-muted">
          Mã lỗi: {error.digest}
        </p>
      )}
    </div>
  );
}
