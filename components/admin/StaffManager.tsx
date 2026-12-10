"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, AlertCircle, UserPlus, KeyRound } from "lucide-react";
import {
  createStaffAction,
  changeRoleAction,
  resetStaffPasswordAction,
} from "@/app/actions/staff";
import {
  TEN_VAI_TRO,
  MO_TA_VAI_TRO,
  VAI_TRO_NHAN_VIEN,
} from "@/lib/permissions";
import type { Role } from "@/lib/generated/prisma/client";

export type StaffRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: string;
  soThaoTac: number;
};

const O = "w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500";

export default function StaffManager({
  staff,
  currentUserId,
}: {
  staff: StaffRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [dangDatLai, setDangDatLai] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function ketQua(result: { ok: boolean; message?: string; error?: string }) {
    if (result.ok) {
      setMessage({ type: "ok", text: result.message ?? "Đã lưu." });
      router.refresh();
    } else {
      setMessage({ type: "error", text: result.error ?? "Có lỗi xảy ra." });
    }
  }

  function taoNhanVien(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;
    setMessage(null);

    startTransition(async () => {
      const result = await createStaffAction(formData);
      if (result.ok) form.reset();
      ketQua(result);
    });
  }

  function doiVaiTro(id: string, role: string) {
    const formData = new FormData();
    formData.set("id", id);
    formData.set("role", role);
    setMessage(null);

    startTransition(async () => ketQua(await changeRoleAction(formData)));
  }

  function datLaiMatKhau(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);

    startTransition(async () => {
      const result = await resetStaffPasswordAction(formData);
      if (result.ok) setDangDatLai(null);
      ketQua(result);
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        {message && (
          <p
            className={`flex items-start gap-1.5 rounded-lg px-3 py-2.5 text-sm ${
              message.type === "ok"
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {message.type === "ok" ? (
              <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
            ) : (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            )}
            {message.text}
          </p>
        )}

        {staff.map((item) => {
          const laMinh = item.id === currentUserId;

          return (
            <article
              key={item.id}
              className="rounded-xl border border-line bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">
                    {item.name}
                    {laMinh && (
                      <span className="ml-1.5 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-500">
                        Bạn
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted">{item.email}</p>
                  {item.phone && (
                    <p className="text-xs text-muted">{item.phone}</p>
                  )}
                  <p className="mt-0.5 text-xs text-muted">
                    Vào từ {item.createdAt} · {item.soThaoTac} thao tác đã ghi
                    nhật ký
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={item.role}
                    disabled={pending || laMinh}
                    onChange={(event) => doiVaiTro(item.id, event.target.value)}
                    className="rounded-lg border border-line px-2.5 py-1.5 text-xs outline-none focus:border-brand-500 disabled:bg-surface disabled:text-muted"
                  >
                    {VAI_TRO_NHAN_VIEN.map((role) => (
                      <option key={role} value={role}>
                        {TEN_VAI_TRO[role]}
                      </option>
                    ))}
                    <option value="CUSTOMER">Thu hồi quyền nhân viên</option>
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      setDangDatLai(dangDatLai === item.id ? null : item.id)
                    }
                    className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-brand-500"
                  >
                    <KeyRound className="size-3.5" aria-hidden />
                    Đặt lại mật khẩu
                  </button>
                </div>
              </div>

              <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-xs text-muted">
                {MO_TA_VAI_TRO[item.role]}
              </p>

              {dangDatLai === item.id && (
                <form
                  onSubmit={datLaiMatKhau}
                  className="mt-2 flex flex-wrap items-end gap-2"
                >
                  <input type="hidden" name="id" value={item.id} />
                  <label className="min-w-48 flex-1">
                    <span className="text-xs font-semibold text-muted">
                      Mật khẩu mới (từ 8 ký tự)
                    </span>
                    <input
                      name="password"
                      type="text"
                      required
                      minLength={8}
                      autoComplete="off"
                      className={`mt-1 ${O}`}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={pending}
                    className="rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
                  >
                    Lưu mật khẩu
                  </button>
                </form>
              )}
            </article>
          );
        })}

        {staff.length === 0 && (
          <p className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">
            Chưa có tài khoản nhân viên nào ngoài bạn.
          </p>
        )}
      </div>

      <form
        onSubmit={taoNhanVien}
        className="h-fit space-y-3 rounded-xl border border-line bg-white p-5"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
          <UserPlus className="size-4" aria-hidden />
          Thêm nhân viên
        </h2>

        <label className="block">
          <span className="text-xs font-semibold text-muted">Họ tên</span>
          <input name="name" required className={`mt-1 ${O}`} />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Email đăng nhập
          </span>
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            className={`mt-1 ${O}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Số điện thoại
          </span>
          <input name="phone" className={`mt-1 ${O}`} />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">Vai trò</span>
          <select name="role" defaultValue="NHAN_VIEN_BAN_HANG" className={`mt-1 ${O}`}>
            {VAI_TRO_NHAN_VIEN.map((role) => (
              <option key={role} value={role}>
                {TEN_VAI_TRO[role]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-muted">
            Mật khẩu ban đầu (từ 8 ký tự)
          </span>
          <input
            name="password"
            type="text"
            required
            minLength={8}
            autoComplete="off"
            className={`mt-1 ${O}`}
          />
          <span className="mt-1 block text-xs text-muted">
            Báo trực tiếp cho nhân viên và nhắc họ tự đổi sau lần đăng nhập đầu.
          </span>
        </label>

        <button
          type="submit"
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Tạo tài khoản
        </button>
      </form>
    </div>
  );
}
