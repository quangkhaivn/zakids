"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Banner = {
  id: string;
  title: string;
  image: string;
  link: string | null;
};

export default function BannerSlider({ banners }: { banners: Banner[] }) {
  const [index, setIndex] = useState(0);

  const next = useCallback(
    () => setIndex((value) => (value + 1) % banners.length),
    [banners.length],
  );
  const previous = () =>
    setIndex((value) => (value - 1 + banners.length) % banners.length);

  // Tự chuyển ảnh mỗi 5 giây
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(next, 5000);
    return () => window.clearInterval(timer);
  }, [banners.length, next]);

  if (banners.length === 0) return null;

  const current = banners[index];
  const content = (
    <Image
      src={current.image}
      alt={current.title}
      fill
      priority
      sizes="(max-width: 1024px) 100vw, 66vw"
      className="object-cover"
    />
  );

  return (
    <div className="relative aspect-[1200/520] overflow-hidden rounded-3xl bg-cream-50">
      {current.link ? (
        <Link href={current.link} className="block size-full">
          {content}
        </Link>
      ) : (
        content
      )}

      {banners.length > 1 && (
        <>
          <button
            type="button"
            onClick={previous}
            aria-label="Banner trước"
            className="absolute left-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-ink transition hover:bg-white"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Banner kế tiếp"
            className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-ink transition hover:bg-white"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {banners.map((banner, dotIndex) => (
              <button
                key={banner.id}
                type="button"
                onClick={() => setIndex(dotIndex)}
                aria-label={`Xem banner ${dotIndex + 1}`}
                aria-current={dotIndex === index}
                className={`h-1.5 rounded-full transition-all ${
                  dotIndex === index ? "w-6 bg-white" : "w-1.5 bg-white/60"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
