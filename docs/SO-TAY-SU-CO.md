# Sổ tay xử lý lỗi & bài học — app BCSX-SKB

> File này do bot `agent/canh_bao.py` **tự xuất** từ bảng `so_tay` + `su_co` sau mỗi lượt kiểm (17h). **Đừng sửa tay** — sửa trong app: *Sự cố hệ thống → Sổ tay & bài học* (chỉ admin). Bài học có **dấu hiệu nhận diện** thì bot tự báo ♻️ TÁI PHÁT khi lỗi quay lại.

Cập nhật: 15:30 30/12/2026 · 9 hướng dẫn · 33 bài học · 0 sự cố 30 ngày

**Trước khi sửa lỗi nào: đọc file này. Lỗi đang sửa trùng / gần bài học cũ thì làm đúng mục "Chặn tái phát".**

## Hướng dẫn xử lý

### Agent danh bạ MySun không chạy

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Bot báo danhba; danh bạ không cập nhật quá 8 ngày.
- **Kiểm tra:** Task Scheduler "KiemKe - Danh ba MySun"; nhật ký agent có câu "firebase login --reauth" không.
- **Xử lý:** Chạy firebase login --reauth trên máy admin rồi chạy lại agent.
- **Chặn tái phát:** Phiên Firebase CLI hết hạn thì cả agent danh bạ lẫn bot cảnh báo cùng dừng — đăng nhập lại ngay khi thấy.
- **Nhận diện:** `danhba`

### Bot cảnh báo BCSX không chạy / không nhắn

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Không thấy tin 17h; tab Sự cố không cập nhật.
- **Kiểm tra:** Task Scheduler "BCSX - Canh bao 17h"; agent/nhat_ky_canh_bao.txt; biến TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID của người dùng Windows.
- **Xử lý:** Chạy tay: python agent/canh_bao.py --thu (không nhắn, không ghi). Hết phiên Firebase → firebase login --reauth.
- **Chặn tái phát:** Máy admin tắt lúc 17h thì lượt đó bỏ qua — biết trước, không phải lỗi.

### Bộ phận báo lỗi đã sửa rồi mà vẫn gặp

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Người dùng gặp đúng lỗi đã sửa; câu chữ trên màn khác bản hiện tại.
- **Kiểm tra:** Hỏi mã "build xxxxxxx" cuối thanh bên, so với commit mới nhất (git log -1). Bot 17h cũng tự so bản trên Vercel.
- **Xử lý:** Điện thoại: vuốt tắt hẳn app rồi mở lại. Máy tính: Ctrl+Shift+R. Vẫn không lên thì xem Vercel đã build xong chưa.
- **Chặn tái phát:** Bản sửa quan trọng thì bật thông báo bộ phận mẫu "App chạy bản cũ".

### Cần quay lại bản trước gấp

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Bản vừa đẩy gây lỗi diện rộng, chưa kịp sửa.
- **Kiểm tra:** Xác định commit cuối chạy ổn. Bản lỗi có đổi firestore.rules không?
- **Xử lý:** Vercel → Deployments → bản chạy ổn → Promote to Production. Có đổi luật thì đẩy lại firestore.rules của commit ổn. Bật thông báo bộ phận.
- **Chặn tái phát:** Đổi luật Firestore: chạy Rules test API trước khi đẩy; ghi rõ trong commit luật cũ/mới để quay lại được.

### Hóa đơn đã tải tệp TEMPLATE mà lâu chưa điền số

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Bot báo hd_cho_so; Tra cứu không thấy tờ đó (tra cứu chỉ hiện tờ có số).
- **Kiểm tra:** Công nợ · Hóa đơn → Đã xuất → bảng "Chờ điền số". Dãy số hóa đơn trong app có chỗ hở không.
- **Xử lý:** Kế toán đối chiếu hệ thống hóa đơn điện tử, điền số + ngày.
- **Chặn tái phát:** Điền số ngay khi phát hành; bot nhắc tờ chờ quá 3 ngày.
- **Nhận diện:** `hd_cho_so`

### Không ký điện tử được

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Bấm ký báo "chưa gắn danh bạ" hoặc "nội dung đã đổi sau chữ ký".
- **Kiểm tra:** Danh bạ → khung "Tài khoản chưa gắn". Hoặc phiếu bị sửa số sau chữ ký trước.
- **Xử lý:** Admin gắn tài khoản ở Danh bạ (khai tay nếu không có trên MySun). Số đổi sau chữ ký → trả lại để ký lại từ đầu.
- **Chặn tái phát:** Tài khoản cần ký phải gắn danh bạ ngay khi duyệt vai trò.
- **Nhận diện:** `chưa gắn với danh bạ`

