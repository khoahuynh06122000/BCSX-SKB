/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * THEO DÕI ĐƠN CỦA BNC
 *
 * BNC là khu du lịch, và là nơi nhận phần lớn sản lượng. Với SAP thì cả khu
 * chỉ là MỘT khách hàng mã `AD0103` — file công nợ vì vậy chỉ có đúng một dòng
 * "BNC" cho mỗi mặt hàng (xem `congNo.ts`). Nhìn vào đó thì không ai biết
 * trong khu, quán nào uống bao nhiêu.
 *
 * Phân hệ này nhìn theo chiều ngược lại: TÁCH ra tới từng bộ phận. Hai cách
 * nhìn cùng đúng và phục vụ hai việc khác nhau — một cái để xuất hóa đơn cho
 * pháp nhân, một cái để biết bia đi đâu trong khu.
 *
 * ĐƠN VỊ ĐO. Bia hơi tính theo lít, bia lon tính theo lon; cộng thẳng hai loại
 * vào nhau là con số vô nghĩa. Nên giữ riêng hai cột, và thêm một cột "lít quy
 * đổi" (lon × dung tích) chỉ dùng để XẾP HẠNG các bộ phận với nhau.
 *
 * HAO HỤT tính riêng, không trộn vào sản lượng giao. Một keg giao thực tế 20,6
 * lít nhưng biên bản ghi tròn 20 — phần 0,6 lít đó là hao hụt của mình, không
 * phải bia bộ phận nhận được.
 */

import type { Product, Transaction } from "../types";
import {
  laBoPhanBNC as laBoPhanBNCGoc,
  nhomCuaBoPhan,
  NHOM_BNC,
  type MaNhomBNC,
} from "./nhomBNC";
import { diaDiemTuGhiChu } from "./ghiChu";
import { maChuyenHoaDon } from "./hoaDonTheoChuyen";

// Định nghĩa nhóm và cách nhận ra bộ phận của BNC nằm ở `nhomBNC.ts` — một nơi
// duy nhất, để ô chọn khi lập đơn và báo cáo này không bao giờ chia khác nhau.
export const laBoPhanBNC = laBoPhanBNCGoc;

export interface DonBNC {
  /** `mã chuyến|đơn vị`: một chuyến đổi đơn vị nhận thì tách làm hai đơn. */
  id: string;
  /** yyyy-MM-dd */
  ngay: string;
  partnerId: string;
  boPhan: string;
  /** Một trong bốn nhóm của BNC: Nội bộ, Ngoại giao, HTKD, Chi phí khác. */
  nhom: MaNhomBNC;
  /** Số mặt hàng trong đơn. */
  soMatHang: number;
  soLuongLit: number;
  soLuongLon: number;
  /** Lít quy đổi, chỉ để so sánh giữa các bộ phận. */
  litQuyDoi: number;
  haoHut: number;
  /** `di_duong` = chờ ảnh biên bản; `hoan_tat` = đã ghi nhận. */
  trangThai: "di_duong" | "hoan_tat";
  coAnh: boolean;
  /**
   * Ảnh biên bản giao nhận của đơn, gộp từ mọi dòng trong đơn và bỏ trùng.
   *
   * Một đơn có nhiều mặt hàng, mà ảnh biên bản thì gắn vào TỪNG DÒNG giao dịch
   * — cùng một tờ biên bản được gắn lặp lại cho cả loạt dòng. Không bỏ trùng
   * thì bấm xem một đơn năm mặt hàng lại thấy đúng một tấm ảnh lặp năm lần.
   */
  anh: string[];
  /** Ghi chú của dòng đầu — mang thông tin chuyến, điểm nhận. */
  ghiChu: string;
}

/**
 * Một dòng chi tiết của bộ phận: ngày nào, bia gì, bao nhiêu.
 *
 * GIỮ NGUYÊN TỪNG GIAO DỊCH, không gộp các dòng cùng ngày cùng mặt hàng.
 *
 * Một điểm bán có thể nhận HAI CHUYẾN trong cùng một ngày — NH 1901 ngày 12.09
 * nhận 61,8 lít rồi 123,6 lít, hai biên bản riêng, hai lần ký riêng. Gộp lại
 * thành một dòng 185,4 thì đối chiếu với tập biên bản giấy không ra, mà nhìn
 * bảng cũng không biết hôm ấy xe chạy mấy lần.
 */
