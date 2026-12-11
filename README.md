# Zakids — website thời trang trẻ em 0–12 tuổi

Website bán quần áo trẻ em: giao diện pastel (xanh mint, hồng, kem), chữ bo
tròn, ưu tiên điện thoại. Trọng tâm là **giúp mẹ chọn đúng size khi mua online**
— mục tiêu tỉ lệ đổi hàng do sai size dưới 5%.

Dự án dựng lại từ website Thế Giới Tin Học, giữ phần lõi (đơn hàng, giỏ hàng,
thanh toán, quản trị, phân quyền nhân viên) và đổi toàn bộ nghiệp vụ sang
quần áo trẻ em: sản phẩm có biến thể size × màu, tồn kho theo từng biến thể.

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Giao diện & máy chủ | Next.js 16 (App Router), React 19, TypeScript |
| Kiểu dáng | Tailwind CSS 4, phông Nunito |
| Cơ sở dữ liệu | PostgreSQL + Prisma 7 |
| Đăng nhập | Cookie phiên ký JWT (jose) + bcrypt |
| Giỏ hàng | Zustand, lưu trong trình duyệt |
| Thanh toán | COD, chuyển khoản / VietQR, VNPay (ví điện tử, thẻ ATM, Visa/Master) |
| Trợ lý 24/7 | Claude API (Anthropic), tự chuyển sang trả lời theo từ khoá khi chưa có key |
| Đo lường | GA4, Meta Pixel (bật bằng biến môi trường) |

## Cài đặt lần đầu

Yêu cầu: Node.js 20.9 trở lên. Dự án kèm sẵn PostgreSQL chạy nội bộ (cổng 5434).

```bash
npm install
```

```bash
copy .env.example .env
```

```bash
npm run db:start
```

```bash
npx prisma migrate deploy
```

```bash
npm run db:seed
```

```bash
npm run dev
```

Mở http://localhost:3000. Những lần sau chỉ cần `npm run dev`.

> `npm install` phải chạy **không kèm** `--ignore-scripts`: bước `postinstall`
> sinh mã Prisma Client, thiếu bước này website không chạy được.
>
> PowerShell 5.1 không hiểu `&&`: chạy từng lệnh một như trên.

Tài khoản mẫu sau khi `npm run db:seed`:

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Chủ shop (toàn quyền) | admin@zakids.vn | admin123 |
| Quản lý | quanly@zakids.vn | nhanvien123 |
| Bán hàng (đơn, đổi size, đánh giá) | banhang@zakids.vn | nhanvien123 |
| Kho (sản phẩm, tồn kho) | kho@zakids.vn | nhanvien123 |
| Khách (có sẵn 2 hồ sơ bé) | me.bong@example.com | khach123 |

Cuối lệnh seed in ra 2 mã đơn mẫu để thử **Tra cứu đơn** và **Đổi size**
(đơn đã giao dùng SĐT 0912345678).

> **Đổi hết mật khẩu mẫu trước khi đưa website lên mạng.**

## Các lệnh thường dùng

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy website ở chế độ phát triển (tự bật PostgreSQL) |
| `npm run build` / `npm start` | Đóng gói và chạy bản thật |
| `npm run db:start` / `db:stop` | Bật / tắt PostgreSQL nội bộ |
| `npm run db:seed` | Xoá sạch và nạp lại dữ liệu mẫu |
| `npm run doi-mat-khau -- <email> <mật khẩu mới>` | Đổi mật khẩu một tài khoản |
| `npx prisma studio` | Xem và sửa dữ liệu trực quan |

## Trang và chức năng

**Menu:** Sơ sinh · Bé gái · Bé trai · Theo dịp · Quà tặng · Khuyến mãi · Góc của mẹ.
**Thanh dưới cùng trên điện thoại:** Tìm kiếm · Danh mục · Giỏ hàng · Zalo · Tài khoản.

| Đường dẫn | Nội dung |
|---|---|
| `/` | Trang chủ: banner, chọn theo tuổi, giờ vàng, hàng mới, bé gái/bé trai, bán chạy, theo dịp, đánh giá của mẹ, Góc của mẹ |
| `/san-pham`, `/danh-muc/[slug]` | Danh sách có bộ lọc: nhóm tuổi, giới tính, size, màu, chất liệu, giá, dịp, khuyến mãi; sắp xếp; phân trang. Bộ lọc nằm trên URL nên chia sẻ được link |
| `/danh-muc` | Tất cả danh mục: theo tuổi, theo loại, theo dịp |
| `/tim-kiem` | Tìm không dấu ("vay cong chua", "do ngu 2 tuoi" đều ra), hiểu cả tuổi trong câu tìm |
| `/san-pham/[slug]` | Ảnh phóng to + video, chọn màu/size (size hết hàng bị khoá), gợi ý size theo chiều cao/cân nặng, bảng size đo thực tế của mẫu, nhãn chất liệu & an toàn, hướng dẫn giặt, đánh giá có ảnh + "size đã mua, vừa/chật/rộng", thả tim, mua kèm |
| `/gio-hang`, `/thanh-toan` | Thanh toán một trang, không cần đăng ký; gói quà kèm thiệp; mã giảm giá; thanh tiến trình freeship |
| `/dat-hang-thanh-cong/[code]` | Xác nhận đơn, mã VietQR điền sẵn số tiền khi chuyển khoản |
| `/tra-cuu-don` | Tra cứu đơn bằng mã đơn + số điện thoại |
| `/doi-size` | Đổi size online: chọn món, size mới, hẹn giờ shipper đến lấy tận nhà |
| `/goi-y-size` | Công cụ gợi ý size và bảng size chuẩn |
| `/hoi-dap`, `/tu-van-ai` | Câu hỏi thường gặp; trợ lý "Hỏi shop 24/7" |
| `/goc-cua-me` | Blog chăm bé, chọn size, chất liệu |
| `/trang/[slug]` | Giới thiệu, chính sách đổi trả, giao hàng, thanh toán, bảo mật |
| `/tai-khoan/...` | Đơn hàng, **Hồ sơ bé** (lưu số đo, gợi ý size, xem đồ vừa với bé), **Yêu thích** |