### Lưu bị từ chối "Missing or insufficient permissions"

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Bấm lưu báo thiếu quyền; app ghi lỗi `permission-denied` vào Lỗi 24 giờ.
- **Kiểm tra:** Câu báo có nói vai trò hiện tại. Vai trò đúng mà vẫn bị → nghi firestore.rules (vượt 1.000 phép tính, luật chưa đẩy, khoá mới chưa có trong hasOnly).
- **Xử lý:** Dựng lại đúng ca bằng Rules test API (scratchpad thu_luat_*.py), sửa luật, thử đủ bộ ca rồi đẩy.
- **Chặn tái phát:** Mỗi lần thêm trường vào dữ liệu được luật kiểm `hasOnly`: sửa luật + đẩy luật TRƯỚC code.
- **Nhận diện:** `permission-denied|insufficient permissions`

### Lượt đọc Firebase cao / sắp vượt hạn mức ngày

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Dải đỏ "Lượt gọi Firebase hôm nay đang cao"; bot báo sự cố han_muc.
- **Kiểm tra:** Cài đặt → Lượt gọi Firebase: ai đọc nhiều. Hạn mức đặt lại 14–15h giờ VN.
- **Xử lý:** Nhắc đóng bớt tab, bớt F5. Tìm onSnapshot cả bảng mới thêm. Vượt hẳn thì chờ đặt lại, bật thông báo bộ phận.
- **Chặn tái phát:** Không thêm onSnapshot cả bảng mới; màn quản trị dùng getDocs lúc mở. Giữ persistentLocalCache.
- **Nhận diện:** `han_muc|resource-exhausted|quota`

### Ảnh chứng từ không hiện trên một máy

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Dữ liệu đủ nhưng ảnh trống / báo lỗi mạng trên máy văn phòng.
- **Kiểm tra:** Ảnh có đi qua /api/anh/xem (quaTrungChuyen) không; máy đó có proxy / diệt virus lọc web không.
- **Xử lý:** Mọi chỗ hiện / tải ảnh bọc quaTrungChuyen(url). Chiều tải lên vẫn thẳng Cloudinary.
- **Chặn tái phát:** Chỗ hiện ảnh mới phải dùng quaTrungChuyen.

## Bài học đã sửa

### Tệp xuất nhập kho ghi mã ngắn không có trong danh mục bị bỏ qua không báo

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Nạp tệp còn ghi mã tạm đã bỏ thì dòng bia đó không vào kho mà màn hình không báo gì
- **Nguyên nhân:** Bộ đọc chỉ coi mã từ 6 chữ số hoặc mã có trong danh mục là mã vật tư, mã ngắn lạ bị bỏ qua trước khi tới bước báo; phần nhập bỏ mọi mã lạ không báo
- **Xử lý:** Dòng có mã số và có tên hàng mà không khớp danh mục thì hiện đỏ kèm số lượng, hỏi lại trước khi nạp; gỡ maCu và tenCu, danh mục chỉ còn mã SAP
- **Chặn tái phát:** Đổi mã mặt hàng thì giữ nguyên id và thay hẳn mã trong danh mục, không giữ mã cũ hay tên cũ trong code (thay cho bài học 22367cc); mọi dòng tệp không khớp danh mục phải báo ra
- **Sửa ở:** 661dcab 2026-12-30

### Đổi tên mặt hàng làm file mẫu tải trước đó không khớp được dòng

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** File mẫu nhập kho tải trước khi đổi tên, không có cột mã, nạp lên thì dòng bia đã đổi tên bị báo không khớp
- **Nguyên nhân:** Danh mục chỉ giữ mã cũ, không giữ tên cũ; màn nhập kho tự so tên riêng, không dùng hàm khớp chung
- **Xử lý:** Mặt hàng giữ thêm tên cũ để đọc tệp; màn nhập kho dùng hàm khớp chung khopMatHang
- **Chặn tái phát:** Đổi mã hoặc tên mặt hàng thì giữ nguyên id, ghi mã và tên cũ vào maCu, tenCu; mọi chỗ đọc tệp phải khớp qua khopMatHang hoặc bangMaVatTu
- **Sửa ở:** 22367cc 2026-12-29

