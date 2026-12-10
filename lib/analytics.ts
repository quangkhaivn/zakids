/**
 * Gửi sự kiện thương mại điện tử cho GA4 và Meta Pixel.
 *
 * Chỉ chạy ở trình duyệt. Chưa khai báo mã GA4/Pixel trong .env thì hai hàm
 * gtag/fbq không tồn tại và mọi lời gọi ở đây lặng lẽ bỏ qua.
 */

type Item = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  variant?: string;
};

type Gtag = (command: "event", name: string, params: Record<string, unknown>) => void;
type Fbq = (command: "track", name: string, params: Record<string, unknown>) => void;

function sdk() {
  if (typeof window === "undefined") return {};
  const w = window as unknown as { gtag?: Gtag; fbq?: Fbq };
  return { gtag: w.gtag, fbq: w.fbq };
}

function ga4Items(items: Item[]) {
  return items.map((item) => ({
    item_id: item.id,
    item_name: item.name,
    item_variant: item.variant,
    price: item.price,
    quantity: item.quantity,
  }));
}

export function trackAddToCart(item: Item) {
  const { gtag, fbq } = sdk();
  const value = item.price * item.quantity;
  gtag?.("event", "add_to_cart", { currency: "VND", value, items: ga4Items([item]) });
  fbq?.("track", "AddToCart", { currency: "VND", value, content_ids: [item.id], content_type: "product" });
}

export function trackPurchase(order: { code: string; total: number; shipping: number; items: Item[] }) {
  const { gtag, fbq } = sdk();
  gtag?.("event", "purchase", {
    transaction_id: order.code,
    currency: "VND",
    value: order.total,
    shipping: order.shipping,
    items: ga4Items(order.items),
  });
  fbq?.("track", "Purchase", {
    currency: "VND",
    value: order.total,
    content_ids: order.items.map((item) => item.id),
    content_type: "product",
  });
}
