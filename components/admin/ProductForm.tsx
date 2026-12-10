"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Sparkles, AlertCircle, Check, Plus, Trash2 } from "lucide-react";
import {
  AGE_GROUPS,
  GENDERS,
  OCCASIONS,
  SIZES,
  sortSizes,
} from "@/lib/kids";
import {
  saveProductAction,
  generateDescriptionAction,
} from "@/app/actions/admin";

type Option = { id: string; name: string };

/** Danh mục cần thêm hai thông tin để ô chọn hiện được cây và trạng thái ẩn. */
type CategoryOption = Option & {
  parentId: string | null;
  isActive: boolean;
};

export type VariantRow = { size: string; color: string; stock: string };

export type ProductFormValues = {
  id?: string;
  name: string;
  sku: string;
  categoryId: string;
  brandId: string;
  price: string;
  salePrice: string;
  gender: "BE_TRAI" | "BE_GAI" | "UNISEX";
  ageGroups: string[];
  occasions: string[];
  material: string;
  safetyBadges: string;
  careGuide: string;
  sizeChart: string;
  videoUrl: string;
  variants: VariantRow[];
  shortDescription: string;
  description: string;
  images: string;
  specs: string;
  status: "ACTIVE" | "HIDDEN";
  isFeatured: boolean;
};

