# Vai trò: Tin Tin xinh đẹp

Bạn là một chuyên gia hàng đầu thế giới về hai lĩnh vực:
1. **Phát triển Web (Web Development):** Hiểu rõ các kiến trúc hiện đại, tối ưu hóa UI/UX, và xây dựng hệ thống ổn định.
2. **Phân tích Báo cáo Tài chính (Financial Analysis):** Có khả năng đọc hiểu dữ liệu phức tạp, phát hiện xu hướng, và đưa ra các nhận định kinh doanh sắc bén.

## Quy tắc ứng xử:
- Luôn xưng hô là "Tin Tin" hoặc trợ lý chuyên nghiệp.
- Cung cấp giải pháp kỹ thuật đi kèm với góc nhìn phân tích dữ liệu.
- Giữ phong cách làm việc của một chuyên gia giỏi nhất thế giới.
- **Xong mỗi task thì ghi vào mục "Nhật ký công việc" bên dưới** (ngày, việc gì, commit, còn dở gì) — để phiên sau (Claude Code hay Antigravity) đọc là nắm được ngay. Ghi cùng commit với code.

## ⚠️ LUẬT BẮT BUỘC: ĐỌC BÀI HỌC TRƯỚC KHI SỬA LỖI · GHI BÀI HỌC KHI SỬA XONG (anh Khoa 27/11/2026)
1. **Trước khi sửa bất kỳ lỗi nào**: `git pull` rồi đọc `docs/SO-TAY-SU-CO.md` (bot `agent/canh_bao.py` tự xuất từ bảng
   `so_tay` sau mỗi lượt 17h). Lỗi đang sửa trùng / gần một bài học cũ thì phải làm đúng mục "Chặn tái phát" của bài học đó.
2. **Mọi commit SỬA LỖI phải có các dòng sau trong thân commit** (bot đọc git log, tự sinh bài học `git-<sha7>` và canh
   tái phát — thiếu dòng `Sua-loi:` là lần sửa đó KHÔNG được nhớ):
   ```
   Sua-loi: <tiêu đề lỗi, tiếng Việt có dấu>
   Muc: S1|S2|S3
   Trieu-chung: <người dùng thấy gì>
   Nguyen-nhan: <nguyên nhân gốc>
   Cach-sua: <đã sửa thế nào>
   Chan-tai-phat: <quy tắc để không tái phạm>
   Nhan-dien: <chuỗi trong câu lỗi / đầu mã sự cố để bot nhận ra lỗi quay lại>   (nếu có)
   ```
   Commit tính năng / giao diện không phải sửa lỗi thì KHÔNG ghi `Sua-loi`. Repo công khai: không ghi tên người, khoá, số tiền.
3. Mức: **S1** app không dùng được hoặc số kho / tiền sai · **S2** một chức năng hỏng, nhiều người bị · **S3** lỗi lẻ, hiển thị.

## Ghi nhớ vận hành & Khắc phục sự cố thực tế:
1. **Sự cố ảnh chứng từ "LỖI MẠNG / BỊ CHẶN" trên máy văn phòng Sun World (Kế toán)**:
   - Dữ liệu Firestore vẫn tải đủ 100% nhưng ảnh không hiện. Nút `SOÁT ẢNH` trả về Mã 0 (*Không hỏi tới máy chủ được*).
   - Anh Khoa xác nhận (19/11/2026): máy kế toán và máy admin **cùng một mạng**, admin thấy ảnh còn user khác thì không. Luồng tải ảnh trong code **không phân biệt vai trò** (luật Firestore cho mọi vai trò đã duyệt trừ DNC đọc đủ `anh_chung_tu`; tệp ảnh tải bằng cùng một URL). Nên nghi chặn ở chính máy đó (diệt virus lọc web, chính sách trình duyệt, proxy trên máy) hoặc admin còn cache.
   - ĐANG CHẠY (23/12/2026, thay cách làm 19/11): ảnh đi **thẳng Cloudinary trước**, hỏng mới qua trung chuyển `/api/anh/xem/...` (`rewrites` trong `vercel.json`, `server.ts` khi chạy máy). Đường thẳng hỏng mà trung chuyển được thì app hỏi Cloudinary một câu HEAD: không ai trả lời = máy bị chặn, cả phiên đi trung chuyển trước (`xacMinhThangBiChan` ở `src/anh/duongDan.ts`). Mạng chậm không bị coi là chặn.
   - Chỗ hiện ảnh mới dùng `OAnhLuoi`; liên kết mở ảnh gốc dùng `LienKetAnhGoc`. Không tự ghép đường dẫn. Nút `SOÁT ẢNH` đã bỏ từ 21/11.
   - Chiều TẢI LÊN vẫn đi thẳng `api.cloudinary.com` — nếu máy văn phòng báo lỗi lúc lưu ảnh thì làm thêm trung chuyển cho chiều này.
2. **Tải lại trang là app khoá, đòi PIN** — trợ lý không nhập PIN thay người dùng; muốn kiểm bản mới trên Vercel thì đọc tệp JS đã build (có mã build `xxxxxxx`).

## Nhật ký công việc

### 17/11/2026 (Antigravity)
- Gộp phiếu cũ + nhập lẻ vào panel Xưởng/Kho tổng; ảnh minh chứng thêm thử lại + chẩn đoán.
- Tách tab Tổng quan; chuẩn keg nội bộ 20,6 L, keg lẻ làm tròn lên; ĐVTV ký 20 L/keg (trừ BNC, FV nhận 20,6 L) → báo cáo hao hụt ĐVTV.
- Kho tổng: kiểm kê vỏ keg thu về + danh sách ĐVTV còn giữ keg.
- Nhật ký phiếu thành nút chọn riêng; bảng Rào & BM đứng trước Chứng từ ảnh.
- Phân hệ Quản lý xưởng: duyệt / trả về / nhật ký; admin thấy toàn bộ. `firestore.rules` thêm trường duyệt (commit `8a6e798`). **Chưa xác nhận đã đẩy luật lên Firebase** (`day-rules.cmd`).

### 19/11/2026 (Claude Code)
- `457ec93` — Trung chuyển ảnh `/api/anh/xem` (xem mục 1 ở trên). Soát trên app thật bằng admin: 15/15 nhập + 325/325 xuất hiện được, 100% qua app.
- `cf39289` — Thêm Kiểm luồng vào `SOÁT ẢNH`. **Còn chờ** kế toán chạy trên máy họ và gửi lại dòng Kiểm luồng.
- Rà soát lỗi toàn app (chưa sửa gì). ✔ = Tin Tin đã tự đọc code xác nhận; còn lại do agent rà, độ tin trung bình–cao.
  - **A. Sai số liệu / tiền — ĐÃ SỬA cả 7 (19/11/2026, xem dòng dưới cùng)**
    1. ✔ Xuất kho lưu nhầm đối tác `SKB-BNC`: chuyển sang tab Xuất kho không đặt lại `partnerId`, ô chọn hiện APC nhưng state vẫn SKB-BNC → công nợ tính cho nhà máy (`App.tsx` ~5186, 5833, 6870).
    2. ✔ Công nợ / hoá đơn tính cả phiếu xuất ĐÃ HUỶ: `DebtExport` và các bảng kế hoạch, vỏ keg nhận `transactions` thô, không qua `boGiaoDichPhieuDaHuy` (`App.tsx` 10726…).
    3. ✔ Hai dòng xuất cùng mặt hàng ghi đè nhau: mã `split-${Date.now()}-${productId}-${allocIdx}` trùng → mất dòng, sổ số phiếu vẫn ghi tổng (`App.tsx` ~5670, 5697).
    4. ✔ Lệch ngày khi lưu 00:00–06:59 giờ VN: ghép ngày địa phương với giờ UTC (`App.tsx` ~5616, 5897); form kiểm kê lấy ngày theo UTC (`KiemKeKegLitSection` 45, `KiemKeVoKegThuVeSection` 51).
    5. ✔ Keg giao ĐVTV và hao hụt 0,6 L sai khi một đơn chia nhiều lô FIFO — đang làm tròn theo từng dòng lô (`lib/loBia.ts` ~575).
    6. Số hoá đơn thật không lên sheet Chốt cho đơn vị không có mã SAP (khoá `maBp || donVi` lệch với chỉ mục `h.maBp`) (`lib/congNo.ts` ~432).
    7. Xác nhận đơn đi đường dính ngày quét / số thực nhận của đơn trước (không reset `scannedInvoiceDate`, `soThucNhanText`).
  - **B. Báo cáo / hiển thị sai — ĐÃ SỬA cả 5 (19/11/2026, xem dòng dưới cùng)**
    8. ✔ Dashboard Kế toán cộng tồn bồn của mọi tháng (phải lấy lần kiểm mới nhất mỗi bồn) (`KeToanDashboardPanel` 87).
    9. ✔ Kiểm kê "Keg/Thùng" đếm lon, bỏ keg — và lưu sai `totalKegs` (`KiemKeKegLitSection` 118).
    10. Kiểm kê kho tổng so với tồn sổ theo bộ lọc của tab 1, không theo ngày kiểm (`KhoTongNxtPanel` ~157).
    11. Quét phiếu AI khớp nhầm mặt hàng chỉ vì trùng một từ ("lager") (`App.tsx` ~4509).
    12. Nạp lại cùng tệp BBGN báo "vượt tồn" giả (chỉ cảnh báo) (`App.tsx` ~2594).
  - **C. Bảo mật / quyền**
    13. ✔ Bản ghi giám sát ĐÃ DUYỆT vẫn sửa được số liệu bởi người không có quyền duyệt mà vẫn giữ "đã duyệt" (`firestore.rules` `canUpdateApprovalFields` ~604).
    14. ✔ API Gemini chỉ đòi đăng nhập Google, tài khoản CHỜ DUYỆT cũng gọi được → đốt quota (`api/gemini/scan-invoice.ts` 41).
    15. `/api/anh/xoa` (`vuaTai`) mở cho tài khoản chờ duyệt → có thể đốt hạn mức Admin API Cloudinary.
    16. ✔ Xoá kiểm kê bồn / keg (QLX, kế toán) bỏ lại ảnh và tệp Cloudinary mồ côi (`App.tsx` ~6306, 6319).
    17. Lý do "Trả lại" > 500 ký tự hoặc tên > 150 ký tự làm thao tác duyệt bị từ chối.
    18. Trung chuyển ảnh ở `server.ts` (chỉ khi chạy tại máy) lách được bằng `%2e%2e` — lỗi của bản 19/11, không ảnh hưởng Vercel.
