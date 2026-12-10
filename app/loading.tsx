/**
 * Khung chờ hiện trong lúc trang đang tải dữ liệu.
 * Giữ đúng bố cục lưới sản phẩm để nội dung không nhảy khi tải xong.
 */
export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-5" aria-busy="true" aria-live="polite">
      <span className="sr-only">Đang tải nội dung</span>

      <div className="h-40 animate-pulse rounded-xl bg-white sm:h-56" />

      <div className="mt-6 h-5 w-48 animate-pulse rounded bg-white" />

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="animate-pulse overflow-hidden rounded-xl border border-line bg-white"
          >
            <div className="aspect-square bg-surface" />
            <div className="space-y-2 p-3">
              <div className="h-3 w-16 rounded bg-surface" />
              <div className="h-4 w-full rounded bg-surface" />
              <div className="h-4 w-2/3 rounded bg-surface" />
              <div className="h-8 w-full rounded bg-surface" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