export interface DongChiTietBoPhan {
  /** yyyy-MM-dd */
  ngay: string;
  /**
   * Điểm nhận thật, đọc từ ghi chú (VMT, Draff Bia...).
   *
   * Rỗng khi ghi chú không mang điểm nhận — dòng điền tay chẳng hạn. Với Nội
   * bộ thì không cần vì điểm bán chính là đơn vị nhận; ba phần còn lại đều dồn
   * về MỘT đơn vị nên đây là thứ duy nhất cho biết bia đi tới đâu.
   */
  diaDiem: string;
  tenHang: string;
  /** "Lít" hoặc "Lon" — đơn vị của chính mặt hàng đó. */
  dvt: string;
  soLuong: number;
}

export interface TongBoPhan {
  partnerId: string;
  boPhan: string;
  nhom: MaNhomBNC;
  soDon: number;
  soLuongLit: number;
  soLuongLon: number;
  litQuyDoi: number;
  haoHut: number;
  /** Ngày nhận gần nhất, yyyy-MM-dd. */
  lanCuoi: string;
  /** Đơn còn đang đi đường, chưa có biên bản. */
  donChuaXong: number;
  /** Từng lần nhận, mỗi giao dịch một dòng, mới nhất trước. */
  chiTiet: DongChiTietBoPhan[];
}

/**
 * Tổng của một nhóm.
 *
 * Luôn có đủ bốn nhóm, kể cả nhóm không phát sinh gì trong khoảng ngày đang
 * xem: nhóm vắng mặt và nhóm bằng không là hai chuyện khác nhau, mà bảng thiếu
 * hẳn một dòng thì người xem tưởng nhóm đó không tồn tại.
 */
export interface TongNhom {
  nhom: MaNhomBNC;
  ten: string;
  soBoPhan: number;
  soDon: number;
  soLuongLit: number;
  soLuongLon: number;
  litQuyDoi: number;
  haoHut: number;
}

export interface BangBNC {
  don: DonBNC[];
  theoBoPhan: TongBoPhan[];
  theoNhom: TongNhom[];
  tong: {
    soDon: number;
    soBoPhan: number;
    soLuongLit: number;
    soLuongLon: number;
    litQuyDoi: number;
    haoHut: number;
    donChuaXong: number;
    /** Đơn đã hoàn tất nhưng không có tấm ảnh nào — thiếu chứng từ. */
    donThieuAnh: number;
  };
}

export interface BangBNCInput {
  transactions: Transaction[];
  products: Product[];
  /** `yyyy-MM-dd`, để trống là không chặn. */
  tuNgay: string;
  denNgay: string;
  /** Lọc đúng một bộ phận; để trống là lấy hết. */
  boPhan: string;
  /** Lọc đúng một nhóm; để trống là lấy hết. Lọc được cả nhóm lẫn bộ phận. */
  nhom?: MaNhomBNC | "";
  /** Tên bộ phận theo mã, lấy từ danh mục đơn vị. */
  tenBoPhan: Map<string, string>;
  /**
   * Ảnh biên bản của chuyến chứa dòng này — ảnh nằm ở bảng ảnh chứng từ
   * (src/anh), không nằm trên dòng giao dịch. Không truyền = không có ảnh.
   */
  anhCua?: (t: Transaction) => string[];
}

const ngayCua = (iso: string): string => String(iso ?? "").slice(0, 10);

/** Số lít thật của một dòng: lon quy về lít theo dung tích. */
export function litQuyDoiCuaDong(t: Transaction, p?: Product): number {
  const sl = Number(t.quantity) || 0;
  const ml = p?.capacityPerUnit ?? (t.category === "Lon" ? 330 : 1000);
  return (sl * ml) / 1000;
}

