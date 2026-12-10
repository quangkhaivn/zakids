import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Lưu ảnh khách tải lên (ảnh bé mặc trong đánh giá).
 *
 * Ảnh nằm ngoài thư mục public vì Next.js chỉ phục vụ những file có trong
 * public lúc đóng gói — ảnh khách gửi sau đó phải đi qua đường dẫn riêng
 * /anh-khach/<tên file> (xem app/anh-khach/[file]/route.ts).
 *
 * Chỉ nhận JPEG, PNG, WebP và kiểm tra bằng chữ ký đầu file chứ không tin
 * đuôi file hay loại file trình duyệt khai báo.
 */

export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "uploads"));
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

const SIGNATURES: { ext: string; type: string; test: (b: Buffer) => boolean }[] = [
  { ext: "jpg", type: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: "png",
    type: "image/png",
    test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: "webp",
    type: "image/webp",
    test: (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP",
  },
];

export function contentTypeForFile(name: string): string | null {
  const ext = name.split(".").pop()?.toLowerCase();
  return SIGNATURES.find((sig) => sig.ext === ext)?.type ?? null;
}

/** Tên file hợp lệ: chỉ gồm chữ số hex và đuôi ảnh — chặn mọi kiểu ../ */
export function isSafeFileName(name: string): boolean {
  return /^[a-f0-9]{24}\.(jpg|png|webp)$/.test(name);
}

export async function saveImage(file: File, folder: "danh-gia"): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadError("Ảnh quá lớn, mỗi ảnh tối đa 3MB.");
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const sig = SIGNATURES.find((item) => item.test(buffer));
  if (!sig) {
    throw new UploadError("Chỉ nhận ảnh JPG, PNG hoặc WebP.");
  }

  const name = `${randomBytes(12).toString("hex")}.${sig.ext}`;
  const dir = path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ dir, name), buffer);
  return `/anh-khach/${name}`;
}

export async function readImage(name: string): Promise<Buffer | null> {
  if (!isSafeFileName(name)) return null;
  try {
    return await readFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, "danh-gia", name));
  } catch {
    return null;
  }
}

export class UploadError extends Error {}