### Bộ đếm lượt đọc trong app lệch với số Google tính

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Có ngày app báo gấp 2 đến 3 lần số thật và bot báo động giả; mở lại app từ bộ đệm thì lại đếm 0 dù Google vẫn tính
- **Nguyên nhân:** App đếm theo số bản ghi, còn Google tính theo khối 4 KB; lúc mở lại từ bộ đệm mà dữ liệu không đổi thì trình nghe không phát sự kiện nào nên app không đếm
- **Xử lý:** Đếm theo dung lượng bản ghi, nghe thêm metadata để biết lúc nối lại máy chủ, giữ số chưa gửi trong máy; bot lấy số thật từ Cloud Monitoring và báo động theo số đó
- **Chặn tái phát:** Báo động hạn mức luôn theo số Google (do_luong/google), số app đếm chỉ để biết bảng nào tốn; mọi trình nghe đi qua firestoreDem.ts
- **Sửa ở:** 6450c17 2026-12-25

### Hóa đơn tính thiếu dòng điều chỉnh và nhận số trùng

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Dòng điều chỉnh của một chuyến có thể rơi sang tờ khác; hai tờ ghi cùng một số mà app không báo; mất mạng thì số vừa gõ bị xoá trắng như đã lưu
- **Nguyên nhân:** Dòng điều chỉnh được xếp theo ngày thay vì theo chuyến gốc; app không kiểm số trùng và không chờ kết quả ghi
- **Xử lý:** Xếp dòng điều chỉnh theo chuyến gốc, kiểm số trùng trước khi ghi, chuyến còn dòng đi đường thì không cho xuất, ghi hỏng thì giữ số đang gõ
- **Chặn tái phát:** Mọi dòng thuộc tờ nào đều quyết định bằng mã chuyến gốc; hàm lưu phải trả về đã ghi được hay chưa rồi màn hình mới xoá ô nhập
- **Sửa ở:** 9059816 2026-12-25

### Khoá màn hoặc tải lại trang để lại trạng thái sai

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Đang chờ mã PIN qua email mà tải lại trang thì phải xin mã lại; danh bạ đã đọc vẫn nằm trong bộ nhớ sau khi khoá màn; bảng Kiểm tra quyền báo thiếu quyền với vai trò chỉ được đọc một phần
- **Nguyên nhân:** Trạng thái chờ mã chỉ nằm trong RAM, bộ nhớ tạm danh bạ không được dọn cùng dữ liệu khác, câu thử quyền không giống câu app thật sự hỏi
- **Xử lý:** Giữ lượt chờ mã theo phiên trình duyệt, dọn danh bạ trong hàm dọn dữ liệu chung, câu thử quyền theo đúng vai trò và chỉ đọc một bản ghi
- **Chặn tái phát:** Dữ liệu nhớ tạm ngoài React phải có hàm xoá và được gọi trong xoaDuLieuTrongRam
- **Sửa ở:** 2c3b9aa 2026-12-25

### Nạp lại tệp có thể lẫn hai chuyến, cộng hai lần tồn đầu, đọc nhầm sheet ẩn

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Tệp chèn hoặc bớt một cột rồi nạp lại thì một chuyến tách làm hai số phiếu; nạp tệp tháng sau thì tồn đầu kỳ cộng thêm vào số đã có; tệp có sheet ẩn của tháng cũ thì app chọn đúng sheet đó
- **Nguyên nhân:** Mã chuyến suy từ vị trí cột, app không so tồn đầu trong tệp với sổ đang có, danh sách sheet lấy cả sheet ẩn
- **Xử lý:** Mỗi chuyến trong tệp nhận lại một mã đã có và dòng đã giao không đổi; hỏi trước khi bỏ tồn đầu đã nằm trong sổ, chặn tệp của tháng cũ hơn; bỏ sheet ẩn và chặn ngày gõ sai năm; ô số lượng nhận dấu phẩy
- **Chặn tái phát:** Thử nạp cùng một tệp hai lần và nạp tệp đã chèn cột trước khi sửa đường nạp; dòng đã giao không được đổi số, đổi chuyến, đổi trạng thái
- **Sửa ở:** b10ccea 2026-12-25

