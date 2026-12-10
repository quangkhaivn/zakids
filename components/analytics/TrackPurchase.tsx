"use client";

import { useEffect } from "react";
import { trackPurchase } from "@/lib/analytics";

type Props = Parameters<typeof trackPurchase>[0];

/** Gửi sự kiện mua hàng một lần cho mỗi đơn, tải lại trang không tính trùng. */
export default function TrackPurchase(props: Props) {
  useEffect(() => {
    const key = `zk-purchase-${props.code}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Trình duyệt chặn sessionStorage: vẫn gửi, chấp nhận có thể trùng
    }
    trackPurchase(props);
  }, [props]);

  return null;
}