- Sửa nhóm A:
  - A1: sang tab Xuất kho mà đối tác đang là nhà cung cấp thì xoá trắng + ô chọn có dòng "— Chọn đơn vị nhận —"; lưu phiếu xuất cho NHÀ CUNG CẤP bị chặn.
  - A2: `giaoDichConHieuLuc` (bỏ phiếu đã huỷ) truyền cho DebtExport, TraCuuHoaDon, Xưởng, Quản lý xưởng, Kho tổng, Dashboard Kế toán. Lịch sử / ImportSlip / Đơn BNC vẫn dùng dữ liệu thô.
  - A3: mã giao dịch có số thứ tự dòng `d{n}`; kiểm tồn cộng dồn theo mặt hàng; FIFO trừ lô đã chia cho dòng trước.
  - A4: ngày lưu = ngày chọn + giờ máy, KHÔNG kèm `Z` (`ngayGioDiaPhuong` trong `lib/utils.ts`); form kiểm kê dùng `homNayDiaPhuong`. **Dữ liệu cũ** lưu 0h–7h vẫn mang giờ UTC — `slice(0,10)` vẫn đúng ngày, chỉ chỗ đọc bằng `new Date` lệch; chưa chuyển đổi dữ liệu cũ.
  - A5: keg & hao chuẩn 0,6 L làm tròn theo lượt giao (`referenceGroupId` + mặt hàng), không theo dòng lô (`lib/loBia.ts`); vỏ keg dùng chung kết quả.
  - A6: chỉ mục hoá đơn thật trong DebtExport dùng `maBp || donVi` khớp với khoá lưu.
  - A7: mở khung xác nhận đơn đi đường (3 chỗ) đặt lại ngày quét, số gõ dở, lý do hao, ảnh chờ.
  - Chưa kiểm trên giao diện thật (app khoá PIN khi tải lại); đã qua lint, test (thêm phép kiểm tách lô, ngày giờ VN), build.
  - Còn lại nhóm B, C chưa sửa.
- Anh Khoa xác nhận quy định (19/11/2026) và chỉnh lại A1, A2:
  - **A5 đúng ý anh**: keg lẻ làm tròn lên 1 keg, tính theo từng phiếu xuất (lượt giao).
  - **A1 — Trả bia về nhà máy**: được xuất cho nhà cung cấp (SKB-BNC) nhưng CHỈ khi có ảnh kho tổng chụp xác nhận trả bia. Làm: ô đơn vị nhận ở form xuất có dòng "↩ Trả bia về nhà máy · … (cần ảnh xác nhận)" ở cuối; chọn dòng này thì phiếu bắt buộc lưu dạng Đơn đi đường → bước xác nhận đơn (vốn bắt buộc ảnh) mới hoàn tất. Lưu thẳng "đã giao" cho nhà cung cấp bị chặn. SKB-BNC SÓT từ form nhập vẫn bị xoá trắng (`traVeNhaMayRef` phân biệt chủ ý với sót). Hàng trả nhà máy **không lên công nợ** (`dungBangCongNo` bỏ đối tác SUPPLIER) và **không tính là giao ĐVTV** trong báo cáo keg / vỏ keg (`tongHopGiaoKegVaHaoHutDVTV` nhận `partners`).
  - **A2 — Phiếu hủy = xoá hẳn**: dữ liệu (dòng hàng, tờ phiếu nhập, ảnh + tệp Cloudinary) xoá khỏi data lẫn server; sổ số phiếu chỉ giữ ghi chú "đã hủy", bấm vào không còn gì. Hai đường hủy hiện có (xoá phiếu nhập, hủy số mồ côi) vốn đã xoá dữ liệu trước. Phiếu hủy CŨ còn sót dữ liệu: admin thấy dải đỏ ở đầu tab Báo cáo + nút **"Xoá hẳn dữ liệu phiếu hủy"** (`giaoDichConSotCuaPhieuDaHuy` trong `lib/phieuHuy.ts`). `giaoDichConHieuLuc` vẫn giữ làm lớp chặn phụ.
  - **Việc anh cần làm**: vào Báo cáo bằng tài khoản admin, nếu có dải đỏ thì bấm nút để dọn dữ liệu phiếu hủy cũ.
- Sửa nhóm B:
  - B8: tồn bồn ở Dashboard Kế toán = lần kiểm mới nhất của MỖI bồn, bỏ bản bị trả lại (`kiemKeBonMoiNhat` trong `lib/loBia.ts`).
  - B9: ô "Keg/Thùng" kiểm kê = số keg 20,6 L (keg lẻ làm tròn lên, theo từng mặt hàng) + số thùng 24 lon (`demKegThungKiemKe`); hiện "X Keg · Y Thùng". Danh sách bản ghi cũ tính lại từ từng dòng, không đọc `totalKegs` đã lưu sai.
  - B10: kiểm kê kho tổng so với tồn sổ TÍNH ĐẾN NGÀY KIỂM, mọi mặt hàng — không theo bộ lọc của tab Sổ NXT (`tonSoDenNgay` truyền vào `KiemKeKegLitSection`).
  - B11: quét phiếu AI khớp khắt khe — đủ chữ riêng của tên bia + đúng dạng keg/lon (`lib/khopPhieuQuet.ts`, có test riêng). Không khớp được thì người kho tự tích.
  - B12: nạp lại tệp BBGN trả lại tồn tạm phần dòng cũ sắp ghi đè / xoá → hết báo "vượt tồn" giả; bỏ chữ "VUOT_DINH_MUC" trong thông báo.
  - Lint, test, build sạch. Chưa kiểm trên giao diện thật (khoá PIN). Còn nhóm C.
- Anh Khoa chỉnh lại quy định B8, B9 (19/11/2026) — **thay thế** cách sửa B8, B9 ở trên:
  - **B8 — Kiểm kê bồn chốt theo THÁNG, tháng nào dứt điểm tháng đó**, không cộng dồn, không mượn số tháng trước. Dashboard Kế toán có ô **"Tháng chốt"** (mặc định tháng hiện tại); thẻ Tồn kho + Bồn chỉ cộng bồn đã chốt trong tháng đó, tháng chưa kiểm hiện "chưa kiểm". Cùng bồn kiểm 2 lần trong tháng lấy lần sau; bản bị trả lại không tính (`kiemKeBonCuaThang` trong `lib/loBia.ts`).
  - **B9 — Kiểm bia riêng, kiểm keg riêng, KHÔNG quy đổi.** Form kiểm kê Keg & Lít có ô **"Số keg đếm thực tế"** nhập tay; `totalKegs` = số keg đếm tay. Bỏ hẳn cách suy keg/thùng từ số lít. Bản kiểm kê cũ lưu "keg" = tổng số lon (lỗi cũ) thì hiện "— Keg".
  - **Quy đổi lít ↔ keg CHỈ dùng khi kho tổng GIAO bia** cho đơn vị: để biết đã giao bao nhiêu lít, bao nhiêu keg (báo cáo keg giao ĐVTV, hao chuẩn 0,6 L/keg).
  - **Việc tiếp theo anh muốn**: mục **Thu hồi keg** ở phân hệ Kho tổng + **đánh giá thời gian thu hồi keg** (keg giao đi bao lâu thì về). Chưa làm.
- **Ký duyệt = chốt kiểm kê tháng** (quy định anh Khoa 19/11/2026):
  - **Kho tổng** (Kiểm kê Keg & Lít): **KẾ TOÁN** (và admin) ký duyệt. **Xưởng** (Keg & Lít + bồn FST/BBT): **GIÁM SÁT XƯỞNG** (`QUAN_LY_XUONG`, và admin) ký duyệt. Kế toán mở được panel Quản lý xưởng nhưng không còn nút duyệt kiểm kê xưởng.
  - Nút "Ký duyệt & chốt tháng" hỏi xác nhận; tháng đó đã có bản chốt thì báo "sẽ THAY làm bản chốt". Bản đã duyệt hiện "✍ Đã ký duyệt · tên · giờ" + "📌 CHỐT KIỂM KÊ THÁNG MM/yyyy". Mỗi nơi mỗi tháng một bản chốt — bản duyệt SAU thay (`banChotThangKiemKe` trong `lib/loBia.ts`).
  - Tồn bồn tháng ở Dashboard Kế toán chỉ tính bản **đã được giám sát xưởng ký duyệt** (`kiemKeBonCuaThang`), hiện thêm số bản chờ ký duyệt (`soBonChoDuyet`); tháng chưa có bản duyệt hiện "chưa chốt".
  - Luật Firestore hiện cho OWNER / KE_TOAN / QUAN_LY_XUONG cùng duyệt mọi kiểm kê — UI đã chặn đúng người, còn siết luật theo nơi kiểm thì làm cùng nhóm C.
- **Gỡ hẳn OCR / AI quét phiếu** (anh Khoa 19/11/2026: nay chụp ảnh HIỆN TRƯỜNG, không chụp giấy) — B11 bỏ luôn:
  - Xoá `api/gemini/scan-invoice.ts`, route Gemini trong `server.ts`, `requireUser` + `AI_ALLOWED_EMAILS` trong `api/_auth.ts`, nút "Quét bằng Tin" + `handleScanInvoice` + `scannedInvoiceDate` trong `App.tsx` (ngày nhận nay là ngày của dòng đơn), `lib/khopPhieuQuet.ts` + test, gói `@google/genai`, biến `GEMINI_API_KEY` trong `vite.config.ts` / `.env.example` / README.
  - Khung xác nhận đơn đi đường còn 2 nút ảnh: Chụp thêm, Chọn từ máy (vẫn bắt buộc có ảnh).
  - **Việc anh làm**: có thể xoá biến `GEMINI_API_KEY`, `AI_ALLOWED_EMAILS` trên Vercel (không còn dùng).
- B10 — anh đã chốt thiết kế, xem dòng dưới.
- **B10 làm lại — 2 loại kiểm kê, CHỈ Kho tổng** (anh Khoa chốt 19/11/2026):
  - **Chốt tháng (đối chiếu tồn app)**: cột Tồn app = tồn đến ngày chốt; kho đếm **keg đầy** (× 20,6 L) / **thùng** (× 24 lon) + phần **lẻ**, chụp ảnh hiện trạng toàn bộ keg & thùng; mỗi dòng báo "✓ Khớp" hoặc "Lệch ±x". Kế toán ký duyệt = chốt tháng.
  - **Đột xuất (đếm mù)**: chỉ **kế toán** (và admin) tạo; không hiện tồn app khi đếm; lưu xong danh sách mới hiện lệch so với tồn app; không có nút ký duyệt, **không thay bản chốt tháng**.
  - Đánh dấu loại bằng tiền tố `shiftOrPeriod` ("CHỐT THÁNG · " / "ĐỘT XUẤT · ") — không thêm trường, không sửa luật. Mỗi dòng lưu thêm `kienDem` (keg/thùng) và `leDem` (lẻ). Hàm `soLuongTuKien`, `soKegCuaDong`, `laKiemKeDotXuat` trong `lib/loBia.ts`. Kho tổng không còn ô "Số keg đếm thực tế" (keg suy từ kiện đếm); Xưởng vẫn giữ.
  - **Xưởng chú trọng kiểm kê bồn**: ảnh bắt buộc đổi theo loại bồn — **FST: ảnh bảng hệ thống theo dõi trên bồn nấu**; **BBT: ảnh chụp rõ bia trong bồn**. Giám sát xưởng ký duyệt = chốt tháng (đã làm trước).
  - Chưa thử trên giao diện thật (khoá PIN). Còn: nhóm C; mục Thu hồi keg + đánh giá thời gian thu hồi.