### Bảng số liệu xưởng ghi nhầm người duyệt, tổng bồn cộng trùng, Excel kiểm kê thiếu số keg

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Bản bị trả lại hiện "đã duyệt" bởi người trả lại; tổng lít bồn trong tháng cộng cả bản trả lại và bản bị thay; tệp Excel kiểm kê không có số keg đếm; mở nhóm tháng thì khoảng ngày bị nới rộng
- **Nguyên nhân:** approvedBy dùng chung cho duyệt và trả lại; ô tổng cộng mọi trạng thái; tệp xuất dựng theo mặt hàng nên rơi số của cả bản; mở nhóm ghi đè bộ lọc đang chọn
- **Xử lý:** Lấy người duyệt theo trạng thái, chỉ cộng bản đã chốt, thêm cột keg cả bản, mở nhóm chỉ thu hẹp bộ lọc, làm tròn keg theo phiếu và mặt hàng, chưa đủ dữ liệu thì không hiện 0
- **Chặn tái phát:** Số của một nhóm phải bằng số sau khi mở nhóm đó và bằng tệp Excel; đọc approvedBy phải xét approvalStatus; tồn kiểm kê chỉ cộng bản đã chốt
- **Sửa ở:** 6585ed1 2026-12-24

### Quên PIN chỉ cần đăng nhập lại Google là đặt được PIN mới

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Máy lưu sẵn Google thì ai ngồi vào cũng đặt lại được PIN của người khác.
- **Nguyên nhân:** Luật coi một lần đăng nhập Google mới là đủ chứng minh chính chủ, trong khi trình duyệt tự đăng nhập không hỏi gì.
- **Xử lý:** Gửi mã 6 số về email đăng nhập app; máy chủ chấm mã bằng luật Firestore. Lối đăng nhập lại Google tự đóng khi mã qua email sẵn sàng.
- **Chặn tái phát:** Đường khôi phục phải đòi một thứ ngoài chiếc máy đang ngồi. Sửa công thức mã ở src/lib/maPin.ts thì sửa cả firestore.rules và chạy agent/thu_luat/pin.py.
- **Sửa ở:** 63e496b 2026-12-24

### Bot báo nhầm "TÁI PHÁT" và mở hai sự cố cho cùng một lỗi

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Bảng sự cố ghi "tái phát, đã sửa" cho lỗi chưa từng được sửa; một lỗi hiện thành hai dòng.
- **Nguyên nhân:** Bot khớp cả mục hướng dẫn chung như bài học đã sửa, lấy mục khớp đầu tiên; mã sự cố đổi theo mức nặng nhẹ của lỗi.
- **Xử lý:** Chỉ khớp bài học đã sửa, lấy chuỗi khớp dài nhất; mỗi lỗi một mã cố định. Gom điều kiện nghe bảng về bangNghe.ts, thêm bộ thử đối chiếu với luật.
- **Chặn tái phát:** Dấu hiệu nhận diện của bài học phải là chuỗi riêng của đúng lỗi đó. Sửa lỗi nào cũng ghi dòng Sua-loi trong commit, thiếu là bot không nhớ.
- **Sửa ở:** a924b92 2026-12-24

### Báo động giả lượt đọc Firebase sắp vượt hạn mức ngày

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Dải "Lượt gọi Firebase hôm nay đang cao" và bot 17h báo sắp vượt trong khi cả ngày chỉ dùng một phần nhỏ hạn mức.
- **Nguyên nhân:** Hạn mức đặt lại 14-15h giờ VN; dự báo nhân khoảng 2 tiếng đông người đầu tiên lên cả 24 tiếng.
- **Xử lý:** Chỉ dự báo khi ngày hạn mức đã chạy đủ 6 tiếng; lúc còn sớm bot xét ngày trọn vẹn liền trước.
- **Chặn tái phát:** Không suy số cả ngày từ vài tiếng đầu; ngưỡng ở app (doLuong.ts) và bot (canh_bao.py) phải giống nhau.
- **Sửa ở:** 5c61bd5 2026-12-24

### Màn Việc của tôi báo "Mọi việc đã xử lý xong" khi dữ liệu chưa tải về

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Mạng chậm hoặc đọc hỏng thì màn đầu hiện hết việc, tồn 0 L, không mã nào âm kho dù vẫn còn việc chờ
- **Nguyên nhân:** Màn tính từ danh sách rỗng mà không biết dữ liệu đã về hay chưa
- **Xử lý:** App ghi nhận từng kho đã tải, truyền tình trạng dang-tai / thieu / du vào màn; chưa đủ thì hiện dấu … thay cho số
- **Chặn tái phát:** Mọi câu kết luận dạng "hết việc", "không có", "0" phải chờ đủ dữ liệu mới được hiện
- **Sửa ở:** cb234d0 2026-12-23

