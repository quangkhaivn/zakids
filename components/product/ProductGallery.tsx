"use client";

import Image from "next/image";
import { useState } from "react";
import { PlayCircle, ZoomIn } from "lucide-react";

/** Lấy mã video YouTube từ mọi dạng link: watch?v=, youtu.be/, shorts/ */
function youtubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/,
  );
  return match ? match[1] : null;
}

/**
 * Ảnh sản phẩm có phóng to chất vải khi rê chuột (hoặc chạm trên điện thoại)
 * và video bé mặc thật — hai thứ giúp bố mẹ tin "hàng thật giống ảnh".
 */
export default function ProductGallery({
  images,
  name,
  videoUrl,
}: {
  images: string[];
  name: string;
  videoUrl?: string | null;
}) {
  const gallery = images.length > 0 ? images : ["/products/placeholder.svg"];
  const [active, setActive] = useState<number | "video">(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");

  const ytId = videoUrl ? youtubeId(videoUrl) : null;

  function track(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setOrigin(`${x}% ${y}%`);
  }

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-line bg-white">
        {active === "video" && videoUrl ? (
          ytId ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
              title={`Video ${name}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 size-full"
            />
          ) : (
            <video
              src={videoUrl}
              controls
              autoPlay
              playsInline
              className="absolute inset-0 size-full bg-black object-contain"
            />
          )
        ) : (
          <div
            className={`absolute inset-0 ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
            onPointerEnter={(event) => event.pointerType === "mouse" && setZoom(true)}
            onPointerLeave={() => setZoom(false)}
            onPointerMove={track}
            onClick={() => setZoom((value) => !value)}
          >
            <Image
              src={gallery[active as number]}
              alt={name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover transition-transform duration-200"
              style={{ transform: zoom ? "scale(2.2)" : "scale(1)", transformOrigin: origin }}
            />
            {!zoom && (
              <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-muted">
                <ZoomIn className="size-3.5" aria-hidden />
                Phóng to xem chất vải
              </span>
            )}
          </div>
        )}
      </div>

      {(gallery.length > 1 || videoUrl) && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {gallery.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Xem ảnh ${index + 1}`}
              aria-current={index === active}
              className={`relative size-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition ${
                index === active ? "border-brand-500" : "border-line"
              }`}
            >
              <Image src={image} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
          {videoUrl && (
            <button
              type="button"
              onClick={() => setActive("video")}
              aria-label="Xem video bé mặc thật"
              aria-current={active === "video"}
              className={`grid size-16 shrink-0 place-items-center rounded-xl border-2 bg-accent-50 text-[10px] font-bold text-accent-600 transition ${
                active === "video" ? "border-accent-500" : "border-line"
              }`}
            >
              <PlayCircle className="size-6" aria-hidden />
              Video
            </button>
          )}
        </div>
      )}
    </div>
  );
}
