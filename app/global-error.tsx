"use client";

import { useEffect } from "react";
import { DEFAULT_SETTINGS } from "@/lib/site-config";

/**
 * Lưới an toàn cuối cùng: chạy khi lỗi xảy ra ngay trong bố cục gốc, lúc mà
 * trang app/error.tsx cũng không hiện ra được.
 *
 * Vì thay thế cả thẻ html và body nên không dùng được Tailwind của trang, toàn
 * bộ kiểu hiển thị phải viết thẳng vào đây.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Lỗi toàn trang:", error);
  }, [error]);

  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f4f5f7",
          color: "#1a1a1a",
          fontFamily:
            "'Segoe UI', system-ui, -apple-system, Arial, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "32rem",
            width: "100%",
            background: "#ffffff",
            borderRadius: "12px",
            padding: "32px",
            textAlign: "center",
            boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "13px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: "#167a62",
            }}
          >
            ZAKIDS
          </p>

          <h1 style={{ margin: "12px 0 0", fontSize: "22px" }}>
            Website đang tạm gián đoạn
          </h1>

          <p
            style={{
              margin: "10px 0 0",
              fontSize: "15px",
              lineHeight: 1.6,
              color: "#6b7280",
            }}
          >
            Bạn thử tải lại trang sau ít phút. Cần mua hàng gấp, bạn gọi trực
            tiếp cho cửa hàng.
          </p>

          <div
            style={{
              marginTop: "20px",
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            <button
              type="button"
              onClick={() => retry()}
              style={{
                background: "#0057d9",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "12px 20px",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Tải lại trang
            </button>
            <a
              href={`tel:${DEFAULT_SETTINGS.hotlineChinh.replace(/\s/g, "")}`}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                padding: "12px 20px",
                fontSize: "14px",
                fontWeight: 600,
                color: "#1a1a1a",
                textDecoration: "none",
              }}
            >
              Gọi {DEFAULT_SETTINGS.hotlineChinh}
            </a>
          </div>

          {error.digest && (
            <p
              style={{
                margin: "16px 0 0",
                fontSize: "12px",
                color: "#9ca3af",
                fontFamily: "monospace",
              }}
            >
              Mã lỗi: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
