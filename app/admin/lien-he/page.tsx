import { Mail, Phone, Inbox } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import { telHref } from "@/lib/settings";
import ContactRow from "@/components/admin/ContactRow";
import { requireAdmin } from "@/lib/auth";

const NHAN_TRANG_THAI: Record<string, { label: string; lop: string }> = {
  MOI: { label: "Mới", lop: "bg-amber-50 text-amber-700" },
  DANG_XU_LY: { label: "Đang xử lý", lop: "bg-blue-50 text-blue-700" },
  DA_XONG: { label: "Đã xong", lop: "bg-green-50 text-green-700" },
};

export default async function ContactInboxPage() {
  await requireAdmin("lien-he");

  const messages = await prisma.contactMessage.findMany({
    // Thư mới nằm trên cùng, thư đã xong đẩy xuống dưới
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      subject: true,
      content: true,
      status: true,
      note: true,
      createdAt: true,
      handledAt: true,
      handledBy: { select: { name: true } },
    },
  });

  const chuaXuLy = messages.filter((item) => item.status === "MOI").length;

  return (
    <div>
      <h1 className="text-xl font-extrabold">Hộp thư liên hệ</h1>
      <p className="text-sm text-muted">
        {messages.length} thư · {chuaXuLy} thư chưa xử lý
      </p>

      <div className="mt-4 space-y-3">
        {messages.map((item) => {
          const nhan = NHAN_TRANG_THAI[item.status] ?? {
            label: item.status,
            lop: "bg-surface text-muted",
          };

          return (
            <article
              key={item.id}
              className="rounded-xl border border-line bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">
                    {item.name}
                    {item.subject && (
                      <span className="font-normal text-muted">
                        {" "}
                        · {item.subject}
                      </span>
                    )}
                  </p>
                  <div className="mt-0.5 flex flex-wrap gap-3 text-xs">
                    <a
                      href={telHref(item.phone)}
                      className="flex items-center gap-1 font-semibold text-brand-500 hover:underline"
                    >
                      <Phone className="size-3.5" aria-hidden />
                      {item.phone}
                    </a>
                    {item.email && (
                      <a
                        href={`mailto:${item.email}`}
                        className="flex items-center gap-1 text-muted hover:text-brand-500"
                      >
                        <Mail className="size-3.5" aria-hidden />
                        {item.email}
                      </a>
                    )}
                    <span className="text-muted">
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${nhan.lop}`}
                >
                  {nhan.label}
                </span>
              </div>

              <p className="mt-3 whitespace-pre-line rounded-lg bg-surface p-3 text-sm">
                {item.content}
              </p>

              {item.handledBy && item.handledAt && (
                <p className="mt-2 text-xs text-muted">
                  {item.handledBy.name} xử lý lúc {formatDate(item.handledAt)}
                </p>
              )}

              <div className="mt-3 border-t border-line pt-3">
                <ContactRow message={item} />
              </div>
            </article>
          );
        })}

        {messages.length === 0 && (
          <div className="rounded-xl border border-line bg-white p-10 text-center">
            <Inbox className="mx-auto size-9 text-line" aria-hidden />
            <p className="mt-3 text-sm font-bold">Chưa có thư nào</p>
            <p className="mt-1 text-xs text-muted">
              Thư khách gửi từ trang /lien-he sẽ hiện ở đây.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