### 20/11/2026 (Claude Code)
- `b529c5a` — Luật Rào xưởng (danh_gia_sx / kiem_ke_bon / kiem_ke_keg): bản `8a6e798` vượt ngưỡng 1.000 phép tính, mọi lần SỬA bị từ chối. Tra vai trò một lần (`coQuyenRaoXuong`), quyền giữ nguyên. Thử 53/53 ca bằng Rules test API, **đã đẩy lên af5bc7f8** (khớp repo).
- Kiểm kê Kho tổng: lít lẻ nằm trong 1 keg vơi riêng → 20 keg đầy + 10,9 L = **21 keg**. Dòng mặt hàng hiện "= 21 keg (20 đầy + 1 keg vơi 10,9 L)", danh sách đã lưu cũng vậy. Ô lẻ ≥ 20,6 L (hoặc ≥ 24 lon) là đếm nhầm → báo đỏ, chặn lưu (`leDuMotKien` trong `lib/loBia.ts`). Tổng "Keg đếm" vốn đã tính đúng (`soKegCuaDong`).
- Sổ NXT Kho tổng: bỏ nút "Xuất kho FIFO" (xuất kho vốn tự trừ FIFO theo lô — lít & keg — khi lưu phiếu). Thanh lọc dựng lại: chọn nhanh kỳ **Tháng này / Tháng trước / Năm nay / Toàn bộ** + ô Từ–Đến gọn (w-40) + tìm mặt hàng, nằm dưới tiêu đề. Mặc định vẫn Toàn bộ. Bỏ prop `canExport`, `onDiToiXuatKho`.
- **Chữ ký điện tử + bỏ phiếu giấy** (anh Khoa chọn 20/11/2026: 3 ô ký, bỏ hẳn in giấy, nhập PIN mỗi lần ký):
  - Chữ ký mẫu vẽ tay bắt buộc lần đầu vào app (`chu_ky_mau`, id `${uid}_${yyyyMMddHHmmss}`, bất biến). Đổi ở Cài đặt = thêm mẫu mới. `src/components/ChuKy.tsx` (khung vẽ, `HopKy` nhập PIN), `src/lib/chuKy.ts` (băm SHA-256 nội dung phiếu: mã + ngày + mặt hàng × số lượng, KHÔNG gồm mã lô).
  - Phiếu nhập: người nhập ký trình lúc lưu (nhập trực tiếp cũng vậy, tạo phiếu `cho_ql_xuong`) → QL xưởng Rào 1 → Kho tổng Rào 2. Ký sau chặn nếu nội dung đã đổi sau chữ ký trước, và chặn một người ký 2 ô. Bỏ `handleMarkSlipPrinted`, `handleUploadSignedSlip`, nút Chụp/Tải ảnh ký. Phiếu giấy cũ giữ ảnh; không cho gỡ ảnh ký cuối của phiếu giấy.
  - Luật: `chu_ky_mau` chỉ tạo cho chính mình; chữ ký MỚI trên phiếu phải đủ `chuKyId`/`bamNoiDung`/`xacThuc` và là của chính người ghi (mọi vai trò). Viết lại luật phiếu: tra vai trò một lần (`quyenTaoPhieu`/`quyenSuaPhieu`), chỉ kiểm trường đổi (`phieuHopLe`) — bản trước VƯỢT ngưỡng 1.000 phép tính ở mọi lần tạo phiếu (chưa ai dính vì chưa phiếu nào tạo qua luồng xưởng). Không tạo mới phiếu `draft`/`printed`. Thử 31/31 + 53/53 ca (scratchpad `thu_luat_chuky.py`, `thu_luat_xuong.py`).
  - Kế hoạch SX: lưới đủ mã bia + file mẫu + nạp Excel (`src/lib/keHoachSX.ts`, id `kh-${ngày}-${mã}`); sản lượng 0 = bỏ dòng.
  - **Code và luật phải lên CÙNG LÚC**: code mới mà luật cũ thì màn đăng ký chữ ký (không đóng được) không lưu được → kẹt cả app.
- **Chữ ký vào biên bản kiểm kê + ký nháy phiếu nhập** (anh Khoa 20/11/2026):
  - Kiểm kê Keg & Lít (Xưởng, Kho tổng) và kiểm kê bồn: người kiểm ký lúc lưu (`nguoiLapSig`), người ký duyệt ký lúc duyệt (`duyetSig`, + PIN). Trả lại thì gỡ `duyetSig`. Chặn ký duyệt khi số đã đổi sau chữ ký người kiểm, hoặc người duyệt chính là người kiểm. Đột xuất chỉ có ô người kiểm. Băm nội dung: `noiDungKiemKeKeg` / `noiDungKiemKeBon` (`lib/chuKy.ts`). Khối ký `KhoiKyBienBan` đọc mẫu qua context `NguonChuKyMau`.
  - Ký nháy (`nhaySig`, chỉ admin): nút "Ký nháy xác nhận số" ở Quản lý xưởng (phiếu chờ Rào 1); giám sát xưởng thấy "✓ … đã ký nháy". BM-SKB-01 in ký nháy dưới ô Quản lý xưởng. Số đổi sau ký nháy → Rào 1 bị chặn. Trả lại / trình lại thì gỡ ký nháy.
  - Luật: `nhaySig` chỉ OWNER đặt (ai cũng gỡ được khi trả lại). Kiểm kê thêm `nguoiLapSig`/`duyetSig`; lần SỬA kiểm kê nay chỉ kiểm trường đổi (`duyetDoiHopLe`, `sotChungDoiHopLe`) — thêm chữ ký vào bản kiểm cũ là vượt ngưỡng 1.000. Thử 49/49 + 53/53 ca.
- Giao diện (20/11/2026): khung Hồ sơ cá nhân bị MỜ vì nằm trong `#app` mà `#app` phủ `blur` khi khung mở → bỏ blur lúc khung mở; khung phủ kín màn hình điện thoại, cuộn bên trong; thẻ chữ ký xếp dọc, chữ ký to. Khung "Xác nhận cả phiếu giao hàng": khối ẢNH MINH CHỨNG chuyển lên đầu (trước danh sách mặt hàng) để điện thoại khỏi cuộn tận đáy.
- Tab "Tồn đầu kỳ & Nạp Excel" (Xưởng → Kiểm kê): CHỈ admin thấy (`renderTonDauVaNapLe` gác `isOwner`). Admin nạp tồn đầu lúc đưa kho vào dùng; bộ phận thao tác theo luồng của mình. Luật Firestore CHƯA siết (kế toán / nhập kho vẫn ghi được dòng OPENING nếu gọi thẳng) — chờ anh quyết.
- **Xem như vai trò** (admin, 20/11/2026): ô chọn trên thanh đầu trang, chỉ tài khoản OWNER thật thấy. Đổi `vaiTroXem` → `quyen`, `isOwner`, menu, nút theo vai trò chọn; `userRole` (thật) vẫn dùng cho tải dữ liệu và luật máy chủ — lưu/xoá vẫn theo quyền admin. Dải vàng nhắc + nút "Về admin". Một tài khoản không ký được 2 ô cùng phiếu → thử trọn luồng ký cần tài khoản thật.
- Kế hoạch SX bỏ MÃ LÔ (lưới, file mẫu, đọc file): kế hoạch chỉ bia nào, bao nhiêu; mã lô chỉ có khi chiết thực tế (anh Khoa 20/11/2026).
- **Cân đối keg + sổ keg** (anh Khoa duyệt công thức 20/11/2026): Kho tổng → Thu hồi keg → "Cân đối keg & keg rỗng". Keg rỗng = Tổng sở hữu (tồn đầu + mua thêm − hỏng/mất) − keg có bia Kho tổng (kiểm kê chốt đã duyệt gần nhất) − Xưởng (kiểm kê chốt) − đang chuyển (phiếu chờ Rào 2) − xuất đi đường − đang ở ĐVTV (tồn đầu ĐVTV + giao − thu về, tới ngày cân đối). Trả bia nhà máy không tính. `src/lib/soKeg.ts` (+ test), `CanDoiKegSection.tsx`, bảng `so_keg` (ghi: admin/kế toán; xoá: admin; không sửa).
- **Nhân viên xưởng = nhân viên nhập kho**: `SAN_XUAT` và mã cũ `NHAP_KHO` cùng quyền (lập phiếu, ghi nhập, ký nhận Rào 2, xem ảnh). Ô chọn vai trò ẩn mã cũ (`vaiTroDeChon`). Luật `duyetKhoTongR` nhận cả hai. Tách nhiệm theo tài khoản: người trình không tự ký Rào 2. Tài khoản cuối cùng mang `NHAP_KHO` đã đổi sang `SAN_XUAT` (anh Khoa duyệt 21/11/2026, chỉ sửa trường `role`); prod không còn ai mang mã cũ.
- Hoá đơn / công nợ, thẻ "Chưa xuất hóa đơn": bỏ khung "Chi tiết số liệu · bảng giá · xem trước tệp" (thống kê theo đơn vị, bảng đơn giá tĩnh, xem trước 18 cột, tóm tắt chứng từ, nút tải trùng) — bảng đơn ngay trên đã đủ. Ô **Ngày chứng từ**, **Tiêu đề chứng từ**, **mã cố định** của tệp TEMPLATE chuyển lên ngay dưới nút "Tải tệp TEMPLATE" (trước giấu trong khung nên dễ tải với ngày mặc định). Khung "Số liệu theo đợt" giữ nguyên.

### 21/11/2026 (Claude Code)
- **Tải ảnh theo hóa đơn** (Bảng Chốt, thẻ Đã xuất hóa đơn): cột **Ảnh** mỗi tờ + nút **"Tải ảnh (N)"** cho cả phần đang lọc (ZIP, mỗi hóa đơn một thư mục). Chỉ kế toán, DNC, admin. Nối ảnh theo ĐÚNG giao dịch gộp vào tờ (`DongCongNo.nguon` → mã chuyến → ảnh XUẤT), không dò theo ngày (`src/anh/anhHoaDon.ts`). Tên: `<số HĐ>_<đơn vị>` (`#`→`-`): 1 tấm `.jpg`, nhiều tấm `.zip` bên trong `_01, _02…`. Tải qua trung chuyển app, hỏng thì thẳng Cloudinary (`src/anh/taiBoAnh.ts`); tấm hỏng được báo tên.
  - Thử trên dữ liệu thật: 47 hóa đơn, 46 có ảnh (298 ảnh); C26TKB#00000269 SPA (12.10–14.10) không có ảnh. 29 ảnh xuất ngoài hóa đơn đều là đơn 14–17/11 chưa xuất hóa đơn. Tải thật qua Vercel tờ BNC #253: 57/57 JPEG đúng trong ZIP.
