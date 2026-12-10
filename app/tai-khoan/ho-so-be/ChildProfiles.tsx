"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, Ruler, ShoppingBag } from "lucide-react";
import { luuHoSoBeAction, xoaHoSoBeAction } from "@/app/actions/children";
import {
  AGE_GROUPS,
  GENDERS,
  adviseSize,
  ageText,
  monthsOld,
  genderLabel,
} from "@/lib/kids";
import { formatDate } from "@/lib/format";

type Child = {
  id: string;
  name: string;
  birthDate: string;
  gender: string;
  heightCm: number | null;
  weightKg: number | null;
  updatedAt: string;
};

function goiYMuaSam(child: Child) {
  const params = new URLSearchParams();
  const months = child.birthDate ? monthsOld(new Date(child.birthDate)) : null;
  const group =
    months !== null
      ? AGE_GROUPS.find((g) => months >= g.fromMonths && months < g.toMonths)
      : undefined;
  if (group) params.set("tuoi", group.code);
  const gender = GENDERS.find((g) => g.code === child.gender);
  if (gender && gender.code !== "UNISEX") params.set("gioi", gender.slug);
  const advice = child.heightCm
    ? adviseSize({ heightCm: child.heightCm, weightKg: child.weightKg })
    : null;
  if (advice) params.set("size", advice.size);
  return { months, advice, href: `/san-pham?${params.toString()}` };
}

export default function ChildProfiles({ items }: { items: Child[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Child | "new" | null>(items.length === 0 ? "new" : null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await luuHoSoBeAction(data);
      if (result.ok) {
        setEditing(null);
        router.refresh();
      } else setError(result.error);
    });
  }

  function remove(child: Child) {
    if (!confirm(`Xoá hồ sơ của ${child.name}?`)) return;
    startTransition(async () => {
      await xoaHoSoBeAction(child.id);
      router.refresh();
    });
  }

  const input =
    "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500";
  const current = editing && editing !== "new" ? editing : null;

  return (
    <div className="mt-5 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((child) => {
          const { months, advice, href } = goiYMuaSam(child);
          return (
            <article key={child.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-extrabold">
                    {child.gender === "BE_GAI" ? "👧" : child.gender === "BE_TRAI" ? "👦" : "🧒"} {child.name}
                  </p>
                  <p className="text-sm text-muted">
                    {genderLabel(child.gender)}
                    {months !== null && ` · ${ageText(months)}`}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setEditing(child)} className="rounded-full p-2 hover:bg-surface" aria-label={`Sửa hồ sơ ${child.name}`}>
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <button type="button" onClick={() => remove(child)} className="rounded-full p-2 text-red-600 hover:bg-red-50" aria-label={`Xoá hồ sơ ${child.name}`}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              </div>

              <p className="mt-2 text-sm">
                {child.heightCm ? `${child.heightCm} cm` : "Chưa có chiều cao"}
                {child.weightKg ? ` · ${child.weightKg} kg` : ""}
                <span className="text-xs text-muted"> (cập nhật {formatDate(child.updatedAt)})</span>
              </p>

              {advice ? (
                <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-mint-50 px-3 py-2 text-sm">
                  <Ruler className="size-4 text-brand-600" aria-hidden />
                  Size gợi ý: <strong>{advice.size}</strong>
                  {advice.roomier && <span className="text-muted">(mặc lâu: {advice.roomier})</span>}
                </p>
              ) : (
                <p className="mt-2 text-xs text-muted">Thêm chiều cao để shop gợi ý size.</p>
              )}

              <Link
                href={href}
                className="mt-3 flex items-center justify-center gap-1.5 rounded-full bg-brand-500 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
              >
                <ShoppingBag className="size-4" aria-hidden />
                Xem đồ vừa với {child.name}
              </Link>
            </article>
          );
        })}

        {editing === null && items.length < 6 && (
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line text-sm font-semibold text-muted hover:border-brand-500 hover:text-brand-600"
          >
            <Plus className="size-6" aria-hidden />
            Thêm bé
          </button>
        )}
      </div>

      {editing && (
        <form key={current?.id ?? "new"} onSubmit={save} className="rounded-2xl bg-cream-50 p-4">
          <p className="font-bold">{current ? `Sửa hồ sơ ${current.name}` : "Thêm hồ sơ bé"}</p>
          {current && <input type="hidden" name="id" value={current.id} />}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-muted">Tên / biệt danh</span>
              <input name="name" required maxLength={40} defaultValue={current?.name} placeholder="Bé Na" className={input} />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted">Ngày sinh</span>
              <input name="birthDate" type="date" defaultValue={current?.birthDate} className={input} />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted">Bé là</span>
              <select name="gender" defaultValue={current?.gender ?? "UNISEX"} className={input}>
                <option value="BE_GAI">Bé gái</option>
                <option value="BE_TRAI">Bé trai</option>
                <option value="UNISEX">Không chọn</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-semibold text-muted">Chiều cao (cm)</span>
                <input name="heightCm" type="number" inputMode="numeric" min={40} max={180} defaultValue={current?.heightCm ?? ""} className={input} />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-muted">Cân nặng (kg)</span>
                <input name="weightKg" type="number" inputMode="decimal" step="0.1" min={2} max={90} defaultValue={current?.weightKg ?? ""} className={input} />
              </label>
            </div>
          </div>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={pending} className="flex items-center gap-1.5 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Lưu
            </button>
            {items.length > 0 && (
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold">
                Huỷ
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