### Mã PIN chỉ kiểm trên máy người dùng, máy chủ không kiểm

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Ai ngồi vào máy đang đăng nhập sẵn có thể lách màn nhập PIN; lập biên bản hoặc trình lại phiếu đủ trường có lúc bị máy chủ từ chối; xoá phiếu nhập của người khác thì hàng mất mà số phiếu còn
- **Nguyên nhân:** Mã băm PIN nằm trong hồ sơ người dùng đọc được và app tự so; luật đọc lặp trường nên vượt trần 1.000 phép tính; quyền hủy số phiếu chỉ kiểm sau khi đã xoá hàng
- **Xử lý:** Mã băm sang bảng không ai đọc được, máy chủ đếm lượt thử và mở phiên; hàm kiểm trong luật đọc mỗi trường một lần; kiểm quyền hủy trước khi xoá
- **Chặn tái phát:** Đổi firestore.rules thì chạy agent/thu_luat trước khi đẩy; luật lên trước, code lên sau; bí mật không để trong tài liệu mà người dùng đọc được
- **Nhận diện:** `Chua dong duoc phien PIN`
- **Sửa ở:** 714240c 2026-12-23

### Dữ liệu hóa đơn / xưởng còn nằm trong RAM sau khi mất quyền nghe

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Đổi vai trò hoặc dùng "Xem như" mà dữ liệu hóa đơn / xưởng nghe từ trước vẫn còn; ảnh có lúc bỏ qua đường dự phòng; bảng lượt đọc để trống không ghi gì
- **Nguyên nhân:** Nhánh không còn quyền chỉ ngừng nghe, không xoá dữ liệu đã có; quá 8 giây vẫn giữ ảnh cũ nên ảnh đó báo lỗi muộn đẩy lố thêm một bước
- **Xử lý:** Nhánh không còn quyền xoá trắng hoaDon/keHoach/danhGia/kiemKeBon; setNguon("") trước sangDuongKe; danh sách trống hiện "Chưa có lượt đọc"
- **Chặn tái phát:** Mọi chỗ chỉ nghe onSnapshot khi có quyền phải xoá dữ liệu cũ ở nhánh không có quyền; trước khi đổi đường ảnh phải gỡ ảnh cũ
- **Sửa ở:** 058d574 2026-12-23

### Chữ dính nhau và chữ có dấu bị lệch font

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Các từ dính sát nhau, số khác kiểu với chữ, tên người có dấu ở màn nhập PIN bị lẫn hai kiểu chữ
- **Nguyên nhân:** Trộn nhiều font; Sora không có bộ chữ tiếng Việt, Plus Jakarta Sans có khoảng trắng giữa các từ quá hẹp
- **Xử lý:** Cả app dùng một font Inter, chữ số rộng bằng nhau
- **Chặn tái phát:** Font mới phải có bộ chữ "vietnamese" trên Google Fonts và chữ số rộng bằng nhau; không thêm font riêng cho từng màn
- **Sửa ở:** 3f04783 2026-12-23

### Vai trò DNC mở app là bị từ chối đọc sổ số phiếu

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Mỗi lần DNC mở app, máy chủ từ chối "get so_phieu: Missing or insufficient permissions" (23 lần, 8–21/12). Người dùng không thấy gì hỏng, nhưng bảng sự cố báo liên tục.
- **Nguyên nhân:** App cho mọi vai trò nghe bảng so_phieu, trong khi luật chỉ cho vai trò xem kho đọc.
- **Xử lý:** Chỉ vai trò xem kho mới nghe so_phieu; điều kiện nghe của mọi bảng gom về src/lib/bangNghe.ts.
- **Chặn tái phát:** Thêm trình nghe mới thì khai ở src/lib/bangNghe.ts rồi chạy python agent/thu_luat/doc_bang.py (thử đủ 7 vai trò với luật).
- **Nhận diện:** `get so_phieu: missing or insufficient permissions`
- **Sửa ở:** 663cde9 2026-12-22

### Nạp Excel xuất kho không ghi mặt hàng mang mã tạm ngắn

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Nạp file Excel xuất kho thì dòng Bia Light Marzen Lager (mã 101) không lên, không báo lỗi gì
- **Nguyên nhân:** Bộ đọc sheet T Kho chỉ coi ô là mã vật tư khi có từ 6 chữ số trở lên, mã tạm 101 bị bỏ qua lặng lẽ
- **Xử lý:** Mã ngắn vẫn nhận nếu trùng đúng mã một mặt hàng trong danh mục (laMaVatTu), áp cho cả phần xuất, phần nhập và dò cột mã
- **Chặn tái phát:** Không lọc mã vật tư theo độ dài cố định; đối chiếu với danh mục, dòng không khớp phải báo ra
- **Nhận diện:** `tkhoXuat d{6,}`
- **Sửa ở:** a6a5eb1 2026-12-18