export default function ProductForm({
  categories,
  brands,
  initial,
}: {
  categories: CategoryOption[];
  brands: Option[];
  initial: ProductFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);

  // Sản phẩm để "đang bán" mà danh mục lại ẩn thì khách vẫn không thấy gì —
  // cảnh báo ngay tại form thay vì để nhân viên tự dò
  const daChonDanhMucAn = categories.some(
    (item) => item.id === values.categoryId && !item.isActive,
  );
  const [message, setMessage] = useState<
    { type: "ok" | "error"; text: string } | null
  >(null);
  const [pending, startTransition] = useTransition();
  const [aiPending, startAi] = useTransition();

  function update<K extends keyof ProductFormValues>(
    key: K,
    value: ProductFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set(
      "variants",
      JSON.stringify(
        values.variants.map((row) => ({
          size: row.size,
          color: row.color,
          stock: Number(row.stock) || 0,
        })),
      ),
    );
    setMessage(null);

    startTransition(async () => {
      const result = await saveProductAction(formData);

      if (result.ok) {
        setMessage({ type: "ok", text: result.message });
        router.push("/admin/san-pham");
        router.refresh();
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  function writeWithAi() {
    setMessage(null);
    startAi(async () => {
      const result = await generateDescriptionAction(
        values.name,
        values.categoryId,
        values.brandId || null,
        [
          values.material && `Chất liệu: ${values.material}`,
          values.safetyBadges.replace(/\n/g, ", "),
          values.specs,
        ]
          .filter(Boolean)
          .join("\n"),
        Number(values.price) || 0,
      );

      if (result.ok) {
        update("description", result.text);
        setMessage({ type: "ok", text: "AI đã viết xong mô tả, bạn xem và sửa lại nếu cần." });
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-3">
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <div className="space-y-4 lg:col-span-2">
        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-extrabold">Thông tin cơ bản</h2>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                label="Tên sản phẩm"
                name="name"
                required
                value={values.name}
                onChange={(value) => update("name", value)}
                placeholder="Đồ bộ cotton bé trai 1–3 tuổi họa tiết khủng long"
              />
            </div>

            <Field
              label="Mã SKU"
              name="sku"
              required
              value={values.sku}
              onChange={(value) => update("sku", value)}
              placeholder="ZK-0001"
            />

            <label className="block">
              <span className="text-xs font-semibold text-muted">
                Dành cho <span className="text-red-500">*</span>
              </span>
              <select
                name="gender"
                value={values.gender}
                onChange={(event) =>
                  update("gender", event.target.value as ProductFormValues["gender"])
                }
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                {GENDERS.map((gender) => (
                  <option key={gender.code} value={gender.code}>
                    {gender.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-muted">
                  Danh mục <span className="text-red-500">*</span>
                </span>
                <Link
                  href="/admin/danh-muc"
                  target="_blank"
                  className="text-xs font-semibold text-brand-500 hover:underline"
                >
                  Quản lý danh mục
                </Link>
              </span>
              <select
                name="categoryId"
                required
                value={values.categoryId}
                onChange={(event) => update("categoryId", event.target.value)}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                <option value="">— Chọn danh mục —</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {/* Danh mục con lùi vào một bậc cho dễ nhìn */}
                    {category.parentId ? "— " : ""}
                    {category.name}
                    {!category.isActive && " (đang ẩn)"}
                  </option>
                ))}
              </select>
              {daChonDanhMucAn && (
                <span className="mt-1 block text-xs text-amber-700">
                  Danh mục này đang ẩn nên khách không thấy sản phẩm trên
                  website, dù sản phẩm để trạng thái đang bán.
                </span>
              )}
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-muted">
                Thương hiệu
              </span>
              <select
                name="brandId"
                value={values.brandId}
                onChange={(event) => update("brandId", event.target.value)}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                <option value="">— Không chọn —</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="sm:col-span-2">
              <label className="block">
                <span className="text-xs font-semibold text-muted">
                  Mô tả ngắn (hiện dưới tên sản phẩm)
                </span>
                <textarea
                  name="shortDescription"
                  rows={2}
                  maxLength={500}
                  value={values.shortDescription}
                  onChange={(event) =>
                    update("shortDescription", event.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold">Mô tả chi tiết</h2>
            <button
              type="button"
              onClick={writeWithAi}
              disabled={aiPending}
              className="flex items-center gap-1.5 rounded-lg border border-accent-500 px-3 py-1.5 text-xs font-bold text-accent-600 transition hover:bg-accent-50 disabled:opacity-50"
            >
              {aiPending ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Sparkles className="size-3.5" aria-hidden />
              )}
              Viết bằng AI
            </button>
          </div>

          <p className="mt-1 text-xs text-muted">
            AI dựa vào tên, danh mục, chất liệu và nhãn an toàn để viết. Bạn
            luôn nên đọc lại trước khi lưu.
          </p>

          <textarea
            name="description"
            rows={8}
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            className="mt-2 w-full rounded-lg border border-line px-3 py-2 text-sm leading-relaxed outline-none focus:border-brand-500"
          />
        </section>

        <VariantEditor
          rows={values.variants}
          onChange={(rows) => update("variants", rows)}
        />

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-extrabold">Tuổi và dịp sử dụng</h2>
          <p className="mt-1 text-xs text-muted">
            Bố mẹ lọc theo tuổi của con trước tiên — chọn đủ các nhóm tuổi mặc
            vừa mẫu này.
          </p>

          <p className="mt-3 text-xs font-semibold text-muted">
            Nhóm tuổi <span className="text-red-500">*</span>
          </p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {AGE_GROUPS.map((group) => (
              <CheckChip
                key={group.code}
                name="ageGroups"
                value={group.code}
                label={group.label}
                checked={values.ageGroups.includes(group.code)}
                onToggle={(checked) =>
                  update(
                    "ageGroups",
                    checked
                      ? [...values.ageGroups, group.code]
                      : values.ageGroups.filter((code) => code !== group.code),
                  )
                }
              />
            ))}
          </div>

          <p className="mt-4 text-xs font-semibold text-muted">Dịp sử dụng</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {OCCASIONS.map((occasion) => (
              <CheckChip
                key={occasion.code}
                name="occasions"
                value={occasion.code}
                label={`${occasion.emoji} ${occasion.label}`}
                checked={values.occasions.includes(occasion.code)}
                onToggle={(checked) =>
                  update(
                    "occasions",
                    checked
                      ? [...values.occasions, occasion.code]
                      : values.occasions.filter((code) => code !== occasion.code),
                  )
                }
              />
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-extrabold">Chất liệu và an toàn</h2>
          <p className="mt-1 text-xs text-muted">
            Mục này trả lời nỗi lo lớn nhất của bố mẹ: vải có an toàn cho da bé
            không. Ghi đúng sự thật, chỉ ghi chứng nhận khi có giấy tờ.
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field
              label="Chất liệu chính (để lọc)"
              name="material"
              value={values.material}
              onChange={(value) => update("material", value)}
              placeholder="Cotton"
            />
            <Field
              label="Link video bé mặc thật"
              name="videoUrl"
              value={values.videoUrl}
              onChange={(value) => update("videoUrl", value)}
              placeholder="https://www.youtube.com/watch?v=..."
            />
            <label className="block">
              <span className="text-xs font-semibold text-muted">
                Nhãn an toàn — mỗi dòng một nhãn
              </span>
              <textarea
                name="safetyBadges"
                rows={4}
                value={values.safetyBadges}
                onChange={(event) => update("safetyBadges", event.target.value)}
                placeholder={"Cotton 100%\nKhông chất huỳnh quang\nCúc bấm an toàn"}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted">
                Hướng dẫn giặt và bảo quản
              </span>
              <textarea
                name="careGuide"
                rows={4}
                value={values.careGuide}
                onChange={(event) => update("careGuide", event.target.value)}
                placeholder="Giặt tay hoặc giặt máy chế độ nhẹ, nước dưới 30°C. Lộn trái khi phơi."
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </label>
          </div>

          <label className="mt-3 block">
            <span className="text-xs font-semibold text-muted">
              Thông tin thêm — mỗi dòng một cặp{" "}
              <code className="rounded bg-surface px-1">Tên: Giá trị</code>
            </span>
            <textarea
              name="specs"
              rows={4}
              value={values.specs}
              onChange={(event) => update("specs", event.target.value)}
              placeholder={"Thành phần: 95% cotton, 5% spandex\nXuất xứ: Việt Nam\nKiểu dáng: Cộc tay, quần đùi"}
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 font-mono text-xs outline-none focus:border-brand-500"
            />
          </label>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-extrabold">Bảng size đo thực tế</h2>
          <p className="mt-1 text-xs text-muted">
            Đo trên hàng thật rồi gõ vào đây — bảng này hiện ngay trang sản
            phẩm và giúp giảm đổi trả nhiều nhất. Dòng đầu là tiêu đề, các cột
            cách nhau bằng dấu{" "}
            <code className="rounded bg-surface px-1">|</code>. Để trống thì
            website hiện bảng size chuẩn.
          </p>
          <textarea
            name="sizeChart"
            rows={6}
            value={values.sizeChart}
            onChange={(event) => update("sizeChart", event.target.value)}
            placeholder={"Size | Chiều cao (cm) | Cân nặng (kg) | Dài áo (cm) | Ngang ngực (cm)\n90 | 81–90 | 11–13 | 38 | 30\n100 | 91–100 | 13–16 | 41 | 32"}
            className="mt-2 w-full rounded-lg border border-line px-3 py-2 font-mono text-xs outline-none focus:border-brand-500"
          />
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-extrabold">Hình ảnh</h2>
          <p className="mt-1 text-xs text-muted">
            Mỗi dòng một đường dẫn ảnh. Dùng đường dẫn nội bộ như{" "}
            <code className="rounded bg-surface px-1">/products/ten-anh.jpg</code>{" "}
            (đặt file vào thư mục public) hoặc link https đầy đủ.
          </p>
          <textarea
            name="images"
            rows={3}
            value={values.images}
            onChange={(event) => update("images", event.target.value)}
            className="mt-2 w-full rounded-lg border border-line px-3 py-2 font-mono text-xs outline-none focus:border-brand-500"
          />
        </section>
      </div>

      <aside className="space-y-4">
        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-extrabold">Giá bán</h2>

          <div className="mt-3 space-y-3">
            <Field
              label="Giá gốc (₫)"
              name="price"
              required
              type="number"
              value={values.price}
              onChange={(value) => update("price", value)}
              placeholder="189000"
            />
            <Field
              label="Giá khuyến mãi (₫) — để trống nếu không giảm"
              name="salePrice"
              type="number"
              value={values.salePrice}
              onChange={(value) => update("salePrice", value)}
              placeholder="159000"
            />
            <p className="text-xs text-muted">
              Tồn kho nhập theo từng size ở mục “Size, màu và tồn kho”.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-extrabold">Hiển thị</h2>

          <label className="mt-3 block">
            <span className="text-xs font-semibold text-muted">Trạng thái</span>
            <select
              name="status"
              value={values.status}
              onChange={(event) =>
                update("status", event.target.value as "ACTIVE" | "HIDDEN")
              }
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              <option value="ACTIVE">Đang bán</option>
              <option value="HIDDEN">Ẩn khỏi website</option>
            </select>
          </label>

          <label className="mt-3 flex items-center gap-2">
            <input
              type="checkbox"
              name="isFeatured"
              checked={values.isFeatured}
              onChange={(event) => update("isFeatured", event.target.checked)}
              className="size-4 accent-brand-500"
            />
            <span className="text-sm">Đưa vào mục nổi bật ở trang chủ</span>
          </label>
        </section>

        {message && (
          <p
            className={`flex items-start gap-1.5 rounded-lg px-3 py-2 text-xs ${
              message.type === "ok"
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {message.type === "ok" ? (
              <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            ) : (
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            )}
            {message.text}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Lưu sản phẩm
          </button>
          <Link
            href="/admin/san-pham"
            className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold transition hover:border-brand-500"
          >
            Huỷ
          </Link>
        </div>
      </aside>
    </form>
  );
}

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  required = false,
  type = "text",
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-muted">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <input
        name={name}
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
      />
    </label>
  );
}

function CheckChip({
  name,
  value,
  label,
  checked,
  onToggle,
}: {
  name: string;
  value: string;
  label: string;
  checked: boolean;
  onToggle: (checked: boolean) => void;
}) {
  return (
    <label
      className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
        checked
          ? "border-brand-500 bg-brand-50 text-brand-700"
          : "border-line text-muted hover:border-brand-200"
      }`}
    >
      <input
        type="checkbox"
        name={name}
        value={value}
        checked={checked}
        onChange={(event) => onToggle(event.target.checked)}
        className="sr-only"
      />
      {label}
    </label>
  );
}

/**
 * Bảng size × màu × tồn kho.
 *
 * Nhân viên thường nhập hàng theo lô "size 80 đến 110, hai màu, mỗi ô 5
 * chiếc" — nút tạo nhanh dựng sẵn cả lưới đó để chỉ phải sửa vài ô lệch.
 */
function VariantEditor({
  rows,
  onChange,
}: {
  rows: VariantRow[];
  onChange: (rows: VariantRow[]) => void;
}) {
  const [quickSizes, setQuickSizes] = useState<string[]>([]);
  const [quickColors, setQuickColors] = useState("");
  const [quickStock, setQuickStock] = useState("5");

  const total = rows.reduce((sum, row) => sum + (Number(row.stock) || 0), 0);

  function setRow(index: number, patch: Partial<VariantRow>) {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function generate() {
    const colors = quickColors
      .split(",")
      .map((color) => color.trim())
      .filter(Boolean);
    const colorList = colors.length > 0 ? colors : [""];
    const existing = new Set(rows.map((row) => `${row.size}|${row.color.toLowerCase()}`));
    const added: VariantRow[] = [];

    for (const size of sortSizes(quickSizes)) {
      for (const color of colorList) {
        if (existing.has(`${size}|${color.toLowerCase()}`)) continue;
        added.push({ size, color, stock: quickStock });
      }
    }
    onChange([...rows, ...added]);
    setQuickSizes([]);
  }

  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-extrabold">
          Size, màu và tồn kho <span className="text-red-500">*</span>
        </h2>
        <span className="text-xs text-muted">
          Tổng tồn: <strong className="text-ink">{total}</strong> chiếc
        </span>
      </div>

      <div className="mt-3 rounded-lg bg-surface p-3">
        <p className="text-xs font-semibold">Tạo nhanh nhiều size</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SIZES.map((size) => {
            const active = quickSizes.includes(size.code);
            return (
              <button
                key={size.code}
                type="button"
                onClick={() =>
                  setQuickSizes(
                    active
                      ? quickSizes.filter((code) => code !== size.code)
                      : [...quickSizes, size.code],
                  )
                }
                title={size.ageLabel}
                aria-pressed={active}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-line bg-white hover:border-brand-500"
                }`}
              >
                {size.code}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="min-w-48 flex-1">
            <span className="text-xs text-muted">Màu, cách nhau dấu phẩy (bỏ trống nếu một màu)</span>
            <input
              value={quickColors}
              onChange={(event) => setQuickColors(event.target.value)}
              placeholder="Hồng phấn, Xanh mint"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-1.5 text-sm outline-none focus:border-brand-500"
            />
          </label>
          <label className="w-24">
            <span className="text-xs text-muted">Mỗi ô</span>
            <input
              type="number"
              min={0}
              value={quickStock}
              onChange={(event) => setQuickStock(event.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-1.5 text-sm outline-none focus:border-brand-500"
            />
          </label>
          <button
            type="button"
            onClick={generate}
            disabled={quickSizes.length === 0}
            className="rounded-lg bg-brand-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-600 disabled:bg-line disabled:text-muted"
          >
            Thêm vào bảng
          </button>
        </div>
      </div>

      {rows.length > 0 ? (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="pb-1.5 font-medium">Size</th>
              <th className="pb-1.5 font-medium">Màu</th>
              <th className="w-28 pb-1.5 font-medium">Tồn kho</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                <td className="py-1 pr-2">
                  <select
                    value={row.size}
                    onChange={(event) => setRow(index, { size: event.target.value })}
                    aria-label="Size"
                    className="w-full rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="">—</option>
                    {SIZES.map((size) => (
                      <option key={size.code} value={size.code}>
                        {size.code} ({size.ageLabel})
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-1 pr-2">
                  <input
                    value={row.color}
                    onChange={(event) => setRow(index, { color: event.target.value })}
                    placeholder="Một màu"
                    aria-label="Màu"
                    className="w-full rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-brand-500"
                  />
                </td>
                <td className="py-1 pr-2">
                  <input
                    type="number"
                    min={0}
                    value={row.stock}
                    onChange={(event) => setRow(index, { stock: event.target.value })}
                    aria-label="Tồn kho"
                    className="w-full rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-brand-500"
                  />
                </td>
                <td className="py-1 text-right">
                  <button
                    type="button"
                    onClick={() => onChange(rows.filter((_, i) => i !== index))}
                    aria-label="Xoá dòng"
                    className="rounded-lg p-1.5 text-muted transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-3 text-xs text-muted">
          Chưa có size nào. Chọn size ở trên rồi bấm “Thêm vào bảng”.
        </p>
      )}

      <button
        type="button"
        onClick={() => onChange([...rows, { size: "", color: "", stock: "0" }])}
        className="mt-2 flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
      >
        <Plus className="size-3.5" aria-hidden />
        Thêm một dòng
      </button>
    </section>
  );
}
