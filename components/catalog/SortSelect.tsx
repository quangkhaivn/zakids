"use client";

import { useRouter } from "next/navigation";

export default function SortSelect({
  value,
  options,
}: {
  value: string;
  options: { code: string; label: string; href: string }[];
}) {
  const router = useRouter();

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden text-muted sm:inline">Sắp xếp</span>
      <select
        value={value}
        onChange={(event) => {
          const option = options.find((item) => item.code === event.target.value);
          if (option) router.push(option.href, { scroll: false });
        }}
        className="rounded-full border border-line bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-brand-500"
        aria-label="Sắp xếp sản phẩm"
      >
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