### Đơn nạp lại sau khi hủy phiếu bị ẩn, không có số phiếu

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Đơn NH 1901 ngày 06/12 đã nạp lại và xác nhận ảnh nhưng không hiện ở xuất kho, Chưa xuất hóa đơn, file
- **Nguyên nhân:** Mã chuyến nạp từ tệp suy từ ngày, đơn vị, cột nên nạp lại ra đúng mã của phiếu đã hủy; sổ không cấp số mới và báo cáo bỏ dòng của phiếu hủy
- **Xử lý:** maChuyenTranhHuy chọn mã mới khi mã gốc thuộc phiếu đã hủy
- **Chặn tái phát:** Mã chứng từ suy từ nội dung phải tránh mã đã hủy; sau khi hủy phiếu, nạp lại phải ra chứng từ mới
- **Nhận diện:** `PX-261206-01`
- **Sửa ở:** 7bc599c 2026-12-18

### Nạp lại BBGN làm mất dòng của chuyến thứ hai cùng ngày cùng điểm bán

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Lễ Hội Bia 07/12 và 10/12 thiếu dòng so với BBGN dù đã xác nhận ảnh
- **Nguyên nhân:** Mã dòng đánh theo thứ tự xuất hiện trong tệp; tệp nạp lại chỉ có một chuyến thì chuyến đó đè lên dòng đã xác nhận của chuyến kia, dòng còn lại bị xoá không hỏi
- **Xử lý:** ganKhoaBbgn đối chiếu dòng đã xác nhận cùng số lượng để giữ đúng mã, lấy mã trống khi khác số; bước dọn dòng thừa không xoá dòng đã xác nhận hoặc có ảnh
- **Chặn tái phát:** Khoá suy từ nội dung có số thứ tự phải đối chiếu dữ liệu đã có trước khi ghi đè; dòng đã xác nhận không bao giờ bị nạp tệp ghi đè hay xoá
- **Nhận diện:** `bbgn- -l1-0`
- **Sửa ở:** 0a89363 2026-12-18

### Nạp lại file BBGN xoá mất phiếu xuất đã xác nhận

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Phiếu xuất 06-08/12 đã chụp ảnh xác nhận không còn dòng hàng, không hiện ở Chưa xuất hóa đơn; sổ số phiếu vẫn ghi hiệu lực
- **Nguyên nhân:** Bước dọn dòng cũ ngoài tệp khi nạp lại xét theo cả khoảng ngày và mọi đơn vị trong tệp, gồm cả dòng đã giao; tệp thiếu cột nên dòng đã chốt bị xoá sau khi bấm OK
- **Xử lý:** tachDongLech giữ nguyên dòng completed hoặc có ảnh, chỉ báo ra; hộp hỏi xoá liệt kê ngày và đơn vị
- **Chặn tái phát:** Không bao giờ để thao tác nạp tệp xoá chứng từ đã xác nhận; xoá đơn đã chốt chỉ qua thao tác xoá từng đơn có hỏi rõ
- **Nhận diện:** `KHÔNG CÒN trong tệp này`
- **Sửa ở:** daf4631 2026-12-18

### Thẻ Đã xuất hiện dòng không đơn vị, không tiền; không thấy đơn nhập sau trong tờ BNC

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Thẻ Đã xuất hóa đơn có dòng trống (không đơn vị, không tiền); tờ BNC mới không cho thấy đơn 25/11 đã được cộng vào
- **Nguyên nhân:** Tờ tháng 9 kết xuất theo đợt khai cũ không còn chuyến nào vẫn được liệt kê; bảng không nói tờ nào gồm đơn nhập lùi ngày
- **Xử lý:** Bỏ tờ không có dòng hàng khỏi thẻ Đã xuất; ghi chú đỏ dưới số hóa đơn liệt kê chuyến có ngày giao thuộc tờ đã xuất trước (chuyenBoSungCuaTo)
- **Chặn tái phát:** Danh sách tờ hiển thị phải lọc theo dòng hàng thực có, không theo bản ghi hoa_don
- **Nhận diện:** `Đã xuất hóa đơn dòng trống`
- **Sửa ở:** a9fa4b8 2026-12-09

