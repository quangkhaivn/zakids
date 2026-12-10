"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { updateOrderStatusAction } from "@/app/actions/admin";
import { ORDER_STATUS_LABEL } from "@/lib/format";

const STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PACKING",
  "SHIPPING",
  "COMPLETED",
  "CANCELLED",
] as const;

export default function OrderStatusSelect({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [pending, startTransition] = useTransition();

  function change(nextStatus: string) {
    const previous = status;
    setStatus(nextStatus);

    startTransition(async () => {
      const result = await updateOrderStatusAction(orderId, nextStatus);

      if (!result.ok) {
        // Trả lại giá trị cũ nếu máy chủ từ chối
        setStatus(previous);
        window.alert(result.error);
        return;
      }

      router.refresh();
    });
  }

  return (
    <span className="flex items-center gap-1.5">
      <select
        value={status}
        disabled={pending}
        onChange={(event) => change(event.target.value)}
        aria-label="Trạng thái đơn hàng"
        className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs outline-none focus:border-brand-500 disabled:opacity-50"
      >
        {STATUSES.map((value) => (
          <option key={value} value={value}>
            {ORDER_STATUS_LABEL[value]}
          </option>
        ))}
      </select>
      {pending && <Loader2 className="size-3.5 animate-spin text-muted" aria-hidden />}
    </span>
  );
}