/**
 * Gom giao dịch của BNC thành đơn, rồi tổng theo bộ phận.
 *
 * Một đơn = một `referenceGroupId`, tức một chuyến giao — đúng nhóm mà tab Đơn
 * đi đường và phần nạp file BBGN đang dùng, nên hai màn hình đếm ra cùng một
 * con số. Dòng lẻ không có nhóm thì tự nó là một đơn.
 */
export function dungBangBNC(input: BangBNCInput): BangBNC {
  const sanPham = new Map<string, Product>();
  input.products.forEach((p) => sanPham.set(p.id, p));

  const tu = input.tuNgay.trim();
  const den = input.denNgay.trim();

  const trongKhoang = (t: Transaction) => {
    const n = ngayCua(t.date);
    if (tu && n < tu) return false;
    if (den && n > den) return false;
    return true;
  };

  const cua = input.transactions.filter(
    (t) =>
      laBoPhanBNC(t.partnerId) &&
      (!input.boPhan || t.partnerId === input.boPhan) &&
      (!input.nhom || nhomCuaBoPhan(t.partnerId) === input.nhom) &&
      (t.type === "OUT" || t.type === "LOSS") &&
      trongKhoang(t),
  );

  const gom = new Map<string, DonBNC>();

  cua.forEach((t) => {
    // Dòng của hóa đơn thay thế gắn về chuyến gốc; chuyến dời sang điểm bán
    // khác thì mỗi điểm bán một đơn, không trộn số của hai nơi.
    const khoa = `${maChuyenHoaDon(t)}|${t.partnerId}`;
    const sp = sanPham.get(t.productId);
    const lit = litQuyDoiCuaDong(t, sp);
    const laLon = (sp?.category ?? t.category) === "Lon";
    const sl = Number(t.quantity) || 0;

    let d = gom.get(khoa);
    if (!d) {
      d = {
        id: khoa,
        ngay: ngayCua(t.date),
        partnerId: t.partnerId,
        boPhan:
          input.tenBoPhan.get(t.partnerId) || t.partnerName || t.partnerId,
        // Bộ phận lạ vẫn phải có nhóm, nếu không sản lượng của nó biến mất
        // khỏi bảng nhóm trong khi tổng chung vẫn có.
        nhom: nhomCuaBoPhan(t.partnerId) ?? "NB",
        soMatHang: 0,
        soLuongLit: 0,
        soLuongLon: 0,
        litQuyDoi: 0,
        haoHut: 0,
        // Cả đơn coi là còn đi đường nếu CÓ BẤT KỲ dòng nào chưa xong: chưa
        // xong hết thì chưa xong, gọi là hoàn tất là báo thừa.
        trangThai: "hoan_tat",
        coAnh: false,
        anh: [],
        ghiChu: t.notes || "",
      };
      gom.set(khoa, d);
    }

    if (t.type === "LOSS") {
      d.haoHut += lit;
      return;
    }

    if (!t.dieuChinh) d.soMatHang += 1;
    if (laLon) d.soLuongLon += sl;
    else d.soLuongLit += sl;
    d.litQuyDoi += lit;
    if (t.status === "in_transit") d.trangThai = "di_duong";
    (input.anhCua?.(t) ?? []).forEach((u) => {
      const url = String(u ?? "").trim();
      if (url && !d!.anh.includes(url)) d!.anh.push(url);
    });
    d.coAnh = d.anh.length > 0;
  });

  // Chuyến dời hết sang nơi khác thì cộng lại bằng 0, không còn là một đơn.
  const conHang = (d: DonBNC) =>
    [d.soLuongLit, d.soLuongLon, d.haoHut].some((n) => Math.abs(n) > 1e-6);
  const don = Array.from(gom.values()).filter(conHang).sort(
    (a, b) => b.ngay.localeCompare(a.ngay) || a.boPhan.localeCompare(b.boPhan, "vi"),
  );

  const theo = new Map<string, TongBoPhan>();
  don.forEach((d) => {
    let o = theo.get(d.partnerId);
    if (!o) {
      o = {
        partnerId: d.partnerId,
        boPhan: d.boPhan,
        nhom: d.nhom,
        soDon: 0,
        soLuongLit: 0,
        soLuongLon: 0,
        litQuyDoi: 0,
        haoHut: 0,
        lanCuoi: "",
        donChuaXong: 0,
        chiTiet: [],
      };
      theo.set(d.partnerId, o);
    }
    o.soDon += 1;
    o.soLuongLit += d.soLuongLit;
    o.soLuongLon += d.soLuongLon;
    o.litQuyDoi += d.litQuyDoi;
    o.haoHut += d.haoHut;
    if (d.ngay > o.lanCuoi) o.lanCuoi = d.ngay;
    if (d.trangThai === "di_duong") o.donChuaXong += 1;
  });

  /*
   * CHI TIẾT DỰNG TỪ CHÍNH `cua` — danh sách giao dịch đã lọc ở trên.
   *
   * Không dựng lại từ `don` vì đơn chỉ giữ tổng lít và tổng lon, mất tên mặt
   * hàng. Đi thẳng từ giao dịch thì có đủ ngày, tên bia và số lượng.
   *
   * BỎ HAO HỤT khỏi chi tiết: đây là bảng "điểm bán đã nhận bao nhiêu", mà hao
   * hụt là phần mình chịu, không giao tới ai.
   */
  const gomChiTiet = new Map<string, DongChiTietBoPhan[]>();
  cua.forEach((t) => {
    if (t.type !== "OUT") return;
    const sp = sanPham.get(t.productId);
    const ds = gomChiTiet.get(t.partnerId) ?? [];
    ds.push({
      ngay: ngayCua(t.date),
      diaDiem: diaDiemTuGhiChu(t.notes),
      tenHang: sp?.name || t.productName || t.productId,
      dvt: (sp?.category ?? t.category) === "Lon" ? "Lon" : "Lít",
      soLuong: Number(t.quantity) || 0,
    });
    gomChiTiet.set(t.partnerId, ds);
  });

  theo.forEach((o, pid) => {
    o.chiTiet = (gomChiTiet.get(pid) ?? [])
      .slice()
      .sort(
        (a, b) =>
          b.ngay.localeCompare(a.ngay) || a.tenHang.localeCompare(b.tenHang),
      );
  });

  const theoBoPhan = Array.from(theo.values()).sort(
    (a, b) => b.litQuyDoi - a.litQuyDoi,
  );

  // Bốn nhóm luôn có mặt, dựng sẵn rồi cộng vào — thứ tự theo `NHOM_BNC` để
  // bảng nào cũng xếp Nội bộ, Ngoại giao, HTKD, Chi phí khác như nhau.
  const theoNhom: TongNhom[] = NHOM_BNC.map((n) => ({
    nhom: n.ma,
    ten: n.ten,
    soBoPhan: 0,
    soDon: 0,
    soLuongLit: 0,
    soLuongLon: 0,
    litQuyDoi: 0,
    haoHut: 0,
  }));
  const chiSoNhom = new Map<MaNhomBNC, TongNhom>(
    theoNhom.map((n) => [n.nhom, n]),
  );
  theoBoPhan.forEach((o) => {
    const n = chiSoNhom.get(o.nhom);
    if (!n) return;
    n.soBoPhan += 1;
    n.soDon += o.soDon;
    n.soLuongLit += o.soLuongLit;
    n.soLuongLon += o.soLuongLon;
    n.litQuyDoi += o.litQuyDoi;
    n.haoHut += o.haoHut;
  });

  return {
    don,
    theoBoPhan,
    theoNhom,
    tong: {
      soDon: don.length,
      soBoPhan: theoBoPhan.length,
      soLuongLit: don.reduce((s, d) => s + d.soLuongLit, 0),
      soLuongLon: don.reduce((s, d) => s + d.soLuongLon, 0),
      litQuyDoi: don.reduce((s, d) => s + d.litQuyDoi, 0),
      haoHut: don.reduce((s, d) => s + d.haoHut, 0),
      donChuaXong: don.filter((d) => d.trangThai === "di_duong").length,
      // Đã ghi nhận vào kho mà không có tấm ảnh nào là thiếu chứng từ — không
      // chặn được nữa vì hàng đã đi, nhưng phải đếm ra để còn đi đòi.
      donThieuAnh: don.filter((d) => d.trangThai === "hoan_tat" && !d.coAnh)
        .length,
    },
  };
}
