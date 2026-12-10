import Link from "next/link";
import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PRODUCT_CARD_SELECT } from "@/lib/product-card";
import AccountTabs from "@/components/account/AccountTabs";
import ProductCard from "@/components/product/ProductCard";

export const metadata: Metadata = { title: "Sản phẩm yêu thích" };

export default async function WishlistPage() {
  const user = await requireUser("/tai-khoan/dang-nhap?next=/tai-khoan/yeu-thich");
  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id, product: { status: "ACTIVE" } },
    orderBy: { createdAt: "desc" },
    select: { id: true, product: { select: PRODUCT_CARD_SELECT } },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <AccountTabs active="/tai-khoan/yeu-thich" />
      <h1 className="mt-5 text-2xl font-extrabold">Sản phẩm yêu thích</h1>

      {items.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-line bg-white p-10 text-center">
          <Heart className="mx-auto size-10 text-accent-200" aria-hidden />
          <p className="mt-3 font-bold">Chưa có món nào</p>
          <p className="mt-1 text-sm text-muted">Bấm ♡ trên trang sản phẩm để lưu lại xem sau.</p>
          <Link href="/san-pham" className="mt-4 inline-block rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-white">
            Xem đồ cho bé
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <ProductCard key={item.id} product={item.product} />
          ))}
        </div>
      )}
    </div>
  );
}