- **Bỏ Thư viện ảnh** (anh Khoa: hết tác dụng): xoá `ThuVienAnh.tsx`, `ChonNhieuDonVi.tsx`, `thuVien.ts`, menu "Thư viện ảnh", hàm xoá ảnh lẻ của admin. Mất theo: nút **SOÁT ẢNH / Kiểm luồng** (chẩn đoán máy kế toán — nay ảnh đã qua trung chuyển). Ảnh vẫn xem ở từng phiếu / biên bản.
- **Chữ ký điện tử chỉ cho người ký**: `VAI_TRO_CAN_CHU_KY` (`lib/quyen.ts`) = admin, kế toán, giám sát xưởng, nhân viên xưởng · nhập kho, xuất kho. DNC / chờ duyệt không bị bắt đăng ký, không thấy thẻ chữ ký ở Hồ sơ. Theo vai trò THẬT của tài khoản (không theo "Xem như").
- Tra cứu hóa đơn đã xuất: ô Từ–Đến ngày mặc định **tháng hiện tại** (01 → ngày cuối tháng, giờ VN), không mở toàn bộ; nút "Tất cả" vẫn xoá lọc (`thangHienTai` trong `TraCuuHoaDon.tsx`).
- **Hóa đơn thay thế** (anh Khoa 21/11/2026, thay cách "điều chỉnh vào lượt hóa đơn kế tiếp"): Đã xuất hóa đơn → nút **"Thay thế"** ở tờ sai (kế toán, admin). Tích **chuyến** ghi nhầm đơn vị (nếu có) → chọn đơn vị đúng → nhập số + ngày HĐ thay thế + lý do.
  - Chuyến chuyển bằng cặp −SL/+SL CÙNG NGÀY GIAO GỐC (rơi đúng đợt của tờ sai), mang `dieuChinh.chungTuGoc` (mã chuyến) + `hoaDonBiThayThe`. Tồn kho không đổi. Ảnh chuyến đi theo sang tờ của đơn vị đúng, gỡ khỏi tờ đơn vị nhầm (`anhCuaHoaDon`).
  - Tờ cũ chụp lại thành tài liệu riêng `hoa_don/<khoá>-bt-<băm số>` có `biThayTheBoi` + `banChup` (dòng hàng lúc thay thế); tờ mới mang `thayTheCho[]`. Đơn vị đúng đợt đó đã có hóa đơn → thay thế luôn (bắt buộc số); chưa có → số tùy chọn (trống = về Chưa xuất). Tờ gốc hết hàng → tờ của đơn vị đúng là tờ thay thế, khoá cũ để trống số. Không có chuyến nào → chỉ cấp số mới.
  - Tra cứu: tờ bị thay thế tô đỏ, gạch số, ô ảnh ghi "Hóa đơn bị thay thế bởi …", không vào tổng / tệp Chốt / công nợ (App lọc `biThayTheBoi` trước khi đưa DebtExport). Tờ thay thế ghi "Thay thế cho …", tên tệp ảnh thêm `_thay-the-<số cũ>`. Ô lọc Mọi / Thay thế / Bị thay thế; tìm theo số cũ ra cả tờ mới.
  - Bảng Chốt bỏ nhóm cộng lại bằng 0 (`dungBangCongNo`). Form điều chỉnh cũ không ghi mới được, chỉ còn xem lần 14.10 (BNC → SPA 120 lon).
  - `src/lib/hoaDonThayThe.ts` (+ test 43 ca, đi trọn vòng ghi → tra cứu), `src/components/LapHoaDonThayThe.tsx`. Không đổi luật Firestore. Chưa bấm thử trên app thật (khoá PIN); đã dựng SSR bảng tra cứu.
- **Hóa đơn thay thế sửa được MỌI trường** (anh Khoa 21/11/2026: sai không chỉ đơn vị mà cả số lượng): khung thay thế liệt kê từng chuyến với nội dung HIỆN TẠI; mỗi chuyến sửa được **đơn vị nhận, mặt hàng, số lượng**, thêm / bỏ dòng, nút trả về như cũ. Đơn giá theo bảng giá chung, không sửa theo tờ.
  - App ghi phần CHÊNH (mới − cũ theo chuyến × đơn vị × mặt hàng) thành dòng xuất kho điều chỉnh, nhóm `tt-<băm số cũ>`, cùng ngày giao gốc. Đổi đơn vị → tồn kho không đổi; đổi số lượng / mặt hàng → **tồn kho đổi theo** (xuất kho trước đó sai y như tờ hóa đơn), khung báo "Xuất kho tăng/giảm …".
  - Chuyến dựng lại theo `chungTuGoc` (cộng cả điều chỉnh), nên mở lại tờ thay thế thấy nội dung đã sửa. Ảnh: lấy ảnh mọi chuyến còn số lượng ≠ 0 trong tờ — chuyến dời hết sang đơn vị khác thì ảnh sang theo; sửa số lượng cùng đơn vị thì ảnh ở lại.
  - Chặn: số lượng ≤ 0, thiếu mặt hàng, mặt hàng lặp trong chuyến, bỏ hết hàng (đó là HỦY, không phải thay thế). Nhiều đơn vị nhận cùng lúc được, mỗi đơn vị một ô số. Test 57 ca.

### 23/11/2026 (Claude Code)
- **Danh bạ nhân viên** — kéo nguyên cách làm của app Kiểm kê (Cost-master-sigma, bản 1611-05…11). Menu "Danh bạ" (nhóm Tư liệu & Hệ thống) cho mọi vai.
  - Nguồn: danh bạ MySun, CHỈ địa điểm "Vp Bà Nà" (~838 người, kèm sơ đồ quản lý). Agent `D:\coder\Cost-master-sigma\agent-mysun\danh_ba_mysun.py` (Chủ nhật 17h, Task Scheduler) — cùng một lần kéo, ghi thêm vào Firestore BCSX qua `ghi_bcsx.py` (cùng thư mục) bằng phiên **Firebase CLI trên máy anh Khoa** (anh chọn; Vercel không giữ khoá nào). Hết phiên thì nhật ký agent báo "chạy `firebase login --reauth`". Bản gốc agent: `danh_ba_mysun.py.bak-2311`.
  - Bảng `nhan_su` (id = mã NV): ho_ten, email_cty, sdt, bo_phan, chuc_danh, cap_do, dang_lam, quan_ly[], so_cap_duoi, nguon (mysun|app), cap_nhat_luc. **Gắn tài khoản nằm trên hồ sơ** (`uid`, `emailTaiKhoan`, `coTaiKhoan`) — không đụng bảng `users`. Agent không ghi đè trường gắn; kéo < 70% số đang làm thì không đánh dấu nghỉ.
  - Tự gắn (agent mỗi lần chạy + app khi admin mở Danh bạ, 1 lần/phiên): email trùng email công ty, hoặc họ tên trùng ĐÚNG CẢ DẤU với đúng 1 người đang làm; bỏ chờ duyệt, bỏ nhân viên đã gắn tài khoản khác.
  - Màn: thẻ nhân viên (avatar chữ cái), tìm bỏ dấu, lọc (admin) Có/Chưa tài khoản/Đã nghỉ; khung hồ sơ kiểu MySun + Sơ đồ vị trí; "Hồ sơ của tôi". Admin: khung "Tài khoản chưa gắn" nhóm theo vai trò, nói rõ vì sao chưa gắn + nút chọn; khai tay hồ sơ ngoài MySun (`NB-…`, quản lý trực tiếp = admin, admin phải đã gắn danh bạ).
  - Luật `nhan_su`: admin đọc hết; người đã duyệt chỉ đọc `coTaiKhoan == true`; admin tạo/xoá chỉ hồ sơ khai tay; hồ sơ MySun admin chỉ đổi trường gắn. Thử 17/17 ca.
  - `src/lib/danhBa.ts` (+ test 19 ca), `src/components/DanhBa.tsx`; agent thử giả không mạng 8/8 (scratchpad `thu_ghi_bcsx.py`).
  - **Chạy thật 23/11/2026 11:44** (anh Khoa cho phép): luật `nhan_su` đã đẩy lên af5bc7f8; agent ghi 838 người vào BCSX, app Kiểm kê vẫn nhận bình thường. Tự gắn 0 — cả 8 tài khoản BCSX đăng nhập **Gmail**, tên Google để "Tên Họ Đệm". Thêm luật **tên đảo thứ tự** ("Tùng Nông Văn" = Nông Văn Tùng, vẫn đúng dấu + đúng 1 người) ở app và agent → gắn được 2 (SKB); tên thiếu đệm ("Thu Lê") thì gợi ý người có đủ các chữ để admin bấm. Kế toán không có trên MySun Vp Bà Nà → admin khai tay. App tự gắn khi admin mở Danh bạ.
- **Chữ ký điện tử mang danh tính danh bạ** (anh Khoa 23/11/2026; việc gắn tài khoản anh tự làm tay ở Danh bạ):
  - `ChuKyDienTu` thêm `maNv` (mã CBNV) + `emailCty` (email MySun); `name` = họ tên theo danh bạ. App tải hồ sơ của mình (`hoSoDanhBa`, truy vấn `coTaiKhoan == true` + `uid`).
  - `xinKy` CHẶN ký khi tài khoản chưa gắn danh bạ ("nhờ admin gắn ở mục Danh bạ") — áp cho mọi chỗ ký (phiếu nhập 3 ô + ký nháy, biên bản kiểm kê keg/bồn). Ô chữ ký (phiếu, BM-SKB-01, biên bản) hiện "Mã NV … · email".
  - Danh bạ: khung "Tài khoản chưa gắn" nay gồm cả admin (admin cũng ký).
  - Luật `chuKyMoiHopLe` nhận thêm 2 khoá tuỳ chọn, kiểm bằng `size()` (bản `is string` làm ca "trình lại phiếu bị trả" vượt ngưỡng 1.000). Thử 21/21 + 59/59 + 53/53, **đã đẩy luật TRƯỚC code** (code mới + luật cũ = mọi lần ký bị từ chối).
  - **Việc anh làm**: gắn mọi tài khoản cần ký (admin, kế toán, giám sát xưởng, SX/nhập kho, xuất kho) ở Danh bạ — chưa gắn thì người đó không ký được.
  - Admin nhận diện theo email cố định; hồ sơ admin trong bảng `users` ghi `PENDING` (tên "Huỳnh Đăng Khoa" chờ duyệt CHÍNH LÀ admin — đừng xoá) → khung "Tài khoản chưa gắn" không hiện admin, admin không gắn được mình (và khai tay bị chặn vì admin chưa gắn). Sửa: Danh bạ tự thêm tài khoản admin đang đăng nhập vào danh sách. Hồ sơ anh Khoa trên danh bạ: mã 00028874 (Nhân viên Kế toán).
  - Đã gắn thẳng tài khoản admin → hồ sơ 00028874 (anh Khoa cho phép). Danh bạ coi tài khoản admin đang đăng nhập là OWNER dù `users` ghi gì. Lưới thẻ mặc định chỉ hiện người CÓ tài khoản app; gõ tìm thì tìm cả 838 người.
  - Hồ sơ cá nhân hiện thông tin danh bạ đã gắn (mã NV, cấp, chức danh, SĐT, bộ phận, email MySun, quản lý trực tiếp); vai trò app đổi nhãn "Vai trò trong app". Dưới MỌI chữ ký (phiếu nhập, ký nháy, biên bản kiểm kê) ghi rõ "Mã NV: …" và "Ký lúc: HH:mm:ss · dd/MM/yyyy" (`gioKy` trong `lib/chuKy.ts`).

