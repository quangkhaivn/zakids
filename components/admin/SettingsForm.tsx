"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, AlertCircle } from "lucide-react";
import { saveSettingsAction } from "@/app/actions/settings";

export type SettingRow = {
  key: string;
  value: string;
  label: string;
  group: string;
  description: string | null;
};

const GROUP_LABEL: Record<string, string> = {
  LIENHE: "Thông tin liên hệ",
  MANGXAHOI: "Chat và gian hàng sàn",
  DOANHNGHIEP: "Thông tin doanh nghiệp (hiện ở chân trang)",
  VANCHUYEN: "Giao hàng",
  CHINHSACH: "Chính sách",
  CHUNG: "Chung",
};

/** Khoá nào là số tiền hoặc số ngày thì dùng ô nhập số. */
const NUMBER_KEYS = new Set([
  "phi_giao_hang",
  "nguong_mien_phi_giao_hang",
  "thoi_gian_doi_tra",
  "phi_goi_qua",
]);

export default function SettingsForm({ rows }: { rows: SettingRow[] }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(rows.map((row) => [row.key, row.value])),
  );
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [pending, startTransition] = useTransition();

  const changed = rows.some((row) => values[row.key] !== row.value);

  const groups = rows.reduce<Record<string, SettingRow[]>>((acc, row) => {
    const list = acc[row.group] ?? [];
    list.push(row);
    acc[row.group] = list;
    return acc;
  }, {});

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);

    startTransition(async () => {
      const result = await saveSettingsAction(
        rows
          .filter((row) => values[row.key] !== row.value)
          .map((row) => ({ key: row.key, value: values[row.key] })),
      );

      if (result.ok) {
        setMessage({ type: "ok", text: result.message });
        router.refresh();
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-4">
      {Object.entries(groups).map(([group, groupRows]) => (
        <section key={group} className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-extrabold">
            {GROUP_LABEL[group] ?? group}
          </h2>

          <div className="mt-3 space-y-3">
            {groupRows.map((row) => (
              <label key={row.key} className="block">
                <span className="text-xs font-semibold text-muted">
                  {row.label}
                </span>
                <input
                  id={`setting-${row.key}`}
                  type={NUMBER_KEYS.has(row.key) ? "number" : "text"}
                  min={NUMBER_KEYS.has(row.key) ? 0 : undefined}
                  value={values[row.key] ?? ""}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      [row.key]: event.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                {row.description && (
                  <span className="mt-1 block text-xs text-muted">
                    {row.description}
                  </span>
                )}
              </label>
            ))}
          </div>
        </section>
      ))}

      {message && (
        <p
          className={`flex items-start gap-1.5 rounded-lg px-3 py-2 text-sm ${
            message.type === "ok"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.type === "ok" ? (
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          {message.text}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || !changed}
        className="flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {changed ? "Lưu thay đổi" : "Chưa có thay đổi"}
      </button>
    </form>
  );
}
