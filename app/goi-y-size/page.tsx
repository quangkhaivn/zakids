import Link from "next/link";
import type { Metadata } from "next";
import SizeAdvisor from "@/components/product/SizeAdvisor";
import SizeChartTable from "@/components/product/SizeChartTable";

export const metadata: Metadata = {
  title: "Gợi ý size cho bé theo chiều cao, cân nặng",
  description:
    "Nhập chiều cao và cân nặng của bé để biết nên mặc size nào. Kèm bảng size chuẩn từ sơ sinh đến 12 tuổi và cách đo cho bé.",
};

export default function SizeGuidePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">Bé mặc size nào?</h1>
      <p className="mt-1 text-sm text-muted">
        Size ở Zakids ghi theo chiều cao của bé (cm). Nhập số đo, shop gợi ý
        size vừa và size rộng hơn nếu mẹ muốn bé mặc lâu.
      </p>

      <div className="mt-5 rounded-3xl bg-mint-50 p-5">
        <SizeAdvisor />
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-extrabold">Bảng size chuẩn</h2>
        <p className="mt-1 text-sm text-muted">
          Mỗi mẫu còn có bảng số đo thực tế riêng ngay trên trang sản phẩm.
        </p>
        <div className="mt-3">
          <SizeChartTable chart={null} />
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-extrabold">📐 Đo chiều cao</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>Dưới 2 tuổi: cho bé nằm thẳng, đo từ đỉnh đầu tới gót chân.</li>
            <li>Từ 2 tuổi: đứng sát tường, bỏ giày, đặt sách phẳng trên đầu rồi đo.</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-extrabold">💡 Mẹo chọn size</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>Ở giữa hai size thì chọn size lớn hơn.</li>
            <li>Bé mũm mĩm (cân nặng vượt bảng) thì lên 1 size.</li>
            <li>Đồ bơi, đồ ôm chọn đúng size theo chiều cao.</li>
          </ul>
        </div>
      </section>

      <p className="mt-6 text-sm">
        Đã mua mà không vừa?{" "}
        <Link href="/doi-size" className="font-bold text-brand-600 hover:underline">
          Đổi size miễn phí, shop qua tận nhà lấy
        </Link>
        .
      </p>
    </div>
  );
}
