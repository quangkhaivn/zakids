import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import AccountTabs from "@/components/account/AccountTabs";
import ChildProfiles from "./ChildProfiles";

export const metadata: Metadata = { title: "Hồ sơ của bé" };

export default async function ChildProfilesPage() {
  const user = await requireUser("/tai-khoan/dang-nhap?next=/tai-khoan/ho-so-be");
  const children = await prisma.childProfile.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <AccountTabs active="/tai-khoan/ho-so-be" />
      <h1 className="mt-5 text-2xl font-extrabold">Hồ sơ của bé</h1>
      <p className="mt-1 text-sm text-muted">
        Lưu chiều cao, cân nặng của bé để shop gợi ý size và đồ hợp tuổi. Nhớ
        cập nhật mỗi vài tháng nhé — bé lớn nhanh lắm! Xem thêm{" "}
        <Link href="/goi-y-size" className="font-semibold text-brand-600 hover:underline">
          cách đo cho bé
        </Link>
        .
      </p>
      <ChildProfiles
        items={children.map((child) => ({
          id: child.id,
          name: child.name,
          birthDate: child.birthDate ? child.birthDate.toISOString().slice(0, 10) : "",
          gender: child.gender,
          heightCm: child.heightCm,
          weightKg: child.weightKg,
          updatedAt: child.updatedAt.toISOString(),
        }))}
      />
    </div>
  );
}
