import { Star } from "lucide-react";

export default function Stars({
  value,
  className = "size-3.5",
}: {
  value: number;
  className?: string;
}) {
  return (
    <span className="flex" role="img" aria-label={`${value.toFixed(1)} trên 5 sao`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={`${className} ${
            index < Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "text-line"
          }`}
          aria-hidden
        />
      ))}
    </span>
  );
}
