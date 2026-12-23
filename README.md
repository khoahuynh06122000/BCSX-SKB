# BCSX-SKB — Quản lý kho bia

App quản lý nhập / xuất kho bia (Lon / Lít / Chai), đơn đi đường, sổ số phiếu,
công nợ, hóa đơn và thư viện ảnh minh chứng.

**Nền tảng:** React + Vite + TailwindCSS · dữ liệu **Firebase (Firestore)** ·
ảnh **Cloudinary** · chạy trên **Vercel**.

---

## Triển khai

Vercel nối thẳng với repo: **mỗi commit vào `main` là Vercel tự build và cập
nhật app.** Nhánh khác tạo bản xem thử riêng.

### Biến môi trường

Điền ở **Vercel → Settings → Environment Variables**, đủ các biến trong
[`.env.example`](.env.example). Sửa biến xong phải **Redeploy**.

| Nhóm | Biến | Ghi chú |
|---|---|---|
| Firebase | `VITE_FIREBASE_*` | Firebase Console → Project settings → Your apps → Config |
| Cơ sở dữ liệu | `VITE_FIREBASE_DATABASE_ID` | `ai-studio-af5bc7f8-…` — app **không** dùng `(default)` |
| Cloudinary tải ảnh | `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` | preset **Unsigned** |
| Cloudinary xoá ảnh | `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Chỉ máy chủ đọc. Thiếu thì xoá dữ liệu không xoá được ảnh — app báo đỏ cho admin |

### Phân quyền Firestore

Luật ở [`firestore.rules`](firestore.rules), cấu hình đẩy ở
[`firebase.json`](firebase.json) (đã trỏ đúng cơ sở dữ liệu của app):

```bash
npx --yes firebase-tools@latest deploy --only firestore:rules --project gen-lang-client-0780471401
```

Máy công ty chặn PowerShell chạy `npx` thì bấm đôi chuột
[`day-rules.cmd`](day-rules.cmd). Đẩy luật xong phải **tải lại trang app**: đăng
ký nào đã bị máy chủ từ chối thì Firestore đóng luôn, không tự thử lại.

Chống xoá nhầm cơ sở dữ liệu (delete protection) **đang bật**.

---

## Vai trò

Đăng nhập bằng Google. Tài khoản mới ở trạng thái **chờ duyệt**; chủ sở hữu
chọn vai trò trong mục Người dùng. Bảng quyền đầy đủ ở
[`src/lib/quyen.ts`](src/lib/quyen.ts):

| Vai trò | Làm được |
|---|---|
| OWNER | Mọi thứ; là người duy nhất xoá được dữ liệu và ảnh |
| KE_TOAN | Xem và ghi cả hai chiều, công nợ, hóa đơn |
| NHAP_KHO | Chỉ ghi chiều nhập |
| XUAT_KHO | Chỉ ghi chiều xuất, nạp tệp BBGN; xem thư viện ảnh |
| DNC | Khối cung ứng — chỉ xem chiều xuất và ảnh chiều xuất |

---

## Những luật nghiệp vụ không được phá

**Nhập kho có chữ ký mới vào tồn.** Mỗi lượt giao có một mã phiếu
`PN-YYMMDD-NN`, ký điện tử ba bước: người nhập ký trình lúc lưu → Quản lý
xưởng ký duyệt (Rào 1) → Kho tổng ký nhận (Rào 2). Số đã điền chỉ cộng vào tồn
khi Kho tổng ký nhận; trước đó nằm ở cột *Chờ duyệt*. Phiếu giấy cũ (trước
20/11/2026) vẫn tính theo ảnh tờ đã ký. Xem [`src/lib/slip.ts`](src/lib/slip.ts).

**Chữ ký điện tử.** Mỗi người vẽ chữ ký mẫu một lần khi vào app (bảng
`chu_ky_mau`, không sửa / xoá được — đổi chữ ký là thêm mẫu mới). Mỗi lần ký
phải nhập lại PIN; chữ ký trên chứng từ mang mã mẫu, họ tên, giờ ký và mã băm
SHA-256 của nội dung lúc ký — mở biểu mẫu là soát lại, nội dung đổi sau khi ký
thì báo đỏ và không cho ký tiếp. Luật máy chủ buộc chữ ký là của chính người
ghi (mọi vai trò, kể cả admin); giao diện chặn một người ký hai ô trên cùng
phiếu. Xem [`src/lib/chuKy.ts`](src/lib/chuKy.ts).

**Kế hoạch sản xuất theo mã bia.** Giám sát xưởng lập lưới đủ mã bia cho một
ngày, hoặc nạp file Excel theo mẫu tải từ app. Mỗi (ngày × mã bia) một bản ghi
id cố định — nạp lại không trùng. Xem [`src/lib/keHoachSX.ts`](src/lib/keHoachSX.ts).

**Nạp tệp không bao giờ nhân đôi.** Mã tài liệu suy từ nội dung dòng; nạp lại
cùng tệp là ghi đè lên chính nó. Dòng lệch với dữ liệu cũ thì hỏi một lần.
Xem [`src/lib/napTonKho.ts`](src/lib/napTonKho.ts), [`src/lib/bbgn.ts`](src/lib/bbgn.ts).

**Ảnh gắn vào chứng từ, không gắn vào dòng giao dịch.** Mỗi tấm ảnh là một
bản ghi trong bảng `anh_chung_tu`, móc vào mã phiếu nhập (`PN-…`) hoặc mã chuyến
giao (`referenceGroupId`). Dòng giao dịch và phiếu không giữ đường dẫn ảnh nào,
nên nạp lại tệp, xác nhận đơn hay sửa dòng không thể làm rơi ảnh. Ảnh chỉ tải
lên Cloudinary lúc bấm Lưu và ghi cùng lô với chứng từ. Luật máy chủ chỉ cho
thêm ảnh; sửa, xoá chỉ admin. Xoá chứng từ thì xoá luôn ảnh của nó (dữ liệu và
ảnh đi một cụm). Kho Cloudinary dùng chung với web khác, nên app chỉ xoá đúng
ảnh có trong bảng của mình. Xem [`src/anh/`](src/anh/moHinh.ts),
[`api/anh/xoa.ts`](api/anh/xoa.ts).

---

## Theo dõi sức khỏe & Sự cố thường gặp

- **Dải cảnh báo nguồn dữ liệu** (mọi người dùng thấy): hết hạn mức Firebase,
  mất mạng, lệnh lưu treo chưa lên máy chủ, lưu hỏng, Cloudinary từ chối ảnh.
  Hết chuyện thì tự tắt. Xem [`src/lib/sucKhoe.ts`](src/lib/sucKhoe.ts).
- **Mã PIN do máy chủ kiểm**: mã băm nằm ở `pin_bi_mat` (không ai đọc được),
  sai 5 lần là khoá, đúng thì mở phiên 12 giờ. Xem [`src/lib/pinMayChu.ts`](src/lib/pinMayChu.ts)
  và phần PIN trong `firestore.rules`. Đổi luật thì chạy `agent/thu_luat/` trước khi đẩy.
- **Lượt gọi Firebase · đo thật** (Cài đặt, admin): đếm lượt đọc / ghi / xoá
  như Firestore tính, theo ngày hạn mức (giờ Mỹ — đặt lại 14h–15h giờ Việt Nam).
  Cao thì có dải cảnh báo. Xem [`src/lib/doLuong.ts`](src/lib/doLuong.ts).
- **Dung lượng**: Cài đặt → Sức khỏe hệ thống ước tính *cao hơn* số thật. Số
  thật ở Firebase Console → Firestore → Usage.
- **Sự cố ảnh báo "LỖI MẠNG / BỊ CHẶN" (Máy Kế toán / Văn phòng)**:
  - *Hiện tượng*: Danh sách 15/15 chứng từ vẫn tải đủ từ Firestore, nhưng toàn bộ khung ảnh hiện "Lỗi mạng / bị chặn" kèm nút Thử lại.
  - *Nguyên nhân cốt lõi*: Mạng nội bộ văn phòng Sun World / Ba Na Hills (Fortinet, Palo Alto) có chính sách chặn các domain lưu trữ media đám mây bên thứ ba (`res.cloudinary.com`). Tài khoản Admin dùng 4G hoặc máy đã cache ảnh từ trước nên thấy bình thường.
  - *Cách kiểm tra*: mở thẳng một link ảnh `res.cloudinary.com` trên thẻ mới của máy đó — không lên là mạng hoặc máy chặn.
  - *Đã xử lý*: ảnh đi **thẳng Cloudinary trước** (không tốn lượt Vercel); máy nào bị chặn thì app tự nhận ra và chuyển cả phiên sang **đường trung chuyển** `/api/anh/xem/…` trên domain app (luật `rewrites` trong [`vercel.json`](vercel.json), chạy tại máy do `server.ts`). Ô ảnh dùng [`OAnhLuoi`](src/anh/OAnhLuoi.tsx), liên kết mở ảnh dùng [`LienKetAnhGoc`](src/anh/LienKetAnhGoc.tsx); thứ tự đường ở [`src/anh/duongDan.ts`](src/anh/duongDan.ts).
  - *Lưu ý*: tên kho `zjtjeyqd` viết cứng ở `vercel.json` và `KHO_ANH` — đổi kho Cloudinary thì sửa cả hai (`moHinh.test.ts` canh). Tải ảnh LÊN vẫn đi thẳng `api.cloudinary.com`; nếu mạng văn phòng chặn cả chiều tải lên thì phải làm thêm.

---

## Thư mục

```
src/App.tsx          Giao diện chính và phần lớn nghiệp vụ (~10.700 dòng)
src/components/      Các màn hình tách riêng (sổ phiếu, công nợ, hóa đơn, BNC…)
src/lib/             Phép tính thuần — chạy thử được không cần Firebase
src/lib/__tests__/   Phép kiểm bằng dữ liệu giả
src/firebase.ts      Khởi tạo Firebase; mọi lệnh Firestore đi qua lib/firestoreDem.ts
api/                 Hàm Vercel: xoá ảnh Cloudinary
                     (/api/anh/xem là luật rewrites trong vercel.json, không phải hàm)
server.ts            Máy chủ Express khi chạy tại máy (Vercel không dùng)
firestore.rules      Phân quyền
```

Hàm trong `api/` là ESM biên dịch từng tệp: **import tương đối phải có đuôi
`.js`**, thiếu là cả hàm sập trên Vercel (`apiImport.test.ts` canh việc này).

## Chạy tại máy

Node.js 20 trở lên. Tạo `.env.local` theo `.env.example`, rồi:

```bash
npm install
```

```bash
npm run dev
```

## Kiểm tra trước khi đẩy code

```bash
npm run lint && npm test && npm run build
```

Ba lệnh phải sạch: `lint` kiểm kiểu, `test` in `N DUNG / 0 SAI` cho từng tệp
kiểm, `build` dựng bản chạy thật.
