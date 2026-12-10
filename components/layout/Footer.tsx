import Link from "next/link";
import { Phone, Mail, MapPin, Clock, ShieldCheck, Ruler, RefreshCw, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSettings, telHref, zaloHref, BRAND } from "@/lib/settings";
import { formatPrice } from "@/lib/format";
import Logo from "@/components/brand/Logo";

export default async function Footer() {
  const [settings, categories, trangChinhSach] = await Promise.all([
    getSettings(),
    prisma.category
      .findMany({
        where: { isActive: true, parentId: null },
        orderBy: { position: "asc" },
        select: { id: true, name: true, slug: true },
        take: 8,
      })
      .catch(() => []),
    // Trang chính sách do nhân viên tự soạn trong quản trị, nên danh sách này
    // đọc từ database chứ không viết cứng ở đây
    prisma.post
      .findMany({
        where: { type: "TRANG", isPublished: true },
        orderBy: { createdAt: "asc" },
        select: { id: true, title: true, slug: true },
        take: 8,
      })
      .catch(() => []),
  ]);

  const commitments = [
    {
      icon: ShieldCheck,
      title: "Chất liệu an toàn",
      text: "Vải mềm, không chất tẩy huỳnh quang, ghi rõ thành phần",
      bg: "bg-mint-100",
    },
    {
      icon: Ruler,
      title: "Đúng size",
      text: "Bảng size đo thực tế từng mẫu, gợi ý theo cân nặng",
      bg: "bg-pink-soft",
    },
    {
      icon: RefreshCw,
      title: "Đổi size dễ",
      text: `Miễn phí trong ${settings.thoiGianDoiTra} ngày, lấy hàng tận nhà`,
      bg: "bg-cream-100",
    },
    {
      icon: Truck,
      title: "Giao nhanh",
      text: `Nội thành 1–2 ngày, toàn quốc 2–5 ngày. Freeship từ ${formatPrice(settings.nguongMienPhiGiaoHang)}`,
      bg: "bg-sky-soft",
    },
  ];

  const link = "transition hover:text-brand-600";

  return (
    <footer className="mt-14 bg-white">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid gap-3 border-b border-line py-8 sm:grid-cols-2 lg:grid-cols-4">
          {commitments.map((item) => (
            <div key={item.title} className={`flex items-start gap-3 rounded-2xl p-4 ${item.bg}`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-brand-600">
                <item.icon className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-extrabold">{item.title}</p>
                <p className="text-xs text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <Logo size="sm" />
            <p className="mt-3 text-sm text-muted">
              {BRAND.tagline}. Quần áo trẻ em 0–12 tuổi chọn lọc kỹ về chất liệu,
              đường may và màu nhuộm — cho bố mẹ bận rộn mua nhanh, đúng size,
              an tâm.
            </p>
            {(settings.shopee || settings.lazada) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {settings.shopee && (
                  <a
                    href={settings.shopee}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-[#ee4d2d] px-3 py-1 text-xs font-bold text-white"
                  >
                    Gian hàng Shopee
                  </a>
                )}
                {settings.lazada && (
                  <a
                    href={settings.lazada}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-[#0f146d] px-3 py-1 text-xs font-bold text-white"
                  >
                    Gian hàng Lazada
                  </a>
                )}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-sm font-extrabold">Mua sắm</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href="/san-pham?tuoi=0-6m,6-12m" className={link}>
                  Đồ sơ sinh
                </Link>
              </li>
              <li>
                <Link href="/san-pham?gioi=be-gai" className={link}>
                  Bé gái
                </Link>
              </li>
              <li>
                <Link href="/san-pham?gioi=be-trai" className={link}>
                  Bé trai
                </Link>
              </li>
              {categories
                // "Đồ sơ sinh" đã có link lọc theo tuổi ngay phía trên
                .filter((category) => category.slug !== "do-so-sinh")
                .slice(0, 5)
                .map((category) => (
                <li key={category.id}>
                  <Link href={`/danh-muc/${category.slug}`} className={link}>
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-extrabold">Hỗ trợ</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href="/goi-y-size" className={link}>
                  Gợi ý size cho bé
                </Link>
              </li>
              <li>
                <Link href="/tra-cuu-don" className={link}>
                  Tra cứu đơn hàng
                </Link>
              </li>
              <li>
                <Link href="/doi-size" className={link}>
                  Đổi size online
                </Link>
              </li>
              <li>
                <Link href="/hoi-dap" className={link}>
                  Câu hỏi thường gặp
                </Link>
              </li>
              <li>
                <Link href="/lien-he" className={link}>
                  Liên hệ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-extrabold">Về {BRAND.name}</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href="/goc-cua-me" className={link}>
                  Góc của mẹ
                </Link>
              </li>
              {trangChinhSach.map((trang) => (
                <li key={trang.id}>
                  <Link href={`/trang/${trang.slug}`} className={link}>
                    {trang.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-extrabold">Liên hệ</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li className="flex items-start gap-2">
                <Phone className="mt-0.5 size-4 shrink-0" aria-hidden />
                <a href={telHref(settings.hotlineChinh)} className="font-bold text-ink hover:text-brand-600">
                  {settings.hotlineChinh}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded bg-[#0068ff] text-[8px] font-black text-white">
                  Z
                </span>
                <a href={zaloHref(settings.zalo)} target="_blank" rel="noopener noreferrer" className={link}>
                  Zalo {settings.zalo}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 size-4 shrink-0" aria-hidden />
                <a href={`mailto:${settings.emailKinhDoanh}`} className={`break-all ${link}`}>
                  {settings.emailKinhDoanh}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{settings.diaChi}</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{settings.gioMoCua}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-line py-5">
        <div className="mx-auto max-w-7xl space-y-1 px-4 text-center text-xs text-muted">
          <p className="font-semibold text-ink">{settings.tenCongTy}</p>
          {settings.maSoDoanhNghiep && <p>Mã số doanh nghiệp: {settings.maSoDoanhNghiep}</p>}
          <p>
            © {new Date().getFullYear()} {BRAND.name}. Giá đã bao gồm VAT.
          </p>
        </div>
      </div>
    </footer>
  );
}
