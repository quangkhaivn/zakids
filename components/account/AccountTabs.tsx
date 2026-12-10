import Link from "next/link";
import { Package, Baby, Heart } from "lucide-react";

const TABS = [
  { href: "/tai-khoan/don-hang", label: "Đơn hàng", icon: Package },
  { href: "/tai-khoan/ho-so-be", label: "Hồ sơ bé", icon: Baby },
  { href: "/tai-khoan/yeu-thich", label: "Yêu thích", icon: Heart },
];

export default function AccountTabs({ active }: { active: string }) {
  return (
    <nav className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" aria-label="Tài khoản">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={active === tab.href ? "page" : undefined}
          className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
            active === tab.href ? "bg-brand-500 text-white" : "bg-white ring-1 ring-line hover:ring-brand-300"
          }`}
        >
          <tab.icon className="size-4" aria-hidden />
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
