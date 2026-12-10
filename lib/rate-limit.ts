/**
 * Giới hạn số lần gọi trong một khoảng thời gian, tính theo khoá (thường là IP).
 *
 * Lưu trong bộ nhớ của tiến trình — đủ cho một máy chủ chạy một tiến trình như
 * cách triển khai hiện tại. Chạy nhiều máy thì cần chuyển sang Redis.
 */
const buckets = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);

  // Dọn bớt khoá cũ để bảng không phình mãi
  if (buckets.size > 5000) {
    for (const [k, times] of buckets) {
      if (times.every((time) => now - time >= windowMs)) buckets.delete(k);
    }
  }
  return true;
}

export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "khong-ro"
  );
}