**Quản trị** (`/admin`): tổng quan, sản phẩm (biến thể size × màu, bảng size,
chất liệu, nhập Excel), danh mục, đơn hàng, **yêu cầu đổi size**, mã giảm giá,
giờ vàng, nội dung, kiểm duyệt đánh giá (xem ảnh bé trước khi đăng, trả lời
khách), hộp thư, thống kê, thiết lập (hotline, Zalo, phí ship, phí gói quà,
số ngày đổi size, tài khoản ngân hàng), nhân viên và phân quyền.

## Bật các dịch vụ ngoài (đều không bắt buộc)

Điền vào `.env` rồi khởi động lại website:

- **Trợ lý AI:** `ANTHROPIC_API_KEY`. Size luôn được tính bằng công thức trong
  mã nguồn (không để AI đoán), AI chỉ được giới thiệu sản phẩm có thật trong kho.
  Mỗi máy hỏi tối đa 20 câu / 10 phút để kiểm soát chi phí.
- **VNPay:** `VNP_TMN_CODE`, `VNP_HASH_SECRET`; khai báo với VNPay đường dẫn
  `https://ten-mien/api/payment/vnpay/return`.
- **Chuyển khoản VietQR:** điền mã ngân hàng, số tài khoản, chủ tài khoản trong
  Quản trị → Thiết lập.
- **Email xác nhận đơn:** `SMTP_*`. Chưa khai báo thì email nằm ở mục Nhật ký
  email (Quản trị → Thiết lập) với trạng thái chờ gửi.
- **GA4 / Meta Pixel:** `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_FB_PIXEL_ID`. Website
  tự gửi sự kiện thêm vào giỏ và mua hàng.

## SEO: sitemap.xml và robots.txt

- `/sitemap.xml` tự liệt kê trang chủ, các trang lọc chính (bé gái, bé trai,
  sơ sinh, từng nhóm tuổi, từng dịp, khuyến mãi), danh mục, sản phẩm kèm ảnh,
  bài Góc của mẹ và trang chính sách. Sản phẩm mới có mặt ngay, không cần build lại.
- `/robots.txt` chặn bot đọc trang quản trị, tài khoản, giỏ hàng, thanh toán,
  tìm kiếm, tra cứu/đổi size, ảnh khách gửi, và các tổ hợp lọc theo
  size/màu/giá/sắp xếp (trùng lặp nội dung).
- **Khi `NEXT_PUBLIC_SITE_URL` chưa phải địa chỉ `https://`, robots.txt chặn
  toàn bộ** để bản chạy thử không bị Google lập chỉ mục. Lên tên miền thật thì
  đặt `NEXT_PUBLIC_SITE_URL=https://ten-mien` rồi build lại.
- Sau khi chạy thật: vào Google Search Console → Sơ đồ trang web → gửi
  `https://ten-mien/sitemap.xml`.

Danh sách trang lọc chính nằm ở `CATALOG_LANDINGS` trong `lib/seo.ts`; các
tổ hợp lọc khác khai canonical về `/san-pham`.

## Ảnh

- Ảnh sản phẩm mẫu là SVG minh hoạ trong `public/products/`, thay bằng ảnh chụp
  thật trong trang quản trị (mỗi dòng một ảnh, ảnh đầu là ảnh đại diện).
- Ảnh khách gửi kèm đánh giá được lưu ở thư mục `uploads/` (đổi bằng biến
  `UPLOAD_DIR`), phục vụ qua `/anh-khach/...`. **Sao lưu thư mục này** cùng với
  database khi chạy thật.

## Trước khi đưa lên mạng

- [ ] Đổi `AUTH_SECRET` và toàn bộ mật khẩu tài khoản mẫu
- [ ] Đặt `NEXT_PUBLIC_SITE_URL` là tên miền thật
- [ ] Chuyển `DATABASE_URL` sang PostgreSQL thật có sao lưu; chạy `npx prisma migrate deploy`
- [ ] Thay sản phẩm và ảnh mẫu bằng hàng thật, đo bảng size thực tế từng mẫu
- [ ] Điền thông tin công ty, mã số doanh nghiệp, tài khoản ngân hàng trong Thiết lập
- [ ] Đăng ký IPN cho VNPay
