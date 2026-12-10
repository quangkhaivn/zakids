import Link from "next/link";
import { ChevronLeft, Download } from "lucide-react";
import ImportProducts from "@/components/admin/ImportProducts";
import { requireAdmin } from "@/lib/auth";

export default async function ImportPage() {
  await requireAdmin("san-pham");

  return (
    <div>
      <Link
        href="/admin/san-pham"
        className="flex items-center gap-1 text-sm text-muted transition hover:text-brand-500"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Quay lại danh sách sản phẩm
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">Nhập sản phẩm từ Excel</h1>
          <p className="text-sm text-muted">
            Thêm mới và cập nhật giá, tồn kho theo size cho nhiều sản phẩm cùng
            lúc
          </p>
        </div>

        {/* Thẻ a thường chứ không phải Link: đây là file tải về, chuyển trang
            kiểu Next.js sẽ cố dựng nó thành một trang và không tải file. */}
        <a
          href="/admin/san-pham/nhap-excel/mau"
          download
          className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold transition hover:border-brand-500"
        >
          <Download className="size-4" aria-hidden />
          Tải file mẫu
        </a>
      </div>

      <div className="mt-4 max-w-4xl">
        <ImportProducts />
      </div>

      <section className="mt-4 max-w-4xl rounded-xl bg-brand-50 p-5">
        <h2 className="text-sm font-extrabold">Vài điều cần biết</h2>
        <ul className="mt-2 space-y-1.5 text-sm">
          <li className="flex gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
            Hệ thống nhận biết sản phẩm qua <strong>mã SKU</strong>. Mã đã có thì
            cập nhật, mã chưa có thì thêm mới — nên có thể dùng chính file này để
            cập nhật giá hàng tháng.
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
            Cột <strong>Danh mục</strong> phải trùng với tên danh mục đang có trên
            website. Thương hiệu mới thì hệ thống tự tạo.
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
            Để trống cột <strong>Ảnh</strong> khi cập nhật thì ảnh cũ được giữ
            nguyên, không bị xoá mất.
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
            Đổi giá hoặc đổi tồn kho đều được ghi vào lịch sử giá và sổ kho, nên
            sau này vẫn đối chiếu được.
          </li>
        </ul>
      </section>
    </div>
  );
}
