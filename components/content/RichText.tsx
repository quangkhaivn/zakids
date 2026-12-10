/**
 * Hiển thị nội dung bài viết và trang chính sách.
 *
 * Cố ý không dùng HTML tự do: nhân viên soạn bài dán nhầm mã từ website khác
 * là mở đường cho mã độc chạy trên trang của mình. Ở đây chỉ nhận ba quy ước
 * đơn giản, và mọi thứ còn lại được React tự động thoát ký tự an toàn:
 *
 *   ## Tiêu đề mục
 *   - Gạch đầu dòng
 *   Dòng trống ngăn cách hai đoạn văn.
 */

type Khoi =
  | { kieu: "tieu-de"; text: string }
  | { kieu: "danh-sach"; items: string[] }
  | { kieu: "doan"; text: string };

function phanTich(content: string): Khoi[] {
  const khoi: Khoi[] = [];
  let doanHienTai: string[] = [];
  let danhSachHienTai: string[] = [];

  const dongDoan = () => {
    if (doanHienTai.length > 0) {
      khoi.push({ kieu: "doan", text: doanHienTai.join(" ") });
      doanHienTai = [];
    }
  };

  const dongDanhSach = () => {
    if (danhSachHienTai.length > 0) {
      khoi.push({ kieu: "danh-sach", items: danhSachHienTai });
      danhSachHienTai = [];
    }
  };

  for (const dongRaw of content.split(/\r?\n/)) {
    const dong = dongRaw.trim();

    if (dong === "") {
      dongDoan();
      dongDanhSach();
      continue;
    }

    if (dong.startsWith("##")) {
      dongDoan();
      dongDanhSach();
      khoi.push({ kieu: "tieu-de", text: dong.replace(/^#+\s*/, "") });
      continue;
    }

    if (dong.startsWith("- ") || dong.startsWith("* ")) {
      dongDoan();
      danhSachHienTai.push(dong.slice(2).trim());
      continue;
    }

    dongDanhSach();
    doanHienTai.push(dong);
  }

  dongDoan();
  dongDanhSach();

  return khoi;
}

export default function RichText({ content }: { content: string }) {
  const khoi = phanTich(content);

  return (
    <div className="space-y-3">
      {khoi.map((item, index) => {
        if (item.kieu === "tieu-de") {
          return (
            <h2
              key={index}
              className="pt-2 text-base font-extrabold sm:text-lg"
            >
              {item.text}
            </h2>
          );
        }

        if (item.kieu === "danh-sach") {
          return (
            <ul key={index} className="space-y-1.5 pl-1">
              {item.items.map((dong, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed">
                  <span
                    className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500"
                    aria-hidden
                  />
                  <span>{dong}</span>
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index} className="text-sm leading-relaxed">
            {item.text}
          </p>
        );
      })}
    </div>
  );
}
