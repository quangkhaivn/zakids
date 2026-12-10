"use client";

import { useRef, useState, useTransition } from "react";
import {
  Star,
  Loader2,
  Check,
  AlertCircle,
  PenLine,
  Camera,
  X,
} from "lucide-react";
import { submitReviewAction } from "@/app/actions/reviews";
import { FIT_OPTIONS } from "@/lib/kids";

const MAX_ANH = 3;
const CANH_DAI_NHAT = 1600;

/**
 * Thu nhỏ ảnh trên trình duyệt trước khi gửi: ảnh điện thoại thường 4–8MB,
 * thu về cạnh dài 1600px dạng JPEG chỉ còn vài trăm KB, gửi nhanh trên 4G
 * và bỏ luôn thông tin vị trí (EXIF) trong ảnh gốc.
 */
async function thuNhoAnh(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const tiLe = Math.min(1, CANH_DAI_NHAT / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * tiLe);
  canvas.height = Math.round(bitmap.height * tiLe);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob) throw new Error("Không đọc được ảnh");
  return new File([blob], "anh.jpg", { type: "image/jpeg" });
}

type AnhChon = { file: File; preview: string };

export default function ReviewForm({
  productId,
  tenNguoiDung,
  sizes,
}: {
  productId: string;
  tenNguoiDung?: string;
  sizes: string[];
}) {
  const [mo, setMo] = useState(false);
  const [sao, setSao] = useState(5);
  const [anh, setAnh] = useState<AnhChon[]>([]);
  const [dangXuLyAnh, setDangXuLyAnh] = useState(false);
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [pending, startTransition] = useTransition();
  const inputAnh = useRef<HTMLInputElement>(null);

  async function chonAnh(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(
      0,
      MAX_ANH - anh.length,
    );
    event.target.value = "";
    if (files.length === 0) return;

    setDangXuLyAnh(true);
    setMessage(null);
    try {
      const moi: AnhChon[] = [];
      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        const nho = await thuNhoAnh(file);
        moi.push({ file: nho, preview: URL.createObjectURL(nho) });
      }
      setAnh((cu) => [...cu, ...moi].slice(0, MAX_ANH));
    } catch {
      setMessage({
        type: "error",
        text: "Không đọc được ảnh này. Bạn chọn ảnh JPG hoặc PNG khác nhé.",
      });
    } finally {
      setDangXuLyAnh(false);
    }
  }

  function boAnh(index: number) {
    URL.revokeObjectURL(anh[index].preview);
    setAnh((cu) => cu.filter((_, i) => i !== index));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    for (const item of anh) formData.append("images", item.file);
    setMessage(null);

    startTransition(async () => {
      const result = await submitReviewAction(formData);

      if (result.ok) {
        setMessage({ type: "ok", text: result.message });
        form.reset();
        setSao(5);
        anh.forEach((item) => URL.revokeObjectURL(item.preview));
        setAnh([]);
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  if (!mo) {
    return (
      <button
        type="button"
        onClick={() => setMo(true)}
        className="flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-brand-500"
      >
        <PenLine className="size-4" aria-hidden />
        Viết đánh giá
      </button>
    );
  }

  const o =
    "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand-500";

  return (
    <form onSubmit={submit} className="rounded-2xl bg-cream-50 p-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={sao} />

      <p className="text-sm font-bold">Bé mặc thế nào, mẹ kể nhé</p>

      <div className="mt-2 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((giaTri) => (
          <button
            key={giaTri}
            type="button"
            onClick={() => setSao(giaTri)}
            aria-label={`${giaTri} sao`}
            aria-pressed={sao === giaTri}
            className="p-0.5"
          >
            <Star
              className={`size-7 transition ${
                giaTri <= sao
                  ? "fill-amber-400 text-amber-400"
                  : "text-line hover:text-amber-300"
              }`}
              aria-hidden
            />
          </button>
        ))}
        <span className="ml-1 text-xs text-muted">{sao}/5</span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold text-muted">Tên hiển thị</span>
          <input
            name="authorName"
            required
            defaultValue={tenNguoiDung}
            className={o}
            placeholder="Mẹ bé Na"
          />
        </label>

        {sizes.length > 0 && (
          <label className="block">
            <span className="text-xs font-semibold text-muted">
              Size đã mua
            </span>
            <select name="sizeBought" defaultValue="" className={o}>
              <option value="">Không nhớ</option>
              {sizes.map((size) => (
                <option key={size} value={size}>
                  Size {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <fieldset className="mt-3">
        <legend className="text-xs font-semibold text-muted">
          Bé mặc thấy
        </legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {FIT_OPTIONS.map((item) => (
            <label
              key={item.code}
              className="cursor-pointer rounded-full border border-line bg-white px-3 py-1.5 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-mint-50 has-[:checked]:font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500"
            >
              <input
                type="radio"
                name="fit"
                value={item.code}
                className="sr-only"
              />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-3 block">
        <span className="text-xs font-semibold text-muted">Nhận xét</span>
        <textarea
          name="comment"
          required
          rows={4}
          maxLength={1000}
          className={o}
          placeholder="Vải có mềm không, giặt có xù không, bé cao/nặng bao nhiêu mặc size này..."
        />
      </label>

      <div className="mt-3">
        <span className="text-xs font-semibold text-muted">
          Ảnh bé mặc thật (tối đa {MAX_ANH} ảnh)
        </span>
        <div className="mt-1 flex flex-wrap gap-2">
          {anh.map((item, index) => (
            <div key={item.preview} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh xem trước từ máy khách */}
              <img
                src={item.preview}
                alt={`Ảnh ${index + 1}`}
                className="size-20 rounded-xl border border-line object-cover"
              />
              <button
                type="button"
                onClick={() => boAnh(index)}
                aria-label={`Bỏ ảnh ${index + 1}`}
                className="absolute -right-1.5 -top-1.5 rounded-full bg-ink p-0.5 text-white"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </div>
          ))}

          {anh.length < MAX_ANH && (
            <button
              type="button"
              onClick={() => inputAnh.current?.click()}
              disabled={dangXuLyAnh}
              className="flex size-20 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line bg-white text-xs text-muted transition hover:border-brand-500 hover:text-brand-600"
            >
              {dangXuLyAnh ? (
                <Loader2 className="size-5 animate-spin" aria-hidden />
              ) : (
                <Camera className="size-5" aria-hidden />
              )}
              Thêm ảnh
            </button>
          )}
        </div>
        <input
          ref={inputAnh}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={chonAnh}
          className="hidden"
        />
        <p className="mt-1 text-xs text-muted">
          Nên chụp lúc bé mặc, có thể che mặt bé. Ảnh được shop xem trước khi
          hiện.
        </p>
      </div>

      {message && (
        <p
          className={`mt-3 flex items-start gap-1.5 rounded-xl px-3 py-2 text-sm ${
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

      <div className="mt-3 flex gap-2">
        <button
          type="submit"
          disabled={pending || dangXuLyAnh}
          className="flex items-center gap-2 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Gửi đánh giá
        </button>

        <button
          type="button"
          onClick={() => {
            setMo(false);
            setMessage(null);
          }}
          className="rounded-full border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-brand-500"
        >
          Đóng
        </button>
      </div>
    </form>
  );
}
