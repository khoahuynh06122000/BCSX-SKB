/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * HÓA ĐƠN THEO CHUYẾN (anh Khoa 08/12/2026) — thay cách "đợt × đơn vị".
 *
 * Trước: một tờ hóa đơn = mọi dòng xuất kho của một đơn vị trong khoảng ngày
 * của tờ. Phiếu xuất NHẬP LÙI NGÀY vào khoảng của một tờ đã phát hành (vd phiếu
 * 25/11 lập ngày 06/12, sau khi #313 đợt 23–25/11 đã phát hành) bị app tính
 * luôn vào tờ đó — nằm ở "Đã xuất" dù tờ thật không có, và không bao giờ được
 * xuất hóa đơn.
 *
 * Nay: tờ ghi ĐÚNG các chuyến có trong tệp TEMPLATE lúc tải (`chuyen`). Dòng
 * xuất kho thuộc tờ nào thì theo chuyến của nó. Dòng không thuộc tờ nào là
 * "Chưa xuất" — ở BẤT KỲ ngày nào, không cần khai đợt. Người làm hóa đơn tích
 * chọn chuyến, app gom mỗi đơn vị (mã BP) thành một tờ.
 *
 * Phân bổ một dòng (đơn vị u, chuyến m, ngày n) vào tờ:
 *   1. Tờ còn hiệu lực của u có m trong `chuyen`.
 *   2. Dòng điều chỉnh công nợ KIỂU CŨ (không có chuyến gốc): tờ của u có
 *      khoảng chứa n. Dòng của hóa đơn thay thế thì có chuyến gốc, và tờ của
 *      đơn vị nhận đã ghi chuyến đó (bước 1) — không có trong tờ nào nghĩa là
 *      chưa xuất, đừng nhét vào một tờ đã phát hành chỉ vì trùng ngày.
 *   3. Tờ CŨ của u (chưa có `chuyen`) có khoảng chứa n.
 *   Không khớp → chưa xuất.
 */

import type { Partner, Product, Transaction } from "../types";
import {
  billableTransactions,
  dungBangCongNo,
  nhanNgayGiao,
  tenTrenHoaDon,
  type BangCongNo,
  type DongCongNo,
} from "./congNo";
import { breakdown, invoiceUnitOf, PRICE_TABLE } from "./invoice";
import { maChungTuCuaDong } from "../anh/moHinh";
import { khoaHoaDon, type HoaDonGhiNhan } from "./hoaDon";

/** Mã chuyến của một dòng: dòng điều chỉnh có chuyến gốc → chuyến gốc. */
export function maChuyenHoaDon(
  t: Pick<Transaction, "id" | "type" | "slipCode" | "referenceGroupId" | "dieuChinh">,
): string {
  const goc = String(t.dieuChinh?.chungTuGoc || "").trim();
  return goc || maChungTuCuaDong(t);
}

/** Tờ còn hiệu lực: chưa bị thay thế, và đã tải tệp hoặc đã có số. */
export function hoaDonHieuLuc(h: HoaDonGhiNhan | null | undefined): h is HoaDonGhiNhan {
  return (
    !!h &&
    !h.biThayTheBoi &&
    (!!String(h.ngayKetXuat || "").trim() || !!String(h.soHoaDon || "").trim())
  );
}

/** Khoá đơn vị của tờ: mã BP, đơn vị chưa có mã thì tên. */
export const khoaDonViHoaDon = (h: Pick<HoaDonGhiNhan, "maBp" | "donVi">): string =>
  h.maBp || h.donVi;

export interface DonViHoaDon {
  maBp: string;
  /** Tên trên hóa đơn (pháp nhân, vd "BNC"). */
  donVi: string;
  khoa: string;
}

export function donViHoaDonCua(
  t: Pick<Transaction, "partnerId" | "partnerName">,
  doiTac: ReadonlyMap<string, Partner>,
): DonViHoaDon {
  const dt = doiTac.get(t.partnerId);
  const donVi = tenTrenHoaDon(dt?.name || t.partnerName || "(không rõ)");
  const maBp = dt?.sapCode || "";
  return { maBp, donVi, khoa: maBp || donVi };
}

const ngay10 = (s: unknown) => String(s ?? "").slice(0, 10);

/** Dòng lên được hóa đơn: OUT đã giao xong, không phải trả bia về nhà máy. */
export function giaoDichBanDuoc(
  transactions: Transaction[],
  partners: Partner[],
): Transaction[] {
  const doiTac = new Map(partners.map((p) => [p.id, p]));
  return billableTransactions(transactions).filter(
    (t) => doiTac.get(t.partnerId)?.type !== "SUPPLIER",
  );
}

export interface PhanBoHoaDon {
  /** id tờ → dòng xuất kho của tờ. */
  theoHoaDon: Map<string, Transaction[]>;
  /** Dòng chưa thuộc tờ nào. */
  chuaXuat: Transaction[];
}

/** Xếp tờ theo lúc tải tệp: tờ cũ được ưu tiên khi hai tờ cùng khớp. */
const thuTuTo = (a: HoaDonGhiNhan, b: HoaDonGhiNhan) =>
  String(a.ngayKetXuat || a.updatedAt || "").localeCompare(
    String(b.ngayKetXuat || b.updatedAt || ""),
  ) || a.id.localeCompare(b.id);

export function phanBoGiaoDich(
  banDuoc: Transaction[],
  partners: Partner[],
  hoaDon: HoaDonGhiNhan[],
): PhanBoHoaDon {
  const doiTac = new Map(partners.map((p) => [p.id, p]));
  const hl = hoaDon.filter(hoaDonHieuLuc).sort(thuTuTo);

  const theoChuyen = new Map<string, string>();
  const theoDonVi = new Map<string, HoaDonGhiNhan[]>();
  hl.forEach((h) => {
    const u = khoaDonViHoaDon(h);
    (h.chuyen || []).forEach((m) => {
      const k = `${u}|${m}`;
      if (!theoChuyen.has(k)) theoChuyen.set(k, h.id);
    });
    const ds = theoDonVi.get(u);
    if (ds) ds.push(h);
    else theoDonVi.set(u, [h]);
  });

  const trongKhoang = (h: HoaDonGhiNhan, n: string) =>
    n >= ngay10(h.tuNgay) && n <= ngay10(h.denNgay);

  const theoHoaDon = new Map<string, Transaction[]>();
  const chuaXuat: Transaction[] = [];
  banDuoc.forEach((t) => {
    const u = donViHoaDonCua(t, doiTac).khoa;
    const n = ngay10(t.date);
    let id = theoChuyen.get(`${u}|${maChuyenHoaDon(t)}`);
    const ds = theoDonVi.get(u) || [];
    if (!id && t.dieuChinh && !t.dieuChinh.chungTuGoc) id = ds.find((h) => trongKhoang(h, n))?.id;
    if (!id) id = ds.find((h) => !Array.isArray(h.chuyen) && trongKhoang(h, n))?.id;
    if (!id) {
      chuaXuat.push(t);
      return;
    }
    const cu = theoHoaDon.get(id);
    if (cu) cu.push(t);
    else theoHoaDon.set(id, [t]);
  });
  return { theoHoaDon, chuaXuat };
}

/**
 * Dòng sheet Chốt của MỘT tờ, dựng từ đúng các dòng xuất kho của tờ.
 * Nhãn "Ngày giao bia" theo khoảng ghi trên tờ.
 */
export function dongCuaHoaDon(
  h: HoaDonGhiNhan,
  giaoDich: Transaction[],
  products: Product[],
  partners: Partner[],
): DongCongNo[] {
  if (!giaoDich.length) return [];
  const ngays = giaoDich.map((t) => ngay10(t.date)).filter(Boolean);
  const tu = [ngay10(h.tuNgay), ...ngays].filter(Boolean).sort()[0];
  const den = [ngay10(h.denNgay), ...ngays].filter(Boolean).sort().slice(-1)[0];
  const so = String(h.soHoaDon || "").trim();
  const bang = dungBangCongNo({
    transactions: giaoDich,
    products,
    partners,
    dot: [{ id: h.id, tuNgay: tu, denNgay: den }],
    tienToHoaDon: "",
    soHoaDonBatDau: 0,
    hoaDonThat: so
      ? new Map([
          [
            [tu, den, khoaDonViHoaDon(h)].join("|"),
            { soHoaDon: so, ngayHoaDon: ngay10(h.ngayHoaDon) || ngay10(h.denNgay) },
          ],
        ])
      : undefined,
  });
  const nhan = nhanNgayGiao(ngay10(h.tuNgay), ngay10(h.denNgay));
  return bang.dong.map((d) => ({ ...d, ngayGiaoBia: nhan, soHoaDon: so, khoaHoaDon: h.id }));
}

/** Dòng Chốt của mọi tờ còn hiệu lực, tra theo id tờ. */
export function dongTheoHoaDon(input: {
  transactions: Transaction[];
  products: Product[];
  partners: Partner[];
  hoaDon: HoaDonGhiNhan[];
}): { theoId: Map<string, DongCongNo[]>; phanBo: PhanBoHoaDon } {
  const phanBo = phanBoGiaoDich(
    giaoDichBanDuoc(input.transactions, input.partners),
    input.partners,
    input.hoaDon,
  );
  const theoId = new Map<string, DongCongNo[]>();
  input.hoaDon.filter(hoaDonHieuLuc).forEach((h) => {
    theoId.set(
      h.id,
      dongCuaHoaDon(h, phanBo.theoHoaDon.get(h.id) || [], input.products, input.partners),
    );
  });
  return { theoId, phanBo };
}

/* ------------------------------------------------------------------ */
/*  CHUYẾN CHƯA XUẤT HÓA ĐƠN                                           */
/* ------------------------------------------------------------------ */

export interface ChuyenChuaXuat {
  /** `<khoá đơn vị>|<mã chuyến>` — duy nhất. */
  khoa: string;
  ma: string;
  /** yyyy-MM-dd — ngày giao (sớm nhất trong chuyến). */
  ngay: string;
  /** Nơi nhận (bộ phận), vd "BNC · 1901". */
  noiNhan: string;
  maBp: string;
  donVi: string;
  khoaDonVi: string;
  dong: { ten: string; soLuong: number; dvt: "LIT" | "LON" }[];
  soLuong: number;
  /** Thành tiền SKB → DNC, trước thuế. */
  thanhTien: number;
  giaoDich: Transaction[];
  /**
   * Ngày giao nằm trong khoảng của một tờ ĐÃ phát hành cùng đơn vị: phiếu nhập
   * lùi ngày sau khi tờ đó đã xuất. Báo ra để người làm biết là hóa đơn bổ sung.
   */
  nhapSau?: { soHoaDon: string; nhanDot: string };
  /**
   * Số dòng của CÙNG chuyến còn đang đi đường. Xuất hóa đơn lúc này thì phần
   * xác nhận sau sẽ chui vào tờ đã phát hành, nên chưa cho chọn.
   */
  conDiDuong?: number;
}

/** Mã chuyến → số dòng xuất còn đang đi đường. */
export function chuyenConDiDuong(transactions: readonly Transaction[]): Map<string, number> {
  const m = new Map<string, number>();
  transactions.forEach((t) => {
    if (t.type !== "OUT" || t.status !== "in_transit") return;
    const ma = maChuyenHoaDon(t);
    m.set(ma, (m.get(ma) || 0) + 1);
  });
  return m;
}

export function chuyenChuaXuat(
  chuaXuat: Transaction[],
  products: Product[],
  partners: Partner[],
  hoaDon: HoaDonGhiNhan[],
  /** Từ `chuyenConDiDuong`. Không truyền thì không đánh dấu. */
  diDuong: ReadonlyMap<string, number> = new Map(),
): ChuyenChuaXuat[] {
  const doiTac = new Map(partners.map((p) => [p.id, p]));
  const sanPham = new Map(products.map((p) => [p.id, p]));
  const hl = hoaDon.filter(hoaDonHieuLuc).sort(thuTuTo);
  const m = new Map<string, ChuyenChuaXuat>();

  chuaXuat.forEach((t) => {
    const dv = donViHoaDonCua(t, doiTac);
    const ma = maChuyenHoaDon(t);
    const k = `${dv.khoa}|${ma}`;
    const n = ngay10(t.date);
    let c = m.get(k);
    if (!c) {
      c = {
        khoa: k,
        ma,
        ngay: n,
        noiNhan: doiTac.get(t.partnerId)?.name || t.partnerName || t.partnerId,
        maBp: dv.maBp,
        donVi: dv.donVi,
        khoaDonVi: dv.khoa,
        dong: [],
        soLuong: 0,
        thanhTien: 0,
        giaoDich: [],
      };
      m.set(k, c);
    }
    if (n && n < c.ngay) c.ngay = n;
    if (!t.dieuChinh) c.noiNhan = doiTac.get(t.partnerId)?.name || t.partnerName || c.noiNhan;
    const p = sanPham.get(t.productId);
    const ten = p?.name || t.productName || t.productId;
    const dvt = invoiceUnitOf(p?.category || t.category);
    const sl = Number(t.quantity) || 0;
    const cu = c.dong.find((x) => x.ten === ten);
    if (cu) cu.soLuong += sl;
    else c.dong.push({ ten, soLuong: sl, dvt });
    c.soLuong += sl;
    c.thanhTien += breakdown(sl, PRICE_TABLE[dvt].skbToDnc).amount;
    c.giaoDich.push(t);
  });

  return [...m.values()]
    .map((c) => ({ ...c, dong: c.dong.filter((x) => Math.abs(x.soLuong) > 1e-9) }))
    // Chuyến cộng lại bằng 0 (dời hết sang đơn vị khác) không còn gì để xuất.
    .filter((c) => c.dong.length > 0)
    .map((c) => (diDuong.has(c.ma) ? { ...c, conDiDuong: diDuong.get(c.ma) } : c))
    .map((c) => {
      const to = hl.find(
        (h) =>
          khoaDonViHoaDon(h) === c.khoaDonVi &&
          c.ngay >= ngay10(h.tuNgay) &&
          c.ngay <= ngay10(h.denNgay),
      );
      return to
        ? {
            ...c,
            nhapSau: {
              soHoaDon: String(to.soHoaDon || "").trim(),
              nhanDot: nhanNgayGiao(ngay10(to.tuNgay), ngay10(to.denNgay)),
            },
          }
        : c;
    })
    .sort(
      (a, b) =>
        a.ngay.localeCompare(b.ngay) ||
        a.donVi.localeCompare(b.donVi, "vi") ||
        a.noiNhan.localeCompare(b.noiNhan, "vi") ||
        a.ma.localeCompare(b.ma),
    );
}

/**
 * Chuyến của một tờ mà ngày giao rơi vào khoảng của một tờ KHÁC cùng đơn vị đã
 * kết xuất TRƯỚC — tức đơn nhập lùi ngày, được gộp vào tờ này như hóa đơn bổ
 * sung. Dùng để ghi chú dưới số hóa đơn, khỏi tưởng đơn đó bị bỏ sót.
 */
export function chuyenBoSungCuaTo(
  h: HoaDonGhiNhan,
  gd: Transaction[],
  hoaDon: HoaDonGhiNhan[],
  products: Product[],
): { ngay: string; moTa: string; soHoaDonCu: string }[] {
  const sanPham = new Map(products.map((p) => [p.id, p]));
  const khac = hoaDon.filter(
    (x) =>
      hoaDonHieuLuc(x) &&
      x.id !== h.id &&
      khoaDonViHoaDon(x) === khoaDonViHoaDon(h) &&
      String(x.ngayKetXuat || "") < String(h.ngayKetXuat || "9999"),
  );
  const theoMa = new Map<string, Transaction[]>();
  gd.forEach((t) => {
    const ma = maChuyenHoaDon(t);
    theoMa.set(ma, [...(theoMa.get(ma) || []), t]);
  });
  const kq: { ngay: string; moTa: string; soHoaDonCu: string }[] = [];
  theoMa.forEach((ds) => {
    const ngay = ds.map((t) => ngay10(t.date)).filter(Boolean).sort()[0] || "";
    const to = khac.find((x) => ngay >= ngay10(x.tuNgay) && ngay <= ngay10(x.denNgay));
    if (!to) return;
    const cong = new Map<string, number>();
    ds.forEach((t) => {
      const p = sanPham.get(t.productId);
      const dvt = invoiceUnitOf(p?.category || t.category) === "LIT" ? "L" : "lon";
      const ten = `${p?.name || t.productName || t.productId}|${dvt}`;
      cong.set(ten, (cong.get(ten) || 0) + (Number(t.quantity) || 0));
    });
    const moTa = [...cong.entries()]
      .filter(([, sl]) => Math.abs(sl) > 1e-9)
      .map(([k, sl]) => {
        const [ten, dvt] = k.split("|");
        return `${Math.round(sl * 10) / 10} ${dvt} ${ten.replace(/^Bia\s+/i, "")}`;
      })
      .join(", ");
    if (moTa) kq.push({ ngay, moTa, soHoaDonCu: String(to.soHoaDon || "").trim() || nhanNgayGiao(ngay10(to.tuNgay), ngay10(to.denNgay)) });
  });
  return kq.sort((a, b) => a.ngay.localeCompare(b.ngay));
}

/* ------------------------------------------------------------------ */
/*  LẬP TỜ MỚI TỪ CÁC CHUYẾN ĐÃ CHỌN                                    */
/* ------------------------------------------------------------------ */

/** Khoá chưa có tờ còn hiệu lực nào giữ: `goc`, rồi `goc-2`, `goc-3`… */
export function khoaConTrong(goc: string, dangDung: ReadonlySet<string>): string {
  let id = goc;
  for (let i = 2; dangDung.has(id); i += 1) id = `${goc}-${i}`;
  return id;
}

/**
 * Mỗi đơn vị (mã BP) một tờ; khoảng ngày = ngày sớm nhất → muộn nhất của các
 * chuyến chọn. Khoá như cũ (`khoaHoaDon`); trùng một tờ CÒN HIỆU LỰC (hóa đơn
 * bổ sung cùng khoảng) thì thêm hậu tố `-2`, `-3`… Tờ đã đưa về "chưa xuất"
 * (hết hiệu lực) thì dùng lại khoá đó.
 */
export function lapHoaDonMoi(
  chon: ChuyenChuaXuat[],
  hoaDon: HoaDonGhiNhan[],
  bam: (s: string) => string,
  luc: string,
): HoaDonGhiNhan[] {
  const dangDung = new Set(hoaDon.filter(hoaDonHieuLuc).map((h) => h.id));
  const gom = new Map<string, ChuyenChuaXuat[]>();
  chon.forEach((c) => {
    const ds = gom.get(c.khoaDonVi);
    if (ds) ds.push(c);
    else gom.set(c.khoaDonVi, [c]);
  });
  const ra: HoaDonGhiNhan[] = [];
  [...gom.entries()]
    .sort((a, b) => a[1][0].donVi.localeCompare(b[1][0].donVi, "vi"))
    .forEach(([khoaDv, ds]) => {
      const ngays = ds.map((c) => c.ngay).sort();
      const tuNgay = ngays[0];
      const denNgay = ngays[ngays.length - 1];
      const id = khoaConTrong(khoaHoaDon(tuNgay, denNgay, khoaDv, bam), dangDung);
      dangDung.add(id);
      ra.push({
        id,
        tuNgay,
        denNgay,
        maBp: ds[0].maBp,
        donVi: ds[0].donVi,
        soHoaDon: "",
        ngayHoaDon: "",
        ngayKetXuat: luc,
        chuyen: [...new Set(ds.map((c) => c.ma))],
      });
    });
  return ra;
}

/** Bảng Chốt của các tờ sắp lập — để dựng tệp TEMPLATE và tệp công nợ. */
export function bangCuaToMoi(
  toMoi: HoaDonGhiNhan[],
  chon: ChuyenChuaXuat[],
  products: Product[],
  partners: Partner[],
): DongCongNo[] {
  const dong: DongCongNo[] = [];
  toMoi.forEach((h) => {
    const gd = chon
      .filter((c) => c.khoaDonVi === khoaDonViHoaDon(h))
      .flatMap((c) => c.giaoDich);
    dong.push(...dongCuaHoaDon(h, gd, products, partners));
  });
  return dong.map((d, i) => ({ ...d, stt: i + 1 }));
}

/** Gom tổng cho một bảng dòng Chốt (dùng khi nối nhiều tờ thành một bảng). */
export function bangTuDong(dong: DongCongNo[]): BangCongNo {
  const cong = (f: (r: DongCongNo) => number) => dong.reduce((s, r) => s + f(r), 0);
  const nhan = [...new Set(dong.map((d) => d.ngayGiaoBia))];
  return {
    dong,
    theoDot: nhan.map((n) => {
      const cua = dong.filter((r) => r.ngayGiaoBia === n);
      return {
        dotId: n,
        nhanNgayGiao: n,
        soDong: cua.length,
        soDonVi: new Set(cua.map((r) => r.maBp || r.donVi)).size,
        soHoaDon: new Set(cua.map((r) => r.khoaHoaDon || r.soHoaDon)).size,
        soLuong: cua.reduce((s, r) => s + r.soLuong, 0),
        thanhTienSkb: cua.reduce((s, r) => s + r.thanhTienSkb, 0),
        sauThueSkb: cua.reduce((s, r) => s + r.sauThueSkb, 0),
        thanhTienDnc: cua.reduce((s, r) => s + r.thanhTienDnc, 0),
        sauThueDnc: cua.reduce((s, r) => s + r.sauThueDnc, 0),
      };
    }),
    theoDonVi: [],
    canhBao: [],
    tong: {
      soDong: dong.length,
      soLuong: cong((r) => r.soLuong),
      thanhTienSkb: cong((r) => r.thanhTienSkb),
      vatSkb: cong((r) => r.vatSkb),
      sauThueSkb: cong((r) => r.sauThueSkb),
      thanhTienDnc: cong((r) => r.thanhTienDnc),
      vatDnc: cong((r) => r.vatDnc),
      sauThueDnc: cong((r) => r.sauThueDnc),
    },
    soHoaDonTiepTheo: 0,
    chuaCoSoThat: 0,
  };
}

/**
 * Tiền tố đang dùng, vd `C26TKB#`: lấy theo tờ có ngày hóa đơn MỚI NHẤT. Sang
 * năm ký hiệu hóa đơn đổi, điền số đầu tiên của năm mới là gợi ý chạy theo.
 */
export function tienToHoaDon(hoaDon: HoaDonGhiNhan[], macDinh: string): string {
  let ngay = "";
  let kq = macDinh;
  hoaDon.forEach((h) => {
    const m = /^(.*\D)\d+$/.exec(String(h.soHoaDon || "").trim());
    const n = ngay10(h.ngayHoaDon);
    if (m && n >= ngay) {
      ngay = n;
      kq = m[1];
    }
  });
  return kq;
}

/**
 * Số hóa đơn bị dùng hai lần: trùng trong lượt đang lưu, hoặc trùng một tờ khác
 * đã ghi (kể cả tờ đã bị thay thế). Rỗng = không trùng.
 */
export function soHoaDonTrung(
  sapLuu: readonly Pick<HoaDonGhiNhan, "id" | "soHoaDon">[],
  tatCa: readonly HoaDonGhiNhan[],
): string[] {
  const chuan = (s: unknown) => String(s || "").trim().toUpperCase();
  const dangLuu = new Set(sapLuu.map((h) => h.id));
  const daCo = new Set(
    tatCa.flatMap((h) => [
      ...(dangLuu.has(h.id) ? [] : [chuan(h.soHoaDon)]),
      ...(h.thayTheCho || []).map((x) => chuan(x.soHoaDon)),
    ]),
  );
  const trung = new Set<string>();
  sapLuu.forEach((h) => {
    const s = chuan(h.soHoaDon);
    if (!s) return;
    if (daCo.has(s)) trung.add(h.soHoaDon.trim());
    daCo.add(s);
  });
  return [...trung];
}

/**
 * Số gợi ý kế tiếp: số lớn nhất đã ghi (cùng tiền tố) + 1. Chỉ để điền sẵn ô.
 */
export function soGoiYKeTiep(hoaDon: HoaDonGhiNhan[], tienTo: string): number {
  let max = 0;
  hoaDon.forEach((h) => {
    const s = String(h.soHoaDon || "").trim();
    if (!s.startsWith(tienTo)) return;
    const n = Number(s.slice(tienTo.length).replace(/\D/g, ""));
    if (Number.isFinite(n) && n > max) max = n;
  });
  return max + 1;
}
