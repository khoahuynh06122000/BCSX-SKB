/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * SỐ HÓA ĐƠN THẬT, DO NGƯỜI ĐIỀN SAU KHI PHÁT HÀNH
 *
 * Trình tự công việc thật:
 *
 *   1. Nạp các đơn đã giao  → app tính ra công nợ từng đơn vị.
 *   2. Cầm số đó đi phát hành hóa đơn (ngoài app, trên SAP).
 *   3. Quay lại app điền SỐ HÓA ĐƠN và NGÀY HÓA ĐƠN thật.
 *
 * Bước 3 mới là chỗ dữ liệu chốt. Trước đây app tự đánh số theo tiền tố cộng
 * số bắt đầu — tiện để dựng thử, nhưng số đó là app BỊA RA. Hóa đơn đã phát
 * hành là chứng từ đã lên cơ quan thuế; ghi một số không có thật vào sổ rồi
 * đối chiếu sau này thì không lần ra được gì.
 *
 * Nay số app tự đánh chỉ còn là GỢI Ý điền sẵn vào ô. Số người điền mới là số
 * được ghi và được kết xuất.
 *
 * MỘT HÓA ĐƠN = MỘT (ĐỢT × ĐƠN VỊ), đúng như file công nợ của bộ phận: cả 9
 * dòng bia của BNC đợt một cùng mang một số hóa đơn.
 *
 * KHOÁ SUY TỪ BIÊN ĐỢT VÀ MÃ BP. Sửa lại biên đợt thì khoá đổi và hóa đơn đã
 * ghi rời ra — CỐ Ý như vậy: đợt đã khác thì tập giao dịch bên dưới cũng khác,
 * gán số cũ cho tập mới là gán bừa. Nơi gọi đếm số hóa đơn bị rời ra và báo.
 */

/** Trỏ tới một tờ hóa đơn khác (thay thế / bị thay thế). */
export interface ThamChieuHoaDon {
  soHoaDon: string;
  /** yyyy-MM-dd */
  ngayHoaDon: string;
  donVi: string;
  maBp: string;
}

/** Một hóa đơn đã phát hành, do người dùng điền lại vào app. */
export interface HoaDonGhiNhan {
  /** = khoaHoaDon(...). Cũng là khoá tài liệu trên Firestore. */
  id: string;
  /** Biên đợt, để tra ngược và để biết hóa đơn thuộc kỳ nào. */
  tuNgay: string;
  denNgay: string;
  /** Mã BP của đơn vị nhận hóa đơn. */
  maBp: string;
  /** Tên đơn vị lúc ghi, chỉ để đọc — tra cứu vẫn theo mã BP. */
  donVi: string;
  soHoaDon: string;
  /** yyyy-MM-dd */
  ngayHoaDon: string;
  /**
   * LÚC TỆP TEMPLATE CỦA ĐƠN NÀY ĐƯỢC TẢI VỀ. ISO, rỗng nghĩa là chưa tải.
   *
   * Đây là mốc chuyển đơn từ "chưa xuất" sang "đã xuất", chứ KHÔNG phải lúc
   * điền số hóa đơn. Tải tệp về là mang sang hệ thống hóa đơn để phát hành —
   * kể từ lúc ấy đơn đã đi khỏi tay, dù số hóa đơn thật vài hôm sau mới có.
   *
   * Tách riêng khỏi `soHoaDon` vì hai mốc khác nhau: lấy `soHoaDon` làm mốc
   * thì suốt quãng giữa — đã kết xuất, chưa có số — đơn vẫn nằm ở danh sách
   * "chưa xuất", và lần kết xuất sau sẽ gom nó vào tệp lần nữa.
   */
  ngayKetXuat?: string;
  /**
   * CÁC CHUYẾN NẰM TRONG TỜ (anh Khoa 08/12/2026) — mã chứng từ của từng chuyến
   * giao (`maChuyenHoaDon`), ghi lúc tải tệp TEMPLATE.
   *
   * Tờ chỉ gồm ĐÚNG những chuyến này. Chuyến nhập lùi ngày vào khoảng của một
   * tờ đã phát hành KHÔNG tự rơi vào tờ đó nữa — nó nằm ở "Chưa xuất" để lập
   * hóa đơn bổ sung. Thiếu trường này = tờ cũ, nhận theo (khoảng ngày × đơn vị).
   * Xem `src/lib/hoaDonTheoChuyen.ts`.
   */
  chuyen?: string[];
  /**
   * HÓA ĐƠN THAY THẾ (anh Khoa 21/11/2026, đúng quy định hóa đơn điện tử):
   * tờ này thay thế cho các tờ ghi ở đây. Xem `src/lib/hoaDonThayThe.ts`.
   */
  thayTheCho?: ThamChieuHoaDon[];
  /**
   * Có trường này = BẢN LƯU của một tờ ĐÃ BỊ THAY THẾ (tài liệu riêng, id
   * `<khoá>-bt-<băm số>`). Không còn hiệu lực: không vào công nợ, không vào
   * tệp Chốt; chỉ hiện ở tra cứu, tô đỏ.
   */
  biThayTheBoi?: ThamChieuHoaDon & { luc: string; lyDo: string; boi?: string };
  /** Dòng hàng của tờ bị thay thế, chụp lúc thay thế (không còn dựng lại được). */
  banChup?: import("./congNo").DongCongNo[];
  updatedAt?: string;
  updatedBy?: string;
}