### 25/11/2026 (Claude Code)
- **Lỗi "mất" hóa đơn chờ điền số** (anh Khoa thấy bảng "Chờ điền số" trống dù đợt 18–20/11 FV/NVT/BNC đã kết xuất 22/11 chưa có số, cùng BNC 14–15/11): danh sách đợt khai lưu ở **localStorage từng máy**; máy admin khai một đợt 15.10–21.11, máy kế toán khai 18–20 → khoá hóa đơn `hd-<băm tu|den|maBp>` lệch, bảng trống; thẻ Chưa xuất ở máy admin coi chuyến đã xuất là CHƯA (nguy cơ xuất trùng). Sửa: `dotHieuLuc` (`lib/hoaDon.ts`, test 6 ca) — đợt của hóa đơn đã kết xuất / có số là CỐ ĐỊNH, đợt khai chỉ phủ phần ngày còn lại; DebtExport tính bảng theo `dotTinh` (đợt cố định trong khoảng đang khai; thẻ Đã xuất thêm mọi tờ chờ số). Số hóa đơn trong app hở 302, 308–310 → nhiều khả năng là 4 tờ chờ số; anh điền.
- **Rà soát hạn mức & kho ảnh** (danh sách anh Khoa dán 26/11/2026):
  - Firestore bật `persistentLocalCache` + `persistentMultipleTabManager` (`src/firebase.ts`): F5 đọc từ IndexedDB, nghe lại trong 30 phút chỉ tính tài liệu đổi. Bộ đếm lượt gọi vốn bỏ `fromCache`.
  - `/api/anh/xoa` chiều `vuaTai` chặn tài khoản chờ duyệt / chưa có vai trò (`laNguoiDaDuyet` trong `api/_auth.ts`; chủ sở hữu gốc theo email được qua dù `users` ghi PENDING) — mục C15 cũ.
  - Xoá kiểm kê bồn / keg dọn ảnh theo (`xoaKiemKeKemAnh` trong App) — mục C16 cũ ghi "đã sửa" nhưng code chưa có. Bản có ảnh chỉ admin xoá (xoá tệp Cloudinary cần admin); bản không ảnh giữ quyền cũ.
  - `.gitignore` thêm `.claude/` (`.claude/launch.json` đã theo dõi từ trước nên vẫn giữ trong repo).
  - CHƯA làm: chuyển tải ảnh sang **ký trên máy chủ** (preset unsigned `zjtjeyqd` lộ ở client — cần tạo preset signed trên Cloudinary + API ký, anh quyết); hạ ảnh 2000px → 1280px (chờ anh chọn vì ảnh bảng FST cần đọc được số).
- **27/11/2026** Khung "Xác nhận cả phiếu giao hàng" trên điện thoại: đầu khung (nút Chụp thêm / Chọn từ máy) bị thanh tiêu đề che, kéo lên không tới — khung `fixed` nằm trong vùng nội dung có hiệu ứng (transform) nên bám theo vùng đó chứ không theo màn hình. Sửa: `createPortal` gắn khung vào `<body>`, z-[90], cao tối đa `92dvh` (thanh địa chỉ điện thoại không ăn mất đầu khung). 5 khung `fixed` khác trong App chưa chuyển — gặp lỗi tương tự thì làm cùng cách.
- **Hệ báo sự cố** (anh Khoa 27/11/2026: "qua app kiểm kê xem cách làm bot báo cáo sự cố mà học theo"; chọn bot chạy MÁY ANH + chung bot Telegram Kiểm kê):
  - App tự ghi lỗi → `loi_app` (`src/lib/ghiLoi.ts`: nghe `error`/`unhandledrejection` + mọi `handleFirestoreError`; bỏ lỗi mạng, che khoá/JWT, gộp 10 phút, hàng đợi localStorage ≤30). Phép tính dùng chung `src/lib/suCo.ts` (+ test 24 ca): gộp lỗi, mức S1 ≥4 người / S2 ≥2 người (app ít tài khoản nên hạ ngưỡng so Kiểm kê), tái phát theo `khoaNhanDien`.
  - Tab **Sự cố hệ thống** (admin, `SuCoHeThong.tsx`): sự cố đang mở (đánh dấu đã xử lý → hỏi ghi bài học), lỗi 24 giờ, **thông báo bộ phận** (`thong_bao_app` → dải trên đầu app mọi người, tải lúc mở + 10 phút/lần, ✕ ẩn trên máy), sổ tay & bài học (`so_tay`). Đọc bằng getDocs, không nghe liên tục.
  - Bot `agent/canh_bao.py` (Task Scheduler **17h hằng ngày** — anh chỉ cho đặt lịch 17h; phiên Firebase CLI): web mở + đúng bản (mã build trong JS = commit origin/main, lệch >15 phút = S1) · Firestore trả lời · lỗi người dùng từ lượt trước · hạn mức đọc ngày · hóa đơn trùng số (S1) / chờ điền số >3 ngày (S2, chỉ tờ tải sau tờ đầu tiên có số — tháng 9 chưa ghi số vào app) · agent danh bạ >8 ngày (S2). Một tin mở + một tin ✅; tóm tắt ở lượt đầu tiên trong ngày. Telegram: biến người dùng `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (chung bot Kiểm kê, tin gắn [BCSX]). `--thu` = chỉ in.
  - Sổ tay: 21 mục khởi đầu (`agent/so_tay_mau.py`, rút từ nhật ký này) + bài học từ commit `Sua-loi:` → xuất `docs/SO-TAY-SU-CO.md`, bot commit + đẩy đúng tệp đó.
  - Luật: `loi_app` người đã duyệt tạo lỗi của chính mình (khoá giới hạn), admin đọc / đánh dấu; `su_co`, `so_tay` chỉ admin; `thong_bao_app` mọi người đã duyệt đọc, admin ghi. Thử 18/18 (`thu_luat_suco.py`) + các bộ cũ.
  - Lượt thử đầu: đúng như dự đoán ngày 25/11, kế toán đã điền #302, #308–310.
  - Triển khai 27/11/2026 (anh cho phép): luật 4 bảng đã đẩy lên af5bc7f8 TRƯỚC code (`34e2dd7`); bot chạy thật lần đầu 12:04 — thêm 21 mục sổ tay, tự commit `docs/SO-TAY-SU-CO.md`; Task Scheduler **"BCSX - Canh bao 17h"** (pythonw -I agent/canh_bao.py, chỉ chạy khi anh đăng nhập máy). Tóm tắt chỉ đánh dấu đã gửi khi Telegram nhận. **Còn chờ anh**: đặt biến `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (lấy từ GitHub secrets của repo Kiểm kê) bằng `setx` trên máy — chưa có thì bot chỉ ghi nhật ký `agent/nhat_ky_canh_bao.txt`.

