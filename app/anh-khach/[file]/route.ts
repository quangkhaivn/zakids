import { readImage, contentTypeForFile } from "@/lib/uploads";

/** Phục vụ ảnh khách gửi kèm đánh giá. Tên file đã được kiểm tra chặt. */
export async function GET(
  _request: Request,
  context: RouteContext<"/anh-khach/[file]">,
) {
  const { file } = await context.params;
  const data = await readImage(file);
  const type = contentTypeForFile(file);
  if (!data || !type) {
    return new Response("Không tìm thấy ảnh", { status: 404 });
  }

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
