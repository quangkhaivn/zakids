import { requireAdmin } from "@/lib/auth";
import { taoFileMau } from "@/lib/product-import";

/** Tải file Excel mẫu để nhân viên nhập theo đúng cột. */
export async function GET() {
  await requireAdmin("san-pham");

  const buffer = await taoFileMau();

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="mau-nhap-san-pham.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
