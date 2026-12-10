"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toggleWishlistAction } from "@/app/actions/wishlist";

export default function WishlistButton({
  productId,
  initialLiked,
  slug,
}: {
  productId: string;
  initialLiked: boolean;
  slug: string;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [pending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      const result = await toggleWishlistAction(productId);
      if (result.ok) {
        setLiked(result.liked);
      } else if (result.needLogin) {
        router.push(
          `/tai-khoan/dang-nhap?next=${encodeURIComponent(`/san-pham/${slug}`)}`,
        );
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={liked}
      aria-label={liked ? "Bỏ khỏi yêu thích" : "Thêm vào yêu thích"}
      className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-white transition hover:border-accent-500 disabled:opacity-60"
    >
      <Heart
        className={`size-5 transition ${liked ? "fill-accent-500 text-accent-500" : "text-muted"}`}
        aria-hidden
      />
    </button>
  );
}
