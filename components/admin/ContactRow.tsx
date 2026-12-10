"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check } from "lucide-react";
import { updateContactAction } from "@/app/actions/contact";

export type ContactRowValue = {
  id: string;
  status: string;
  note: string | null;
};

const TRANG_THAI = [
  { value: "MOI", label: "Mới" },
  { value: "DANG_XU_LY", label: "Đang xử lý" },
  { value: "DA_XONG", label: "Đã xong" },
];

export default function ContactRow({ message }: { message: ContactRowValue }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [daLuu, setDaLuu] = useState(false);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setDaLuu(false);

    startTransition(async () => {
      const result = await updateContactAction(formData);
      if (result.ok) {
        setDaLuu(true);
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={message.id} />

      <select
        name="status"
        defaultValue={message.status}
        className="rounded-lg border border-line px-2.5 py-1.5 text-xs outline-none focus:border-brand-500"
      >
        {TRANG_THAI.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      <input
        name="note"
        defaultValue={message.note ?? ""}
        placeholder="Ghi chú nội bộ: đã gọi, đã báo giá..."
        className="min-w-48 flex-1 rounded-lg border border-line px-2.5 py-1.5 text-xs outline-none focus:border-brand-500"
      />

      <button
        type="submit"
        disabled={pending}
        className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-brand-500 disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : daLuu ? (
          <Check className="size-3.5 text-green-600" aria-hidden />
        ) : null}
        Lưu
      </button>
    </form>
  );
}
