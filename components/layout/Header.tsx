import Link from "next/link";
import { Phone, ShieldCheck, Ruler, RefreshCw, Truck } from "lucide-react";
import { getSession } from "@/lib/auth";
import SearchBox from "@/components/layout/SearchBox";
import CartButton from "@/components/layout/CartButton";
import AccountMenu from "@/components/layout/AccountMenu";
import SiteNav from "@/components/layout/SiteNav";
import Logo from "@/components/brand/Logo";
import { getSettings, telHref, BRAND } from "@/lib/settings";
import { formatPrice } from "@/lib/format";

export default async function Header() {
  const [session, settings] = await Promise.all([getSession(), getSettings()]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 shadow-[0_1px_0_var(--color-line)] backdrop-blur">
      {/* Bốn cam kết — trả lời ngay bốn nỗi lo của bố mẹ khi mua đồ online */}
      <div className="bg-brand-700 text-white">
        <div className="no-scrollbar mx-auto flex max-w-7xl items-center justify-between gap-5 overflow-x-auto px-4 py-1.5 text-xs whitespace-nowrap">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" aria-hidden />
              Vải mềm an toàn cho da bé
            </span>
            <span className="flex items-center gap-1.5">
              <Ruler className="size-3.5" aria-hidden />
              Gợi ý đúng size theo cân nặng
            </span>
            <span className="flex items-center gap-1.5">
              <RefreshCw className="size-3.5" aria-hidden />
              Đổi size miễn phí {settings.thoiGianDoiTra} ngày
            </span>
            <span className="flex items-center gap-1.5">
              <Truck className="size-3.5" aria-hidden />
              Freeship đơn từ {formatPrice(settings.nguongMienPhiGiaoHang)}
            </span>
          </div>
          <a
            href={telHref(settings.hotlineChinh)}
            className="hidden items-center gap-1.5 font-bold hover:underline lg:flex"
          >
            <Phone className="size-3.5" aria-hidden />
            {settings.hotlineChinh}
          </a>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:gap-5 sm:py-3">
        <Link href="/" className="shrink-0" aria-label={`${BRAND.name} – về trang chủ`}>
          <Logo />
        </Link>

        <SearchBox className="hidden flex-1 md:block" />

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <AccountMenu user={session} />
          <CartButton />
        </div>
      </div>

      <div className="px-4 pb-2.5 md:hidden">
        <SearchBox />
      </div>

      <SiteNav />
    </header>
  );
}