### Phiếu xuất nhập lùi ngày bị tính vào hóa đơn đã phát hành

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Đơn đã giao nhưng không hiện ở "Chưa xuất hóa đơn"; app coi như đã nằm trong tờ cũ dù tờ thật không có.
- **Nguyên nhân:** Hóa đơn gom theo khoảng ngày × đơn vị; phiếu lập sau lúc tải TEMPLATE mà ngày giao rơi vào khoảng của tờ đã xuất bị tính luôn vào tờ đó.
- **Xử lý:** Tờ hoa_don ghi đúng danh sách chuyến lúc tải tệp (chuyen[]); dòng không thuộc tờ nào là chưa xuất; ghi bù chuyen[] cho tờ cũ, bỏ chuyến có phiếu lập sau lúc tải.
- **Chặn tái phát:** Chứng từ đã phát hành phải lưu đúng tập dòng của nó, không suy lại từ khoảng ngày; mọi dòng xuất kho đã ghi phải hoặc thuộc một tờ, hoặc nằm ở Chưa xuất.
- **Nhận diện:** `nhapSau|Nhập sau khi đã xuất`
- **Sửa ở:** 285d063 2026-12-08

### Khung phủ màn hình bị thanh tiêu đề che trên điện thoại — không bấm được chọn ảnh

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Kéo lên không tới đầu khung xác nhận phiếu giao hàng.
- **Nguyên nhân:** Khung `fixed` nằm trong vùng nội dung có transform (hiệu ứng) nên bám theo vùng đó, không theo màn hình.
- **Xử lý:** createPortal(…, document.body), z cao hơn thanh tiêu đề, max-h theo dvh.
- **Chặn tái phát:** Khung phủ màn hình (modal) mới luôn gắn vào body bằng createPortal; chiều cao dùng dvh.
- **Sửa ở:** b23a5ba 2026-11-27

### Nhật ký ghi "đã sửa" mà code chưa có (xoá kiểm kê để lại ảnh mồ côi)

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Lỗi được coi là xong nhưng vẫn còn.
- **Nguyên nhân:** Ghi nhật ký theo kế hoạch, không đối chiếu code đã đẩy.
- **Xử lý:** Làm thật: xoá kiểm kê đi qua viecAnhKhiXoa; bản có ảnh chỉ admin xoá.
- **Chặn tái phát:** Chỉ ghi "đã sửa" sau khi grep thấy code + test qua; xoá chứng từ luôn đi qua viecAnhKhiXoa.
- **Sửa ở:** c3439c5 2026-11-26

### Mỗi lần F5 tải lại toàn bộ 15 bảng — lượt đọc Firebase cao

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Dự báo lượt đọc cuối ngày ~100 nghìn (hạn mức 50 nghìn).
- **Nguyên nhân:** 15 onSnapshot cả bảng, chưa bật bộ nhớ đệm trên máy.
- **Xử lý:** persistentLocalCache + persistentMultipleTabManager.
- **Chặn tái phát:** Không thêm onSnapshot cả bảng; màn quản trị dùng getDocs.
- **Nhận diện:** `han_muc`
- **Sửa ở:** c3439c5 2026-11-26

### Đợt công nợ lưu riêng từng trình duyệt — mất bảng "Chờ điền số", nguy cơ xuất trùng hóa đơn

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Máy admin thấy bảng chờ điền số trống dù kế toán đã tải tệp; thẻ Chưa xuất coi chuyến đã xuất là chưa.
- **Nguyên nhân:** Danh sách đợt ở localStorage; khoá hóa đơn băm theo đợt nên hai máy khai đợt khác nhau là lệch khoá.
- **Xử lý:** dotHieuLuc: đợt của hóa đơn đã kết xuất / có số là cố định, đợt khai chỉ phủ ngày còn lại.
- **Chặn tái phát:** Không để dữ liệu quyết định khoá nghiệp vụ nằm ở localStorage; trạng thái dùng chung phải lưu máy chủ.
- **Sửa ở:** 51d59e7 2026-11-25

### Tài khoản admin bị bỏ sót vì hồ sơ users ghi "chờ duyệt"

- **Mức:** 🟡 NHẸ
- **Triệu chứng:** Admin không có trong danh sách cần gắn danh bạ; không gắn được chính mình.
- **Nguyên nhân:** Admin nhận theo email cố định; hồ sơ users của admin vẫn ghi PENDING nên bộ lọc "đang hoạt động" loại ra.
- **Xử lý:** Coi tài khoản admin đang đăng nhập là OWNER bất kể users ghi gì.
- **Chặn tái phát:** Mọi bộ lọc theo vai trò phải xét cả admin theo email (như isOwner() trong luật).
- **Sửa ở:** b1f0e30 2026-11-23

