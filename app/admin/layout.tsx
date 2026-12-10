import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import AdminNav from "@/components/admin/AdminNav";
import { TEN_VAI_TRO } from "@/lib/permissions";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-full bg-surface">
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-lg bg-brand-500 text-sm font-black text-white">
              ZK
            </span>
            <div>
              <p className="text-sm font-extrabold">Trang quản trị</p>
              <p className="text-xs text-muted">Zakids</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-right text-xs text-muted sm:block">
              <span className="block">{admin.name}</span>
              <span className="block font-semibold text-brand-500">
                {TEN_VAI_TRO[admin.role]}
              </span>
            </span>
            <Link
              href="/"
              className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-brand-500"
            >
              Xem website
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
              >
                Đăng xuất
              </button>
            </form>
          </div>
        </div>

        <AdminNav role={admin.role} />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-5">{children}</div>
    </div>
  );
}
