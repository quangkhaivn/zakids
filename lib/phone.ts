/** Đưa số điện thoại về dạng 0xxxxxxxxx để so khớp: "+84 912-345-678" → "0912345678" */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("84") && digits.length >= 11) return `0${digits.slice(2)}`;
  return digits;
}

export function samePhone(a: string, b: string): boolean {
  const x = normalizePhone(a);
  return x.length >= 9 && x === normalizePhone(b);
}
