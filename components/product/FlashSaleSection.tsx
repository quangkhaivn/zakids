"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Zap } from "lucide-react";
import { formatPrice } from "@/lib/format";

export type DealHienThi = {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image: string | null;
  giaGoc: number;
  dealPrice: number;
  soLuong: number;
  daBan: number;
  stock: number;
};

function demNguoc(ketThuc: number) {
  const conLai = Math.max(0, ketThuc - Date.now());
  const giay = Math.floor(conLai / 1000);

  return {
    het: conLai <= 0,
    gio: String(Math.floor(giay / 3600)).padStart(2, "0"),
    phut: String(Math.floor((giay % 3600) / 60)).padStart(2, "0"),
    giay: String(giay % 60).padStart(2, "0"),
  };
}

export default function FlashSaleSection({
  tenDot,
  ketThucISO,
  deals,
}: {
  tenDot: string;
  /** Mốc kết thúc dạng chuỗi ISO, để máy chủ và trình duyệt hiểu giống nhau */
  ketThucISO: string;
  deals: DealHienThi[];
}) {
  const ketThuc = new Date(ketThucISO).getTime();

  // Lần render đầu phải khớp với máy chủ, nên chưa đếm ngay; đồng hồ chạy từ
  // sau khi trang gắn vào trình duyệt
  const [dongHo, setDongHo] = useState<ReturnType<typeof demNguoc> | null>(null);

  useEffect(() => {
    const dem = () => setDongHo(demNguoc(ketThuc));

    // Nhịp đầu chạy ngay sau khi trang gắn xong chứ không nằm thẳng trong thân
    // effect, để không đẩy thêm một lượt vẽ lại ngay lúc đang vẽ
    const ngay = setTimeout(dem, 0);
    const moiGiay = setInterval(dem, 1000);

    return () => {
      clearTimeout(ngay);
      clearInterval(moiGiay);
    };
  }, [ketThuc]);

  // Hết giờ thì ẩn hẳn, khỏi để khách bấm mua rồi nhận giá khác
  if (dongHo?.het) return null;

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-accent-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-accent-500 px-4 py-3">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
          <Zap className="size-5 fill-white" aria-hidden />
          {tenDot}
        </h2>

        <div className="flex items-center gap-1.5 text-white">
          <span className="text-xs font-medium">Kết thúc sau</span>
          {dongHo ? (
            <span className="flex items-center gap-1 font-mono text-sm font-bold">
              <span className="rounded bg-black/25 px-1.5 py-1">{dongHo.gio}</span>
              :
              <span className="rounded bg-black/25 px-1.5 py-1">{dongHo.phut}</span>
              :
              <span className="rounded bg-black/25 px-1.5 py-1">{dongHo.giay}</span>
            </span>
          ) : (
            <span className="font-mono text-sm font-bold">--:--:--</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 p-3 md:grid-cols-3 lg:grid-cols-4">
        {deals.map((deal) => {
          const conLai = deal.soLuong - deal.daBan;
          const phanTram =
            deal.soLuong > 0
              ? Math.min(100, Math.round((deal.daBan / deal.soLuong) * 100))
              : 0;
          const giam = Math.round(
            ((deal.giaGoc - deal.dealPrice) / deal.giaGoc) * 100,
          );

          return (
            <article
              key={deal.id}
              className="flex flex-col overflow-hidden rounded-xl border border-line"
            >
              <Link
                href={`/san-pham/${deal.slug}`}
                className="relative block aspect-[4/5] bg-cream-50"
              >
                <Image
                  src={deal.image ?? "/products/placeholder.svg"}
                  alt={deal.name}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover"
                />
                {giam > 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-white">
                    -{giam}%
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col gap-1.5 p-3">
                <h3 className="line-clamp-2 text-sm font-semibold leading-snug">
                  <Link
                    href={`/san-pham/${deal.slug}`}
                    className="transition hover:text-brand-500"
                  >
                    {deal.name}
                  </Link>
                </h3>

                <div className="mt-auto">
                  <p className="text-lg font-extrabold text-accent-600">
                    {formatPrice(deal.dealPrice)}
                  </p>
                  <p className="text-xs text-muted line-through">
                    {formatPrice(deal.giaGoc)}
                  </p>

                  <div className="mt-1.5">
                    <div
                      className="h-1.5 overflow-hidden rounded-full bg-surface"
                      role="progressbar"
                      aria-valuenow={phanTram}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Đã bán ${deal.daBan} trên ${deal.soLuong} suất`}
                    >
                      <div
                        className="h-full rounded-full bg-accent-500"
                        style={{ width: `${Math.max(phanTram, 4)}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      {conLai > 0
                        ? `Còn ${conLai} suất giá này`
                        : "Đã hết suất giá này"}
                    </p>
                  </div>

                  {/* Đồ trẻ em phải chọn size, nên dẫn vào trang sản phẩm
                      thay vì bỏ thẳng vào giỏ. Giá deal do máy chủ tính lại
                      lúc đặt hàng. */}
                  <Link
                    href={`/san-pham/${deal.slug}`}
                    className="mt-2 block rounded-full bg-accent-500 py-2 text-center text-xs font-bold text-white transition hover:bg-accent-600"
                  >
                    {deal.stock > 0 ? "Chọn size" : "Xem sản phẩm"}
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