/**
 * Khoá của một hóa đơn.
 *
 * Nhận hàm băm từ ngoài để phần này không phụ thuộc gì, chạy thử được.
 */
export function khoaHoaDon(
  tuNgay: string,
  denNgay: string,
  maBp: string,
  bam: (s: string) => string,
): string {
  return "hd-" + bam([tuNgay, denNgay, maBp].join("|"));
}

/** Tra nhanh theo khoá. */
export function bangHoaDon(ds: HoaDonGhiNhan[]): Map<string, HoaDonGhiNhan> {
  const m = new Map<string, HoaDonGhiNhan>();
  ds.forEach((h) => {
    if (h?.id) m.set(h.id, h);
  });
  return m;
}

/** Một dòng cần điền số hóa đơn, gom từ bảng công nợ. */
export interface DongCanDien {
  khoa: string;
  tuNgay: string;
  denNgay: string;
  nhanDot: string;
  maBp: string;
  donVi: string;
  soDong: number;
  soLuong: number;
  thanhTien: number;
  /** Số app gợi ý — chỉ để điền sẵn, không phải số thật. */
  soGoiY: string;
  /** Đã điền và đã lưu chưa. */
  soDaGhi: string;
  ngayDaGhi: string;
  /**
   * Đơn này đã mang đi xuất hóa đơn chưa.
   *
   * Đúng khi ĐÃ TẢI TỆP TEMPLATE, hoặc khi đã có SỐ HÓA ĐƠN thật. Vế thứ hai
   * mới nhìn tưởng thừa nhưng không: không thể có số hóa đơn mà chưa xuất hóa
   * đơn. Thiếu nó thì mọi hóa đơn ghi từ trước lúc có mốc kết xuất đều rơi về
   * "chưa xuất", và sổ theo dõi mở ra trống trơn dù đã điền hàng chục số.
   */
  daKetXuat: boolean;
}

/**
 * Gom bảng công nợ thành danh sách hóa đơn cần điền.
 *
 * Mỗi (đợt × mã BP) một dòng, kèm tổng tiền để người điền đối chiếu với tờ hóa
 * đơn trong tay trước khi gõ số vào.
 */
export function dongCanDienHoaDon(
  dong: {
    ngayGiaoBia: string;
    maBp: string;
    donVi: string;
    soLuong: number;
    thanhTienSkb: number;
    soHoaDon: string;
  }[],
  dot: { tuNgay: string; denNgay: string; nhan: string }[],
  daGhi: Map<string, HoaDonGhiNhan>,
  bam: (s: string) => string,
): DongCanDien[] {
  const theoNhan = new Map<string, { tuNgay: string; denNgay: string }>();
  dot.forEach((d) => theoNhan.set(d.nhan, { tuNgay: d.tuNgay, denNgay: d.denNgay }));

  const gom = new Map<string, DongCanDien>();
  dong.forEach((r) => {
    const bien = theoNhan.get(r.ngayGiaoBia);
    if (!bien) return;
    const khoa = khoaHoaDon(bien.tuNgay, bien.denNgay, r.maBp || r.donVi, bam);
    let o = gom.get(khoa);
    if (!o) {
      const h = daGhi.get(khoa);
      o = {
        khoa,
        tuNgay: bien.tuNgay,
        denNgay: bien.denNgay,
        nhanDot: r.ngayGiaoBia,
        maBp: r.maBp,
        donVi: r.donVi,
        soDong: 0,
        soLuong: 0,
        thanhTien: 0,
        soGoiY: r.soHoaDon,
        soDaGhi: h?.soHoaDon || "",
        ngayDaGhi: h?.ngayHoaDon || "",
        daKetXuat:
          !!String(h?.ngayKetXuat || "").trim() ||
          !!String(h?.soHoaDon || "").trim(),
      };
      gom.set(khoa, o);
    }
    o.soDong += 1;
    o.soLuong += r.soLuong;
    o.thanhTien += r.thanhTienSkb;
  });

  return Array.from(gom.values());
}

/**
 * Hóa đơn đã ghi mà không còn khớp đợt nào đang khai.
 *
 * Xảy ra khi người dùng sửa lại biên đợt sau lúc đã điền số. Không tự xoá và
 * cũng không tự gán sang đợt khác — chỉ báo ra, để người biết mà quyết định.
 */
/**
 * Đánh dấu một loạt đơn là ĐÃ KẾT XUẤT, giữ nguyên số hóa đơn đã có.
 *
 * Trả về bản ghi để nơi gọi lưu xuống. CỐ Ý chép lại `soHoaDon` và
 * `ngayHoaDon` cũ thay vì để trống: bản ghi đi qua `merge` của Firestore, mà
 * một ngày nào đó đổi sang ghi đè thì để trống ở đây sẽ xoá sạch số đã điền.
 */
