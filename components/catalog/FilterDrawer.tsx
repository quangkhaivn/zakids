"use client";

import { useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

/**
 * Bộ lọc trên điện thoại: một tấm trượt từ dưới lên. Nội dung bên trong là
 * các đường dẫn do máy chủ dựng sẵn; bấm lọc xong tấm vẫn mở để mẹ chọn tiếp,
 * bấm "Xem kết quả" thì đóng.
 */
export default function FilterDrawer({
  activeCount,
  total,
  children,
}: {
  activeCount: number;
  total: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold lg:hidden"
        aria-haspopup="dialog"
      >
        <SlidersHorizontal className="size-4" aria-hidden />
        Bộ lọc
        {activeCount > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-brand-500 text-[11px] text-white">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Bộ lọc sản phẩm">
          <button
            type="button"
            className="absolute inset-0 bg-ink/40"
            onClick={() => setOpen(false)}
            aria-label="Đóng bộ lọc"
          />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-3xl bg-white">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-base font-extrabold">Lọc sản phẩm</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1.5 hover:bg-surface"
                aria-label="Đóng"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>
            <div className="border-t border-line p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full rounded-full bg-brand-500 py-3 text-sm font-bold text-white"
              >
                Xem {total} sản phẩm
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