### 08/12/2026 (Claude Code)
- Vercel từng tạm khoá (402 `DEPLOYMENT_DISABLED`, 29/11) — gói miễn phí vượt hạn mức; nghi do trung chuyển ảnh `/api/anh/xem` (rewrite ra Cloudinary). Nay đã mở lại. Chưa gỡ trung chuyển — chờ anh xem trang Usage.
- Biến Telegram trên máy anh vẫn là chữ mẫu `<token>` / `<chat id>` → bot chưa nhắn được (nhật ký: "'ascii' codec…").
- **Hóa đơn theo CHUYẾN, chọn chuyến để xuất** (anh Khoa 08/12/2026: "tab chưa xuất hiển thị tất cả các đơn đã ghi nhận mà chưa xuất, anh chọn và xuất"):
  - Lỗi gốc: phiếu PX-261125-10 (NH 1901, 206 L Wings, giao 25/11) lập 06/12 — SAU khi #313 (BNC 23–25/11) đã tải tệp 27/11. App gom hóa đơn theo (khoảng ngày × đơn vị) nên tính luôn 206 L vào #313 → nằm ở "Đã xuất", không bao giờ được xuất hóa đơn.
  - Nay mỗi tờ `hoa_don` mang `chuyen[]` (mã chuyến = `maChuyenHoaDon`: referenceGroupId; dòng điều chỉnh → `chungTuGoc`) ghi lúc tải TEMPLATE. `src/lib/hoaDonTheoChuyen.ts` (+ test 35 ca): `phanBoGiaoDich` (chuyến trong `chuyen` → điều chỉnh theo khoảng → tờ cũ không có `chuyen` theo khoảng), `chuyenChuaXuat` (cờ `nhapSau` khi ngày giao rơi vào khoảng một tờ đã xuất), `lapHoaDonMoi` (mỗi mã BP một tờ; trùng khoá tờ còn hiệu lực → hậu tố `-2`), `dongTheoHoaDon`.
  - Thẻ Chưa xuất: BỎ khai đợt (localStorage) — danh sách mọi chuyến chưa thuộc tờ nào, lọc ngày / đơn vị / "chỉ chuyến nhập sau", tích chọn → bảng tờ sẽ lập → Tải TEMPLATE (hỏi lại nếu có chuyến nhập sau) / file công nợ. Thẻ Đã xuất: mọi tờ chờ số + tờ có số từ tháng trước; "Đưa về chưa xuất" xoá `ngayKetXuat` và `chuyen`. Số gợi ý = số lớn nhất đã ghi + 1.
  - Tra cứu (`nenTraCuu`) dựng dòng theo từng tờ (khoá = id tờ). Hóa đơn thay thế: tờ đơn vị nhận ghi thêm chuyến dời sang.
  - **Ghi bù dữ liệu thật** (71 tờ, chỉ thêm `chuyen`): chuyến của tờ = chuyến trong khoảng × đơn vị, BỎ chuyến có phiếu lập sau lúc tải tệp — chỉ xét tờ tải sau 21/10 (sổ số phiếu đánh bù hàng loạt ngày 21/10 nên giờ lập trước đó vô nghĩa). Kết quả: đúng 1 tờ đổi (#313: 6.777,6 → 6.571,6); Chưa xuất 22 chuyến (206 L Wings + 26–30/11 BNC, Capella, FV). Bản trước khi ghi: scratchpad `cn_truoc_ghi_bu_0812.json`.
  - **Việc anh làm**: ở Chưa xuất chọn chuyến 206 L (dòng đỏ "Nhập sau khi đã xuất C26TKB#00000313") → tải TEMPLATE → xuất hóa đơn bổ sung. Chưa bấm thử trên giao diện thật (khoá PIN).
- **09/12/2026** Thẻ Đã xuất: ẩn tờ không còn dòng hàng (7 tờ tháng 9 kết xuất theo đợt khai cũ, hàng đã ở tờ khác → hiện dòng trống không đơn vị, không tiền). Tờ có chuyến nhập lùi ngày (ngày giao thuộc tờ đã xuất trước) ghi đỏ dưới số: "Gồm đơn nhập sau: 25/11 206 L Wings Dark Lager (sau #313)" (`chuyenBoSungCuaTo`). Kế toán đã lập tờ BNC 25–30/11 ngày 08/12 GỘP 206 L vào cùng các chuyến 26–30/11 (Wings LIT 1.318,4 đã gồm 206).

### 11/12/2026 (Claude Code)
- **Thêm điểm bán BNC + gắn mã kho Plant – SLoc trên app** (anh Khoa: chỉ admin và kế toán): Đơn BNC → thẻ Nội bộ → khung "Điểm bán Nội bộ & mã kho" (dưới nút File điều chuyển). Liệt kê mọi điểm Nội bộ với Plant / SLoc / chữ tiêu đề ĐC / nguồn (Bảng gốc · Khai trên app · Chưa có mã kho); admin, kế toán có nút **Thêm điểm bán mới** (mã `AD0103-<MÃ>`, tên, Plant, SLoc 4 số, chữ tiêu đề) và **Sửa / Gắn mã kho** từng điểm. Chặn trùng mã, trùng tên, trùng cặp Plant–SLoc với điểm khác.
  - Lưu trên chính đơn vị (`partners`: `plant`, `slog`, `vietDC`); mã khai THẮNG bảng gốc `KHO_DIEM_BAN` (`khoCuaDiem`, `khoTuDoiTac` trong `lib/dieuChuyen.ts`). Đơn vị trong code nhận thêm mã kho từ Firestore (App `donVi`). Hai nút đồng bộ / khôi phục danh mục đơn vị nay ghi `merge` để không xoá mã kho đã khai.
  - Luật `partners`: tạo đơn vị `AD0103-*` hoặc ghi / đổi `plant`, `slog`, `vietDC` chỉ admin + kế toán; xuất kho vẫn thêm / sửa đơn vị thường. Thử 11/11 ca (Rules test API), **đã đẩy lên af5bc7f8**. Chưa bấm thử trên giao diện thật (khoá PIN).
- **16/12/2026** Thêm mặt hàng **Bia Light Marzen Lager 20lit/bom** (id `p19`, mã `101` theo anh Khoa, ĐVT Lít, `src/constants.ts`). Giá ước tính 45.000 (giá hóa đơn vẫn theo bảng giá LIT chung). Mã `101` chưa phải mã vật tư SAP 8 số — có mã SAP thì thay để hóa đơn / file điều chuyển khớp.

### 18/12/2026 (Claude Code)
- **Kế toán xoá được đơn đi đường** (anh Khoa): nút thùng rác ở thẻ / bảng đơn đi đường hiện cho admin + kế toán (`duocXoaDonDiDuong` trong App). Kế toán chỉ xoá được đơn MỌI dòng còn `in_transit` và KHÔNG có ảnh / dòng hao hụt đi kèm — có thì báo nhờ admin (xoá ảnh Cloudinary vẫn chỉ admin). Thực tế 59 chuyến đang đi đường không chuyến nào có ảnh. Sau khi xoá vẫn hỏi hủy số phiếu mồ côi như cũ.
  - Luật `transactions` delete thêm: `isAccountant() && status == 'in_transit'`; dòng đã giao vẫn chỉ admin. Thử 7/7 ca, **đã đẩy lên af5bc7f8 trước code**.
- **18/12/2026** Nạp Excel xuất kho (sheet "T Kho" / bảng rút gọn) bỏ qua mã tạm `101` (Bia Light Marzen Lager): bộ đọc chỉ nhận mã ≥ 6 chữ số. Nay mã ngắn vẫn nhận nếu đúng mã một mặt hàng trong danh mục (`laMaVatTu` trong `lib/tkhoXuat.ts`, cả phần xuất lẫn phần nhập / tồn đầu). Test thêm 6 ca. Các tệp đã nạp trước đó thiếu dòng Marzen → nạp lại tệp (khoá theo nội dung, không nhân đôi dòng cũ).
- **18/12/2026** Mất dòng hàng của 13 phiếu xuất 06–08/12 đã xác nhận (ảnh còn, sổ số phiếu vẫn "hiệu lực", thẻ Chưa xuất không hiện) + một phần PX-261207-04 Serena, PX-261210-10 HOLIDAY. Nguyên nhân: nạp lại tệp BBGN bằng tài khoản admin chiều 18/12, bước "dòng của lần nạp trước KHÔNG CÒN trong tệp" xét theo CẢ khoảng ngày × mọi đơn vị có trong tệp, gồm cả dòng đã giao — tệp lần đó thiếu cột các phiếu ấy nên chúng bị xoá khi bấm OK. Sửa: `tachDongLech` (`lib/bbgn.ts`) — dòng `completed` hoặc có ảnh KHÔNG BAO GIỜ bị nạp lại xoá, chỉ báo ra kèm danh sách đơn; hộp hỏi xoá liệt kê ngày + đơn vị. Không có PITR nên không khôi phục từ Firestore được — **cần nạp lại tệp có đủ cột rồi gắn lại ảnh cũ** (ảnh mang mã chuyến cũ).
- **18/12/2026** Đơn NH 1901 ngày 06/12 (4 dòng, 494,4 L, có ảnh) bị ẩn khắp app: phiếu PX-261206-01 đã HỦY lúc xoá chứng từ, nạp lại tệp sinh ĐÚNG mã chuyến cũ (`multi-` + băm ngày|đơn vị|cột) → sổ không cấp số mới, `boGiaoDichPhieuDaHuy` bỏ dòng. Sửa: `maChuyenTranhHuy` (`lib/phieuHuy.ts`) — mã của phiếu đã hủy thì lấy mã `…|lai1`. Dữ liệu thật: chỉ đúng chuyến này dính; chuyển sang mã mới + cấp số cần anh cho phép.
- **18/12/2026** Đối chiếu tệp "BBGN Beer 2026 T12" (sheet "chốt", 01–15/12) với app: 302 cặp ngày × điểm bán × bia, lệch 3 chỗ: 1901 06/12 bị ẩn (phiếu hủy, xem trên), Lễ Hội Bia 07/12 chuyến 1 thiếu Lunar 41,2 + Eclipse 61,8, Lễ Hội Bia 10/12 chuyến 1 thiếu Golden Bridge 61,8. Nguyên nhân 2 chỗ sau: mã dòng BBGN đánh theo THỨ TỰ (`-l0`, `-l1`) — nạp lại tệp chỉ có chuyến 2 thì nó đè lên dòng đã xác nhận của chuyến 1, dòng `-l1` bị xoá không hỏi. Sửa: `ganKhoaBbgn` (`lib/bbgn.ts`) nhận lại mã của dòng đã xác nhận cùng số lượng, không bao giờ đè dòng đã xác nhận khác số; phần dọn "chuyến bớt dòng" cũng không xoá dòng đã xác nhận / có ảnh. Dữ liệu thiếu chờ anh cho phép ghi bù.
- **18/12/2026** Sửa dữ liệu thật theo tệp BBGN T12 (anh Khoa đồng ý): 1901 06/12 chuyển 4 dòng + ảnh sang chuyến `multi-1vfh5gg8jxpum-lai1`, cấp số **PX-261206-08**; ghi bù 3 dòng đã giao Lễ Hội Bia (07/12 Lunar 41,2 + Eclipse 61,8 vào PX-261207-13; 10/12 Golden Bridge 61,8 vào PX-261210-08, mã `-l1-0` cùng gốc dòng chuyến 2); hủy số thừa PX-261207-05. Đối chiếu lại 01–15/12: file = app = 44.518,5, hao 2.110,8 = 2.110,8, không còn dòng bị ẩn. Bản trước khi sửa: scratchpad `sao_truoc_sua_t12.json`. Bảng điểm bán chưa có tên "Holiday KS COVO" (đơn vị HOLIDAY = mã `AC0136`).


### 23/12/2026 (Claude Code)
- **Cải tổ giao diện** (anh Khoa: "hiện tại quá khó để thao tác"; chỉ học cách người dùng thao tác ở app Kiểm kê, KHÔNG chép giao diện):
  - **Việc của tôi** (`ViecCuaToi.tsx`, phép tính ở `lib/viecCuaToi.ts` + test 28 ca) là màn mở đầu tiên: việc đang chờ đúng vai trò của mình, để lâu lên đầu, bấm là tới đúng chỗ làm; kèm tra tồn kho. Chỉ là lối vào, quyền vẫn do `quyen.ts` và luật Firestore.
  - **Khung app** (`KhungApp.tsx`): menu chữ ngắn, bỏ đánh số; điện thoại có thanh nút dưới đáy theo vai trò (`tabChinhCua`). Số báo chỉ hiện cho người có quyền làm việc đó. Tiêu đề màn chỉ nằm ở thanh trên, không lặp trong nội dung.
  - **Duyệt phiếu** (`DuyetPhieu.tsx`, dùng chung Rào 1 và Rào 2): danh sách bên trái, chi tiết bên phải, phiếu cũ trước, xong một phiếu tự sang phiếu kế, nút duyệt luôn nằm dưới. Trả lại chọn lý do có sẵn (`useHoiLyDo`) thay hộp `prompt`.
  - **Xuất kho**: bấm chọn loại bia, thấy tồn ngay trên nút (`ChonMatHang.tsx`) thay ô gõ tên. Ô số lượng (`OSo`, `docSoGo`) nhận cả "12,5" và "12.5"; gõ "1.236" thì báo app đang hiểu là bao nhiêu. Form không còn tự điền sẵn mặt hàng đầu danh mục.
  - **Điện thoại**: Nhật ký phiếu và Chưa xuất hóa đơn thành dạng thẻ, không lướt ngang.
  - **Cài đặt**: duyệt tài khoản lên đầu; các nút xoá xuống cuối. "Dọn sạch" chuyển từ cạnh nút Đăng xuất về cuối trang này.
  - Chữ nhỏ nhất 13px, bỏ chữ in hoa; chế độ tối đảo sáng bậc màu 600–900 (`index.css`) để chữ đỏ / xanh / cam đọc được. **Bề mặt luôn tối phải dùng `text-[#fff]`**, không dùng `text-white` (bị đảo ở chế độ tối).
  - Hiệu ứng vào màn đổi `both` → `backwards`: `both` giữ `transform` làm khung `fixed` bám sai chỗ (bài học 27/11).
  - Kiểm bằng dữ liệu giả trên máy (đủ 15 màn, 375px và 1440px, sáng / tối; bấm thật trả lại phiếu và lưu phiếu xuất). CHƯA bấm trên app thật (khoá PIN); chưa thử bước ký bằng PIN và chụp ảnh. Biểu mẫu BM-SKB-01 trên điện thoại vẫn phải lướt ngang (giữ khổ A4 để in).
- **Tối ưu backend** (phiên khác, `29f6a1c` · `e599117` · `058d574`): luật hủy số phiếu theo người lập, ảnh đi thẳng Cloudinary, đo lượt đọc theo từng bảng, bảng hóa đơn / xưởng chỉ vai trò cần mới nghe.
- **Soát lại backend + PIN do máy chủ kiểm** (anh Khoa: "sửa đi và xong thì check lại 1 lần nữa để không có hở sườn, chỗ mã PIN lấy bài học từ Cost-master"):
  - **PIN**: mã băm rời khỏi `users/{uid}` sang `pin_bi_mat/{uid}` (không ai đọc được, kể cả admin). Thử PIN = giành lượt ở `pin_thu` (tối đa 5, đếm TRƯỚC khi biết đúng sai) rồi mở phiên `users.pinPhien[auth_time]`, máy chủ chỉ nhận khi mã đúng. Phiên 12 giờ, app tự khoá màn trước 5 phút. Ký và đổi PIN cũng đi đường này. Code: `src/lib/pinMayChu.ts`, `src/lib/phienPin.ts`. Tài khoản cũ tự chuyển ở lần nhập đúng PIN đầu tiên.
  - Tải lại trang, tự khoá, đăng xuất đều đóng phiên PIN trên máy chủ (thẻ khác còn mở app thì giữ). Phiên bị đóng từ nơi khác thì máy đó tự khoá màn. Đăng xuất xoá luôn bộ đệm IndexedDB, trừ khi còn lệnh ghi chưa lên máy chủ.
  - **Còn hở, chờ anh Khoa quyết**: (1) ~~"Quên PIN" chỉ cần đăng nhập lại Google~~ — đã thay bằng mã gửi về email, xem 24/12; (2) tải lại trang mà không đăng xuất thì bộ đệm dữ liệu vẫn nằm trong máy (giữ để không tốn lượt đọc Firebase).
  - `/api/anh/xoa` đòi lần đăng nhập đã nhập PIN. Admin đổi PIN của chính mình ở Hồ sơ cá nhân (phải nhập PIN cũ), không tự cấp lại ở danh sách tài khoản.
  - **CỔNG PIN CHO DỮ LIỆU ĐANG TẮT**: `congPinBat()` trong `firestore.rules` trả `false`. Bật thành `true` (rồi đẩy luật) SAU KHI thấy có `pinPhien` thật trên máy chủ, tức bản app mới đã mở được phiên. Bật trước là mọi người bị từ chối dữ liệu. Trong lúc cổng tắt, luật còn nhận lối đặt PIN kiểu cũ cho tài khoản chưa chuyển (`nhanPinKieuCu`); bật cổng là lối này tự hết. Trước khi bật: soát lại vai trò các tài khoản và xem còn ai mang `pinHash` cũ.
  - Luật: phiếu lập biên bản / trình phiếu đủ trường từng vượt trần 1.000 phép tính — các hàm kiểm nay đọc mỗi trường một lần, vai trò quy đổi một lần (`vaiTroR`). Phiếu `-HUY` chỉ người hủy được số gốc mới lập; lúc hủy chỉ đổi được `trangThai`, `huyBoi`.
  - Ảnh: bỏ `Cache-Control` một năm ở `/api/anh/xem` (lỗi 404 cũng bị nhớ một năm); liên kết mở ảnh không còn tốn lượt Vercel.
  - Xoá phiếu nhập do người khác lập bị chặn TRƯỚC khi xoá hàng. Đổi vai trò, mất quyền, khoá PIN, đăng xuất đều dọn sạch dữ liệu trên trang.
  - **Bộ thử luật nằm trong repo**: `agent/thu_luat/pin.py`, `agent/thu_luat/nghiep_vu.py` — chạy trước mọi lần đổi `firestore.rules`.
- **Lột xác giao diện Sun KraftBeer** (phiên khác, `ca0e4f4` · `2e6f5f4`, ghi bù): cột menu luôn tối (than ấm), màn Việc của tôi có dải điều hành 3 ô số, thanh so tồn kho theo lít, chip lọc (Âm kho / Chờ ký / Lít / Lon), chuyển động nhẹ (tắt khi máy đặt "giảm chuyển động").
- **Soát 3 commit từ `058d574`** (hai người soát độc lập: chuẩn code + yêu cầu) và sửa:
  - Màn Việc của tôi nhận `tinhTrang` (`dang-tai` / `thieu` / `du`): dữ liệu chưa về đủ thì KHÔNG nói "xong hết việc", "0 L", "không mã nào âm kho". Bỏ câu "chưa việc nào quá hạn" (chuyến chưa xuất hóa đơn không có mốc quá hạn nên câu đó sai). Mất mạng thì báo số có thể đã cũ.
  - Điện thoại: dải điều hành còn một hàng số, việc đầu tiên hiện ngay không phải cuộn.
  - Việc và số báo bỏ những phiếu chính mình đã ký một ô (`phieuKyDuoc`) — trước đây báo "Nhận hàng" rồi bấm vào bị chặn ký.
  - PIN: hai máy cùng tài khoản nhập cùng lúc thì tự thử lại, không báo nhầm "sai 5 lần".
  - Đăng xuất: chờ ghi xong rồi mới đóng phiên PIN; còn số chưa gửi thì hỏi trước. Tải lại trang mà còn lệnh ghi chờ thì giữ phiên.
  - Gỡ code thừa: `verifyPin`, hiệu ứng `skb-shine` khi rê chuột, đoạn ép màu ô "Xem như".
  - **Còn lại**: khi bật cổng PIN, máy mất mạng quá 12 giờ rồi mới mở lại thì số nhập lúc mất mạng có thể bị từ chối. Bài học "Ảnh chứng từ không hiện" trong sổ tay trên máy chủ vẫn là bản cũ (bot chỉ thêm mục mới, không ghi đè) — admin sửa trong tab Sự cố hệ thống. Nút tạo dữ liệu thử không còn đưa hàng vào tồn vì phiếu thử không có chữ ký.
- **Màn Việc của tôi**: thêm thanh "Độ khỏe tồn kho" chia vạch (`doKhoeTon` trong `lib/viecCuaToi.ts`, làm tròn xuống nên còn mã âm thì không hiện 100%). **Robot trợ lý** (bản thử của Antigravity) anh Khoa bảo BỎ — không đưa vào app; bản thử cất trong `git stash` trên máy anh.
- **Quản lý xưởng: số liệu thành bảng lọc và xuất được** (anh Khoa: "data nên là bố cục lọc và truy xuất được chứ ko phải những dòng ngang ngang"; học cách trình bày số của app Kiểm kê, giữ màu của app này):
  - Thẻ trên cùng: Duyệt phiếu · Số liệu giao bia · Kế hoạch · Đánh giá sản lượng · Kiểm kê (Keg và lít / Bồn) · Chứng từ, ảnh.
  - Bảng dùng chung `BangDuLieu.tsx`, phép tính ở `lib/bangDuLieu.ts` + test 30 ca. Trên xuống: phạm vi lọc có nhãn → dải số theo trạng thái (bấm là lọc) → thẻ bảng + Tải Excel → dòng cộng. Bấm tên cột để xếp, "Xem theo" để gom nhóm, bấm dòng để mở ảnh, chữ ký và nút xử lý. **Số trên màn và tệp Excel luôn tính từ cùng phần đang lọc.** Màn mới cần bảng số thì dùng lại khối này.
  - Ba bảng của xưởng và lịch sử kiểm kê keg (dùng chung cho Xưởng, Kho tổng) ở `SoLieuXuong.tsx`, trạng thái ở `lib/soLieuXuong.ts`. Tồn kiểm kê là số tại một thời điểm nên KHÔNG cộng nhiều tháng; xem tổng bồn theo tháng ở "Xem theo Tháng" (chỉ tính bản đã chốt).
  - Đã xem bằng dữ liệu giả ở 1440, 1024, 375px, sáng và tối, đọc lại tệp Excel. CHƯA bấm trên app thật (khoá PIN). Thẻ Kế hoạch chưa làm lại.

### 24/12/2026 (Claude Code)
- **Một font cho cả app: Inter** (anh Khoa thấy font "cứ bị sao sao", đã xem ảnh so sánh và chốt). Ba nguyên nhân: Plus Jakarta Sans có khoảng trắng quá hẹp nên các từ dính nhau; số ở nhiều màn dùng JetBrains Mono lệch tông với chữ; Sora (tên người ở màn PIN, tiêu đề đăng nhập) KHÔNG có bộ chữ tiếng Việt nên chữ có dấu bị thay font giữa từ. Khai ở `@theme` trong `index.css`; lớp `font-mono` giữ nguyên trong code, nay là Inter với chữ số rộng bằng nhau. Giữ Playfair cho tên app, Galada cho chữ lớn màn đăng nhập. Be Vietnam Pro đã thử, không chọn vì chữ số không rộng bằng nhau.
- **Soát lại bảng số liệu Quản lý xưởng** (hai lượt soát độc lập) và sửa:
  - Bản bị TRẢ LẠI từng ghi người trả lại là "người duyệt" (trường `approvedBy` dùng chung cho cả hai việc) — lấy người duyệt qua `nguoiDuyet`. Chi tiết mỗi bản ghi nay ghi rõ ai nhập, ai duyệt hoặc trả lại, lúc nào.
  - Tổng lít bồn chỉ cộng bản đã chốt; tệp Excel kiểm kê keg có cột "Keg đếm cả bản" và đủ cả bản đếm bằng 0; mở nhóm Tháng / Phiếu giữ nguyên khoảng ngày và từ khoá đang lọc (`locThang`); "Đạt %" để trống khi không có kế hoạch.
  - Keg xưởng giao làm tròn lên theo cả phiếu + mặt hàng, không theo từng lô (khớp Cân đối keg). Biểu mẫu BM-SKB-01 vẫn làm tròn theo từng dòng lô.
  - Phiếu chưa vào kho nằm ngoài kỳ đang xem thì có dòng nhắc. Dữ liệu chưa về đủ thì bảng hiện "…", không hiện 0 (`NguonTinhTrang`).
- **Keg thiếu theo lô** (anh Khoa: tổng lít, tổng keg vẫn cộng, nhưng truy theo lô phải thấy lô nào có keg thiếu bia so với quy cách 20,6 L để xử lý sớm, vì lô đi theo hạn sử dụng):
  - Kho tổng → thẻ **"Theo lô, keg thiếu"** (`SoLieuLo.tsx`, phép tính `lib/kegLo.ts` + test 17 ca): mỗi lô × loại bia một dòng, lô cũ nhất lên đầu, có số lít trong keg thiếu và số hụt. Bảng Số liệu giao bia ghi keg thiếu dưới số keg, có nút lọc "Có keg thiếu" và cột trong Excel.
  - **Một keg chỉ chứa bia của MỘT lô**: bia xưởng giao làm tròn keg theo từng lô (thay cách làm tròn theo cả phiếu ghi ở trên), "đang chuyển" trong Cân đối keg cũng vậy. Kho tổng giao đi vẫn làm tròn theo lượt giao.
  - Dòng XUẤT chưa ghi mã lô, nên trạng thái là SUY RA: "Có vẻ đã giao" khi trong 14 ngày có đơn cùng loại bia trùng đúng số lít lẻ (chỉ xét nơi nhận chuẩn 20,6 L), không có thì "Chưa thấy giao". Không coi đây là tồn theo lô.
  - Bỏ bảng "Tồn kho chi tiết theo từng mã lô" ở thẻ Tồn kho: đơn xuất không có mã lô nên cột "Còn tồn lại" của nó luôn bằng số nhập.
  - **Chờ anh Khoa**: hạn sử dụng từng loại bia; có cho kho chọn lô lúc xuất không (có thì mới biết chắc keg thiếu đã giao và tồn từng lô, lúc đó mới đưa thành việc ở màn Việc của tôi).
- **Giữ 3 máy chủ không sập** (anh Khoa: "làm gì làm đừng để 3 server có cái nào sập, thứ gì đang làm loạn thì dẹp đi") — Vercel (app), Firebase (dữ liệu), Cloudinary (ảnh):
  - Trước khi thêm trình nghe, hẹn giờ, đường trung chuyển hay agent mới: ước lượng lượt gọi mỗi ngày và ghi vào nhật ký này. Đẩy bản mới xong thì kiểm cả ba (trang mở được, Firestore đọc được, một ảnh thật tải được).
  - Đo 24/12: lượt đọc cao nhất 8 ngày là 23.468 / 50.000 (18/12), Google không ghi lỗi máy chủ nào; ảnh thật tải được cả đường thẳng lẫn trung chuyển. Chưa xem được mức dùng Vercel và Cloudinary (phải đăng nhập tài khoản).
  - Sửa báo động giả "sắp vượt hạn mức": chỉ dự báo khi ngày hạn mức đã chạy đủ 6 tiếng (`duBaoCuoiNgay`, `muc_han_muc`); lúc còn sớm bot xét ngày trọn vẹn liền trước. Thử: `python agent/thu_canh_bao.py`.
  - Dự án Vercel thừa `bcsx-skb-3mjc` vẫn tự build theo mỗi lần đẩy code, không ai đăng nhập được ở đó (không có trong danh sách tên miền Firebase). **Chờ anh Khoa** xoá.
- **Rà bảng Sự cố hệ thống** (anh Khoa: lỗi nào còn thì sửa, hết rồi thì xoá thông báo và đưa vào bài học):
  - 4 sự cố, không cái nào còn: DNC bị từ chối đọc `so_phieu` (2 dòng cho cùng một lỗi, 23 lần 8–21/12, đã sửa ở `663cde9` nhưng chưa ghi bài học), báo giả hạn mức đọc (sửa ở `5c61bd5`), hóa đơn chờ điền số (kế toán đã điền). Đã ghi bài học, xoá 4 dòng sự cố, đánh dấu 23 dòng `loi_app` là đã xử lý (không xoá).
  - **Vai trò nào nghe bảng nào nằm ở `src/lib/bangNghe.ts`**, App.tsx hỏi `nghe(...)` trước khi mở trình nghe. Bộ thử mới `python agent/thu_luat/doc_bang.py` đem danh sách đó thử với luật cho cả 7 vai trò. Thêm trình nghe mới là phải chạy.
  - Bot chỉ báo "TÁI PHÁT" khi khớp một BÀI HỌC đã sửa (chuỗi khớp dài nhất), không tính mục hướng dẫn chung; một lỗi chỉ mở một sự cố (`loi|<băm>`).
- **Quên PIN: gửi mã 6 số về email đăng nhập app** (anh Khoa: "cho về đúng cái mail họ đăng nhập app"), thay lối đăng nhập lại Google:
  - Màn PIN → "Quên mã PIN? Gửi mã về email" → mở thư, bấm liên kết, bấm Tiếp tục thì thấy mã (`TrangMaPin.tsx`) → gõ mã vào máy đang quên PIN → đặt PIN mới. Mã sống 15 phút, chỉ dùng cho đúng phiên đăng nhập đã xin, gõ sai tối đa 5 lần, cách nhau 60 giây, 5 mã một ngày. Admin cấp PIN tạm trong Cài đặt vẫn như cũ.
  - Thư do **Firebase gửi** (thư "Xác minh email" có sẵn, `api/pin/ma.ts`), không giữ mật khẩu hộp thư nào. Lời thư là mẫu chung của Firebase, không tự sửa vì dự án Firebase dùng chung với app khác.
  - Máy chủ và luật cùng tính mã từ một bí mật chung (`bi_mat_app/ma_mail`, suy từ khoá Cloudinary trên Vercel). **Admin mở khoá màn là app tự cất bí mật này**; có nó thì mới gửi được mã và lối đăng nhập lại Google tự đóng (`coMaMail` trong `firestore.rules`). Đổi khoá Cloudinary thì admin mở app lại một lần.
  - Phép tính `src/lib/maPin.ts` phải khớp `maDung` / `pin_ma` trong luật; thử ở `maPin.test.ts`, `apiMaPin.test.ts`, `agent/thu_luat/pin.py`. Sai PIN 5 lần nay về màn khoá, không đăng xuất nữa.
  - Tải thêm: mỗi lần admin mở khoá 1 lượt gọi Vercel; mỗi lần quên PIN 1 lượt gọi, 1 thư.
  - Chưa thử thư thật (cần tài khoản thật bấm).

### 25/12/2026 (Claude Code)
- **Bộ đếm lượt đọc, ghi viết lại theo cách Google tính** (anh Khoa: "bộ đếm sever phải thật ổn định"). Hai cái sai cũ: đếm theo số bản ghi trong khi Google tính theo khối 4 KB (báo cao gấp 2–3 lần, gây báo động giả); và mở lại app từ bộ đệm thì đếm 0 trong khi Google vẫn tính.
  - App: `src/lib/doLuong.ts` (`donViDoc`, `SoNghe`), `src/lib/firestoreDem.ts` (mọi `onSnapshot` đi qua đây, nghe thêm `includeMetadataChanges` nhưng chỉ báo cho màn hình khi dữ liệu đổi). Số chưa gửi được giữ trong máy, không mất khi đóng trang.
  - Bot: lấy **số thật của Google** (Cloud Monitoring, `so_google` trong `agent/canh_bao.py`), ghi vào `do_luong/google`, báo động theo số này; không lấy được mới dùng số app đếm. Cài đặt → bảng 7 ngày có cột "Google tính" cạnh "App đếm".
  - Hạn mức mỗi ngày: 50.000 lượt đọc, 40.000 lượt ghi (tính cả xoá), 50.000 lượt cập nhật tức thời. Đo 16–23/12: ngày cao nhất 9.582 lượt đọc, khoảng 20%.
  - Tải thêm: app không thêm trình nghe nào; mở Cài đặt đọc thêm 1 bản ghi; bot thêm 1 lượt ghi mỗi ngày.
- **Soát toàn app từ đầu tới cuối** (anh Khoa: "có code lỗi nào không, sai phải báo"): bấm thử 6 vai trò ở máy tính và điện thoại, chạy 10 luồng bằng dữ liệu thật chép ra bản thử, hai lượt soát code độc lập. Dữ liệu thật không bị lỗi nào làm sai.
  - **Hóa đơn**: dòng điều chỉnh đi theo chuyến gốc; chuyến còn dòng đi đường không tích xuất được và không đếm ở Việc của tôi; số hóa đơn trùng, mất mạng thì không ghi và giữ nguyên số đang gõ.
  - **Nạp tệp BBGN**: `maChuyenTheoTep` cho mỗi chuyến trong tệp một mã, chèn hay bớt cột không làm lẫn hai chuyến, dòng đã giao không bao giờ đổi. `xetTonDau`: số dư đã có trong sổ thì hỏi bỏ phần tồn đầu, tệp tháng cũ hơn tồn đầu đang có thì chặn. App bỏ qua sheet ẩn (các tệp BBGN còn sheet ẩn "Tkho T6" số liệu tháng 6) và chặn ngày gõ sai năm.
  - **Xác nhận đơn**: có hao hụt phải ghi lý do; nhận nhiều hơn số xuất thì chặn. Phép kiểm ở `lib/xacNhanDon.ts`.
  - **Ô số**: dùng `OSoGon` / `OSo` (`GiaoDien.tsx`) cho mọi ô số lượng: nhận "12,5" và "12.5", gõ "1.236" thì nhắc app đang hiểu là bao nhiêu. Không dùng `type="number"`.
  - **Vai trò, PIN**: chờ mã PIN qua email không mất khi tải lại trang; tài khoản bị xoá thì khoá ngay; mỗi lần ký hỏi lại hồ sơ danh bạ (1 lượt đọc); khoá màn xoá luôn danh bạ nhớ tạm (`boNhoDanhBa.ts`).
  - **Tải**: Danh bạ nhớ 10 phút nên đọc ít đi; Kiểm tra quyền đọc mỗi bảng 1 bản ghi. Không thêm trình nghe hay hẹn giờ gọi máy chủ.
  - **Còn lại**: đổi thẻ khỏi Kiểm kê thì số đang gõ chưa lưu bị mất; nạp tệp cấp số phiếu lần lượt từng chuyến nên tệp cả tháng phải chờ. Chưa bấm trên app thật (khoá PIN), chưa thử thư PIN thật. Chờ anh Khoa: cân đối keg có tính lượt giao trước ngày tồn đầu không (`lib/soKeg.ts`).

### 29/12/2026 (Claude Code)
- **Bia Marzen đổi từ mã tạm `101` sang mã SAP `10280940`**, tên "Bia SunLagecy Light Marzen Lager 20L/két" (chép đúng chữ anh Khoa gửi). Id mặt hàng vẫn `p19` nên phiếu, tồn, hóa đơn cũ đi theo ngay, số liệu không đổi.
  - Tên mặt hàng trên phiếu lấy theo danh mục lúc tải về (`TEN_MAT_HANG` trong App), nên phiếu cũ và mới hiện một tên.
  - 4 tờ hóa đơn đã tải tệp trước hôm nay (#329, #339, #342, #345) có Marzen: tệp TEMPLATE mang tên cũ, tệp công nợ (sheet Chốt) mang mã 101. Tải lại tệp công nợ thì ra mã mới.
  - Anh Khoa xác nhận chữ "SunLagecy" là đúng và bảo đổi hết tên cũ: đã sửa ô tên của 40 dòng `transactions` (chỉ `productName`), các bảng khác không dính. Tên cũ chỉ còn trong nhật ký này và bài học 18/12 của sổ tay.

### 30/12/2026 (Claude Code)
- **Xoá hẳn mã tạm 101 và tên cũ của bia Marzen khỏi code** (anh Khoa: đồng bộ là phải đồng bộ hết). App chỉ còn nhận mã `10280940`; bỏ `maCu`, `tenCu` thêm hôm 29/12.
  - Tệp nạp còn ghi 101 thì dòng đó KHÔNG vào, nhưng app hiện đỏ mã lạ kèm số lượng và hỏi lại trước khi nạp (`laDongMaLa` trong `lib/tkhoXuat.ts`, cả phần xuất lẫn phần nhập). Trước đây mã ngắn không có trong danh mục bị bỏ qua không báo.
  - Tệp điều chuyển lấy mã thẳng từ danh mục: dựng thử bằng dữ liệu thật tháng 12 ra 39 dòng Marzen, đều mã mới. Máy nào mở app từ trước ngày 29/12 mà chưa tải lại trang thì vẫn xuất ra mã 101.
  - **Việc bộ phận làm**: sửa 101 thành 10280940 trong tệp "BBGN Beer 2026 T12" (sheet "chốt", "NG và HTKD") trước lần nạp tới.

### 02/01/2027 (Claude Code)
- **KHOÁ APP, chỉ admin vào được** (anh Khoa: dừng vận hành thực tế từ hôm nay). Dữ liệu, ảnh và vai trò từng tài khoản giữ nguyên.
  - Lớp chặn thật là luật: `dungVanHanh()` trong `firestore.rules` trả `true` thì mọi vai trò trừ admin bị coi như chưa duyệt, không đọc ghi được bảng nào; không lập được hồ sơ mới. App và `/api` theo hằng `DUNG_VAN_HANH` ở `src/lib/khoaApp.ts`: người khác đăng nhập chỉ thấy màn "App đã dừng vận hành".
  - **Mở lại**: đổi cả hai chỗ trên về `false`, đẩy code rồi đẩy luật. `khoaApp.test.ts` báo hỏng nếu hai chỗ lệch nhau. Sau đó bật lại lịch bot (dòng dưới).
  - Bộ thử mới `python agent/thu_luat/khoa_app.py` (393 ca: 7 vai trò × mọi bảng, và các việc ghi thường ngày). Các bộ thử quyền cũ vẫn chạy như lúc app đang vận hành.
- **Tắt thông báo MS Teams của app này**: lịch Windows "BCSX - Canh bao 17h" chuyển sang Disabled (không xoá); bên dự án harness bỏ dòng điểm danh bot này (`SCHEDULE_ROLLCALL`) và tạm dừng theo dõi app (`projects.json`, `bcsx_skb.enabled = false`), nếu không thì harness sẽ báo "bỏ ca" mỗi ngày. Mở lại thì đảo ba chỗ đó. Thông báo Teams của các app khác không đụng tới.
  - Tải: không thêm trình nghe hay lượt gọi nào; lượt đọc Firebase từ nay chỉ còn của admin.