### Code ghi thêm trường mới mà luật chưa nhận — mọi lần ký bị từ chối

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Sau khi đẩy code, mọi thao tác ghi có trường mới bị từ chối.
- **Nguyên nhân:** Luật dùng keys().hasOnly([...]); code mới thêm khoá (maNv, emailCty) trước khi luật biết.
- **Xử lý:** Đẩy luật trước, code sau.
- **Chặn tái phát:** Thêm khoá vào dữ liệu có hasOnly: ĐẨY LUẬT TRƯỚC CODE.
- **Sửa ở:** 2f38f8c 2026-11-23

### Luật Firestore vượt ngưỡng 1.000 phép tính — mọi lần SỬA bị từ chối

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Lưu / duyệt báo thiếu quyền dù vai trò đúng.
- **Nguyên nhân:** Luật gọi get(users/...) và kiểm lại toàn bộ trường ở mỗi lần ghi, cộng dồn vượt 1.000 phép tính.
- **Xử lý:** Tra vai trò MỘT lần rồi truyền xuống; lần SỬA chỉ kiểm trường thay đổi (diff().affectedKeys()).
- **Chặn tái phát:** Mọi thay đổi luật phải thử bằng Rules test API đủ bộ ca (thu_luat_*.py) trước khi đẩy; tránh `is string` dư thừa.
- **Sửa ở:** b529c5a 2026-11-20

### Phiếu xuất lưu nhầm đối tác của tab nhập (SKB-BNC) — công nợ tính cho nhà máy

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Ô chọn hiện đơn vị khác nhưng phiếu lưu cho nhà cung cấp.
- **Nguyên nhân:** Chuyển tab không đặt lại partnerId; state cũ sót lại.
- **Xử lý:** Sang tab Xuất kho mà đối tác là nhà cung cấp thì xoá trắng; chặn lưu xuất cho nhà cung cấp (trừ luồng Trả bia về nhà máy có ảnh).
- **Chặn tái phát:** Đổi ngữ cảnh form phải đặt lại mọi lựa chọn phụ thuộc ngữ cảnh.
- **Sửa ở:**  2026-11-19

### Hai dòng xuất cùng mặt hàng ghi đè nhau — mất dòng

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Sổ số phiếu ghi tổng đúng mà dòng hàng thiếu.
- **Nguyên nhân:** Mã giao dịch chỉ gồm Date.now() + mặt hàng → trùng khoá trong cùng lần lưu.
- **Xử lý:** Mã giao dịch có số thứ tự dòng d{n}.
- **Chặn tái phát:** Khoá tài liệu sinh trong vòng lặp phải có chỉ số dòng; không dựa riêng vào Date.now().
- **Sửa ở:**  2026-11-19

### Số keg giao / hao hụt sai khi một đơn chia nhiều lô FIFO

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Keg giao ĐVTV và hao chuẩn 0,6 L lệch.
- **Nguyên nhân:** Làm tròn keg theo từng dòng lô thay vì theo lượt giao.
- **Xử lý:** Làm tròn theo referenceGroupId + mặt hàng.
- **Chặn tái phát:** Quy đổi / làm tròn ở mức nghiệp vụ (lượt giao), không ở mức dòng kỹ thuật.
- **Sửa ở:**  2026-11-19

### Lệch ngày khi lưu lúc 00:00–06:59 giờ VN

- **Mức:** 🟠 NẶNG
- **Triệu chứng:** Phiếu lưu sáng sớm nhảy về ngày hôm trước.
- **Nguyên nhân:** Ghép ngày địa phương với giờ UTC (toISOString có Z).
- **Xử lý:** ngayGioDiaPhuong / homNayDiaPhuong — không kèm Z.
- **Chặn tái phát:** Không dùng toISOString().slice(0,10) cho "hôm nay" theo giờ VN.
- **Sửa ở:**  2026-11-19

### Công nợ / hóa đơn tính cả phiếu đã huỷ

- **Mức:** 🔴 KHẨN
- **Triệu chứng:** Số công nợ cao hơn thực giao.
- **Nguyên nhân:** Bảng công nợ nhận transactions thô, không lọc phiếu huỷ.
- **Xử lý:** giaoDichConHieuLuc cho mọi báo cáo; phiếu huỷ = xoá hẳn dữ liệu.
- **Chặn tái phát:** Báo cáo tiền / tồn mới phải lấy từ giaoDichConHieuLuc, không lấy transactions thô.
- **Sửa ở:**  2026-11-19

## Sự cố 30 ngày gần đây

| Mở lúc | Mức | Sự cố | Đóng |
|---|---|---|---|
