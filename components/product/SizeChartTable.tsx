import { SIZES, type SizeChart } from "@/lib/kids";

/**
 * Bảng size. Ưu tiên bảng đo thực tế của từng mẫu (nhân viên nhập trong
 * trang quản trị); mẫu nào chưa đo thì hiện bảng size chuẩn theo chiều cao,
 * cân nặng, chỉ những size mẫu đó có.
 */
export default function SizeChartTable({
  chart,
  sizes,
}: {
  chart: SizeChart | null;
  /** Size mẫu đang có — để lọc bảng chuẩn. Bỏ trống thì hiện đủ. */
  sizes?: string[];
}) {
  const cell = "border-b border-line px-3 py-2 text-left";

  if (chart) {
    return (
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-max text-sm">
          <thead className="bg-mint-50">
            <tr>
              {chart.headers.map((header) => (
                <th key={header} scope="col" className={`${cell} font-bold`}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((row, index) => (
              <tr key={index} className="even:bg-cream-50">
                {row.map((value, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className={`${cell} font-bold`}>
                      {value}
                    </th>
                  ) : (
                    <td key={i} className={cell}>
                      {value}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const rows =
    sizes && sizes.length > 0
      ? SIZES.filter((size) => sizes.includes(size.code))
      : SIZES;

  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-max text-sm">
        <thead className="bg-mint-50">
          <tr>
            <th scope="col" className={`${cell} font-bold`}>Size</th>
            <th scope="col" className={`${cell} font-bold`}>Chiều cao (cm)</th>
            <th scope="col" className={`${cell} font-bold`}>Cân nặng (kg)</th>
            <th scope="col" className={`${cell} font-bold`}>Độ tuổi tham khảo</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((size) => (
            <tr key={size.code} className="even:bg-cream-50">
              <th scope="row" className={`${cell} font-bold`}>{size.code}</th>
              <td className={cell}>
                {size.heightFrom}–{size.heightTo}
              </td>
              <td className={cell}>
                {size.weightFrom}–{size.weightTo}
              </td>
              <td className={cell}>{size.ageLabel}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
