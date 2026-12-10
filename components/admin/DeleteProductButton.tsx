"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { deleteProductAction } from "@/app/actions/admin";

export default function DeleteProductButton({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const result = await deleteProductAction(productId);
      setConfirming(false);

      if (!result.ok) {
        window.alert(result.error);
        return;
      }

      router.refresh();
    });
  }

  if (confirming) {
    return (
      <span className="flex items-center gap-1.5">
        <span className="text-xs text-muted">Xoá?</span>
        <button
          type="button"
          onClick={remove}
          disabled={pending}
          className="flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
        >
          {pending && <Loader2 className="size-3 animate-spin" aria-hidden />}
          Có
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="text-xs text-muted hover:underline"
        >
          Không
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={`Xoá ${productName}`}
      className="text-xs font-semibold text-red-600 hover:underline"
    >
      Xoá
    </button>
  );
}
