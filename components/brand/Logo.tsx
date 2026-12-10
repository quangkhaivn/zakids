import { BRAND } from "@/lib/site-config";

/** Chữ Zakids nhiều màu pastel — đổi tên thương hiệu trong lib/site-config.ts */
const COLORS = ["#167a62", "#c93466", "#d9902b", "#2f7fc1", "#167a62", "#c93466"];

export default function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-black tracking-tight ${
        size === "sm" ? "text-xl" : "text-2xl sm:text-[28px]"
      }`}
      aria-label={BRAND.name}
    >
      <span
        aria-hidden
        className={`grid place-items-center rounded-full bg-accent-100 ${
          size === "sm" ? "size-8 text-base" : "size-9 text-lg sm:size-10"
        }`}
      >
        🧸
      </span>
      <span aria-hidden>
        {BRAND.name.split("").map((char, index) => (
          <span key={index} style={{ color: COLORS[index % COLORS.length] }}>
            {char}
          </span>
        ))}
      </span>
    </span>
  );
}
