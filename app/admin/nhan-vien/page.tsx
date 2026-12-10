import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { VAI_TRO_NHAN_VIEN, TEN_VAI_TRO, MO_TA_VAI_TRO } from "@/lib/permissions";
import StaffManager from "@/components/admin/StaffManager";

export default async function StaffPage() {
  const admin = await requireAdmin("nhan-vien");

  const [staff, nhatKy] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: VAI_TRO_NHAN_VIEN } },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: { select: { activityLogs: true } },
      },
    }),
    // Nhật ký thao tác để chủ tài khoản giám sát được nhân viên đang làm gì
    prisma.adminActivityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        action: true,
        entityType: true,
        description: true,
        createdAt: true,
        user: { select: { name: true, role: true } },
      },
    }),
  ]);

  return (
    <div>
      <h1 className="text-xl font-extrabold">Nhân viên và phân quyền</h1>
      <p className="text-sm text-muted">
        {staff.length} tài khoản nhân viên. Mỗi vai trò chỉ vào được đúng những
        mục cần cho công việc.
      </p>

      <div className="mt-4">
        <StaffManager
          currentUserId={admin.id}
          staff={staff.map((item) => ({
            id: item.id,
            name: item.name,
            email: item.email,
            phone: item.phone,
            role: item.role,
            createdAt: formatDate(item.createdAt),
            soThaoTac: item._count.activityLogs,
          }))}
        />
      </div>

      <section className="mt-6 max-w-3xl">
        <h2 className="text-base font-extrabold">Các vai trò</h2>
        <div className="mt-2 divide-y divide-line rounded-xl border border-line bg-white">
          {VAI_TRO_NHAN_VIEN.map((role) => (
            <div key={role} className="px-4 py-3">
              <p className="text-sm font-bold">{TEN_VAI_TRO[role]}</p>
              <p className="text-xs text-muted">{MO_TA_VAI_TRO[role]}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 max-w-3xl">
        <h2 className="text-base font-extrabold">Nhật ký thao tác</h2>
        <p className="text-sm text-muted">
          30 thao tác gần nhất. Dùng để đối chiếu khi số liệu lệch hoặc khách
          thắc mắc.
        </p>

        <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-2xl text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="px-4 py-2.5 font-medium">Thời điểm</th>
                <th className="px-4 py-2.5 font-medium">Người làm</th>
                <th className="px-4 py-2.5 font-medium">Nội dung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {nhatKy.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2.5 text-xs whitespace-nowrap text-muted">
                    {formatDate(item.createdAt)}
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <span className="block font-medium">
                      {item.user?.name ?? "—"}
                    </span>
                    {item.user && (
                      <span className="block text-muted">
                        {TEN_VAI_TRO[item.user.role]}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-xs">{item.description}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {nhatKy.length === 0 && (
            <p className="p-8 text-center text-sm text-muted">
              Chưa có thao tác nào được ghi.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
