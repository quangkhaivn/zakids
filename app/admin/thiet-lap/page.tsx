import { MailCheck, MailWarning, MailQuestion } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import { emailDaCauHinh } from "@/lib/email";
import SettingsForm from "@/components/admin/SettingsForm";
import { requireAdmin } from "@/lib/auth";

const NHAN_EMAIL: Record<
  string,
  { label: string; lop: string; Icon: typeof MailCheck }
> = {
  DA_GUI: {
    label: "Đã gửi",
    lop: "bg-green-50 text-green-700",
    Icon: MailCheck,
  },
  CHO_GUI: {
    label: "Chờ gửi",
    lop: "bg-amber-50 text-amber-700",
    Icon: MailQuestion,
  },
  LOI: { label: "Lỗi", lop: "bg-red-50 text-red-700", Icon: MailWarning },
};

const LOAI_EMAIL: Record<string, string> = {
  XAC_NHAN_DON: "Xác nhận đơn cho khách",
  BAO_DON_MOI: "Báo đơn mới cho cửa hàng",
  CAP_NHAT_DON: "Báo khách đơn đổi trạng thái",
};

export default async function AdminSettingsPage() {
  await requireAdmin("thiet-lap");

  const [rows, emails, soChoGui] = await Promise.all([
    prisma.setting.findMany({
      orderBy: [{ group: "asc" }, { key: "asc" }],
      select: {
        key: true,
        value: true,
        label: true,
        group: true,
        description: true,
      },
    }),
    prisma.emailLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        to: true,
        subject: true,
        kind: true,
        status: true,
        error: true,
        createdAt: true,
      },
    }),
    prisma.emailLog.count({ where: { status: { in: ["CHO_GUI", "LOI"] } } }),
  ]);

  const daCauHinh = emailDaCauHinh();

  return (
    <div>
      <h1 className="text-xl font-extrabold">Thiết lập website</h1>
      <p className="text-sm text-muted">
        Những thông tin này hiện ở đầu trang, chân trang và bước thanh toán. Sửa
        ở đây là website đổi theo ngay, không cần sửa mã nguồn.
      </p>

      <div className="mt-4">
        {rows.length > 0 ? (
          <SettingsForm rows={rows} />
        ) : (
          <p className="rounded-xl border border-line bg-white p-8 text-center text-sm text-muted">
            Chưa có thiết lập nào trong cơ sở dữ liệu. Chạy lệnh{" "}
            <code className="rounded bg-surface px-1">npm run db:seed</code> để
            tạo bộ thiết lập mặc định.
          </p>
        )}
      </div>

      <section className="mt-6 max-w-3xl">
        <h2 className="text-base font-extrabold">Nhật ký email</h2>

        {daCauHinh ? (
          <p className="mt-1 text-sm text-muted">
            Máy chủ gửi mail đã khai báo. {soChoGui > 0 && (
              <span className="font-semibold text-amber-700">
                Có {soChoGui} thư chưa gửi được — nên gọi điện cho những khách
                đó.
              </span>
            )}
          </p>
        ) : (
          <div className="mt-2 rounded-xl bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-800">
              Chưa khai báo máy chủ gửi mail
            </p>
            <p className="mt-1 text-sm text-amber-800">
              Khách đặt hàng xong không nhận được email xác nhận, và cửa hàng
              không nhận được thư báo đơn mới. Đơn hàng vẫn vào sổ bình thường,
              nhưng nhân viên phải tự theo dõi trong mục Đơn hàng.
            </p>
            <p className="mt-2 text-xs text-amber-800">
              Cách bật: mở file{" "}
              <code className="rounded bg-white px-1 font-mono">.env</code>{" "}
              trong thư mục dự án, điền{" "}
              <code className="rounded bg-white px-1 font-mono">SMTP_HOST</code>
              ,{" "}
              <code className="rounded bg-white px-1 font-mono">SMTP_USER</code>{" "}
              và{" "}
              <code className="rounded bg-white px-1 font-mono">SMTP_PASS</code>
              , rồi khởi động lại website. Hướng dẫn chi tiết nằm trong file{" "}
              <code className="rounded bg-white px-1 font-mono">
                .env.example
              </code>
              .
            </p>
          </div>
        )}

        <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-2xl text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="px-4 py-2.5 font-medium">Thời điểm</th>
                <th className="px-4 py-2.5 font-medium">Gửi tới</th>
                <th className="px-4 py-2.5 font-medium">Nội dung</th>
                <th className="px-4 py-2.5 text-right font-medium">
                  Trạng thái
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {emails.map((item) => {
                const nhan = NHAN_EMAIL[item.status] ?? {
                  label: item.status,
                  lop: "bg-surface text-muted",
                  Icon: MailQuestion,
                };

                return (
                  <tr key={item.id}>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-muted">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs break-all">{item.to}</td>
                    <td className="px-4 py-3">
                      <span className="block text-xs font-medium">
                        {item.subject}
                      </span>
                      <span className="block text-xs text-muted">
                        {LOAI_EMAIL[item.kind] ?? item.kind}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${nhan.lop}`}
                      >
                        <nhan.Icon className="size-3.5" aria-hidden />
                        {nhan.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {emails.length === 0 && (
            <p className="p-8 text-center text-sm text-muted">
              Chưa có email nào. Thư sẽ được ghi vào đây mỗi khi có đơn hàng
              mới.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
