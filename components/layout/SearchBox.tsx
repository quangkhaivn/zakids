"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef } from "react";
import { Search } from "lucide-react";

export default function SearchBox({
  className = "",
  autoFocus = false,
}: {
  className?: string;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const keyword = searchParams.get("q") ?? "";

  return (
    <form
      className={className}
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const value = inputRef.current?.value.trim();
        if (value) router.push(`/tim-kiem?q=${encodeURIComponent(value)}`);
      }}
    >
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <input
          // key gắn với từ khoá trên URL: khi khách tìm từ mới hoặc bấm nút back,
          // ô nhập được dựng lại với đúng giá trị mới mà không cần useEffect.
          key={keyword}
          ref={inputRef}
          type="search"
          autoFocus={autoFocus}
          defaultValue={keyword}
          placeholder="Tìm “đồ bộ bé gái”, “váy 2 tuổi”…"
          aria-label="Tìm kiếm sản phẩm"
          className="w-full rounded-full border border-line bg-surface py-2.5 pl-9 pr-24 text-sm outline-none transition focus:border-brand-500 focus:bg-white"
        />
        <button
          type="submit"
          className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-brand-500 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Tìm
        </button>
      </div>
    </form>
  );
}