export function danhDauKetXuat(
  ds: DongCanDien[],
  luc: string,
): HoaDonGhiNhan[] {
  return ds.map((d) => ({
    id: d.khoa,
    tuNgay: d.tuNgay,
    denNgay: d.denNgay,
    maBp: d.maBp,
    donVi: d.donVi,
    soHoaDon: d.soDaGhi,
    ngayHoaDon: d.ngayDaGhi,
    ngayKetXuat: luc,
  }));
}

/**
 * Đưa một đơn NGƯỢC về "chưa xuất".
 *
 * Bấm nhầm nút tải tệp là đơn nhảy sang tab kia; không có đường lui thì phải
 * đi sửa thẳng dữ liệu. Xoá bằng chuỗi rỗng chứ không xoá hẳn trường, vì bản
 * ghi đi qua `merge` — `merge` không bỏ được trường.
 */
export function boDauKetXuat(d: DongCanDien): HoaDonGhiNhan {
  return {
    id: d.khoa,
    tuNgay: d.tuNgay,
    denNgay: d.denNgay,
    maBp: d.maBp,
    donVi: d.donVi,
    soHoaDon: d.soDaGhi,
    ngayHoaDon: d.ngayDaGhi,
    ngayKetXuat: "",
  };
}

/* ------------------------------------------------------------------ */
/*  ĐỢT HIỆU LỰC — đợt đã chốt trên máy chủ thắng đợt khai ở từng máy   */
/* ------------------------------------------------------------------ */

const ngayCong = (ymd: string, n: number): string => {
  const d = new Date(ymd + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * ĐỢT DÙNG ĐỂ DỰNG BẢNG CÔNG NỢ (anh Khoa 25/11/2026).
 *
 * Danh sách đợt khai lưu ở TỪNG TRÌNH DUYỆT (localStorage). Máy kế toán khai
 * 18–20/11 rồi kết xuất → hóa đơn lưu khoá theo "18–20". Máy admin khai một
 * đợt dài 15.10–21.11 → khoá lệch: bảng "chờ điền số" trống trơn, còn thẻ
 * "Chưa xuất" coi mọi chuyến đã xuất là CHƯA xuất → nguy cơ xuất trùng.
 *
 * Nên: đợt của hóa đơn ĐÃ kết xuất / đã có số (bản còn hiệu lực) là đợt CỐ
 * ĐỊNH, máy nào cũng thấy như nhau. Đợt khai ở máy chỉ còn phủ những ngày
 * CHƯA thuộc đợt cố định nào (cắt bỏ phần chồng).
 */
export function dotHieuLuc(
  hoaDon: readonly HoaDonGhiNhan[],
  dotKhai: readonly { id: string; tuNgay: string; denNgay: string }[],
): { id: string; tuNgay: string; denNgay: string }[] {
  const coDinh = new Map<string, { id: string; tuNgay: string; denNgay: string }>();
  hoaDon.forEach((h) => {
    if (!h || h.biThayTheBoi) return;
    if (!String(h.ngayKetXuat || "").trim() && !String(h.soHoaDon || "").trim()) return;
    const tuNgay = String(h.tuNgay || "").slice(0, 10);
    const denNgay = String(h.denNgay || "").slice(0, 10);
    if (!tuNgay || !denNgay || denNgay < tuNgay) return;
    const k = `${tuNgay}|${denNgay}`;
    if (!coDinh.has(k)) coDinh.set(k, { id: `chot-${k}`, tuNgay, denNgay });
  });
  const chot = Array.from(coDinh.values()).sort((a, b) => a.tuNgay.localeCompare(b.tuNgay));

  const ra = [...chot];
  dotKhai.forEach((d) => {
    let doan: { tu: string; den: string }[] = [{ tu: d.tuNgay.slice(0, 10), den: d.denNgay.slice(0, 10) }];
    chot.forEach((c) => {
      const moi: { tu: string; den: string }[] = [];
      doan.forEach((x) => {
        if (c.denNgay < x.tu || c.tuNgay > x.den) {
          moi.push(x);
          return;
        }
        if (x.tu < c.tuNgay) moi.push({ tu: x.tu, den: ngayCong(c.tuNgay, -1) });
        if (x.den > c.denNgay) moi.push({ tu: ngayCong(c.denNgay, 1), den: x.den });
      });
      doan = moi;
    });
    doan.forEach((x, i) => {
      if (x.tu > x.den) return;
      if (ra.some((r) => !(r.denNgay < x.tu || r.tuNgay > x.den))) return;
      ra.push({ id: doan.length > 1 ? `${d.id}-${i}` : d.id, tuNgay: x.tu, denNgay: x.den });
    });
  });
  return ra.sort((a, b) => a.tuNgay.localeCompare(b.tuNgay));
}

