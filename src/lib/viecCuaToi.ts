/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * VIỆC ĐANG CHỜ NGƯỜI ĐANG ĐĂNG NHẬP (23/12/2026)
 *
 * Mở app là thấy ngay còn việc gì phải làm, bấm là tới đúng chỗ làm — thay cho
 * việc đi dò từng phân hệ trong menu. Hàm thuần, không đọc cơ sở dữ liệu.
 *
 * CHỈ LÀ LỐI VÀO, KHÔNG PHẢI LỚP QUYỀN: việc nào hiện ra đi theo `quyen.ts`,
 * còn bấm vào làm được hay không vẫn do màn đó và luật Firestore quyết.
 */

import type {
  DanhGiaSanXuat,
  ImportSlip,
  KiemKeBon,
  KiemKeKegLit,
  Transaction,
} from "../types";
import type { Quyen } from "./quyen";
import type { HoaDonGhiNhan } from "./hoaDon";
import { hoaDonHieuLuc } from "./hoaDonTheoChuyen";
import { laBanGhiThuVeVoKeg, laKiemKeDotXuat } from "./loBia";

export interface ViecCho {
  ma: string;
  tieuDe: string;
  moTa: string;
  so: number;
  /** Đơn vị của con số: "phiếu", "đơn", "bản"… */
  donVi: string;
  /** Chữ trên nút — nói đúng việc sẽ làm. */
  nut: string;
  tab: string;
  /** Mục con cần mở sẵn trong màn đó. */
  muc?: string;
  /** Để lâu hơn mức bình thường → đưa lên đầu, tô nhấn. */
  gap: boolean;
}

/** Số ngày (theo lịch) từ `tu` tới `den`, cả hai dạng yyyy-MM-dd. Ngày lạ → 0. */
export function soNgayCho(tu: string | undefined, den: string): number {
  const a = Date.parse(`${String(tu || "").slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${den.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

/** Phiếu nhập CÓ dòng hàng ở một trạng thái — khớp đúng danh sách ở màn duyệt. */
export function phieuODang(
  slips: readonly ImportSlip[],
  transactions: readonly Transaction[],
  trangThai: ImportSlip["status"],
): ImportSlip[] {
  const coHang = new Set<string>();
  transactions.forEach((t) => {
    if (t.type === "IN" && t.slipCode) coHang.add(t.slipCode);
  });
  return slips.filter((s) => s.status === trangThai && coHang.has(s.code));
}

/**
 * Tờ hóa đơn đã tải tệp mà chưa ghi số. Bỏ những tờ tải TRƯỚC tờ đầu tiên có
 * số: hồi đó chưa ghi số vào app nên trống là chuyện cũ, không phải việc chờ
 * (cùng quy tắc với bot canh báo).
 */
export function hoaDonChoSo(hoaDon: readonly HoaDonGhiNhan[]): HoaDonGhiNhan[] {
  const hl = hoaDon.filter((h) => hoaDonHieuLuc(h) && h.ngayKetXuat);
  const coSo = hl.filter((h) => h.soHoaDon?.trim()).map((h) => String(h.ngayKetXuat));
  if (!coSo.length) return [];
  const moc = coSo.reduce((a, b) => (a < b ? a : b));
  return hl.filter((h) => !h.soHoaDon?.trim() && String(h.ngayKetXuat) >= moc);
}

/**
 * Phiếu người này còn KÝ được: mỗi người chỉ ký một ô trên một phiếu, nên phiếu
 * mình trình (hoặc đã duyệt Rào 1) là việc của người khác (`kyPhieuNhap` chặn).
 */
export function phieuKyDuoc(ds: readonly ImportSlip[], uid: string): ImportSlip[] {
  return ds.filter((s) => !uid || (s.creatorSig?.uid !== uid && s.managerSig?.uid !== uid));
}

/** Biên bản kiểm kê do chính mình đếm thì người khác ký duyệt. */
const nguoiKhacDem = (uid: string) => (k: { nguoiLapSig?: { uid?: string } }) =>
  !uid || k.nguoiLapSig?.uid !== uid;

const choDuyet = (r: { approvalStatus?: string }) =>
  !r.approvalStatus || r.approvalStatus === "pending";

const cuNhat = (ds: (string | undefined)[]): string | undefined =>
  ds.filter((x): x is string => Boolean(x)).sort()[0];

export interface NguonViec {
  homNay: string;
  vaiTro: string;
  /** Tài khoản đang đăng nhập — bỏ những phiếu chính họ đã ký một ô. */
  uid: string;
  quyen: Quyen;
  slips: readonly ImportSlip[];
  transactions: readonly Transaction[];
  danhGia: readonly DanhGiaSanXuat[];
  kiemKeBon: readonly KiemKeBon[];
  kiemKeKeg: readonly KiemKeKegLit[];
  hoaDon: readonly HoaDonGhiNhan[];
  /** Đơn đi đường: mỗi đơn một ngày xuất. */
  donDiDuong: readonly { ngay: string }[];
  /** Chuyến chưa xuất hóa đơn: mỗi chuyến một ngày giao. */
  chuyenChuaXuat: readonly { ngay: string }[];
  soTaiKhoanChoDuyet: number;
}

export function viecChoLam(n: NguonViec): ViecCho[] {
  const { quyen: q, homNay } = n;
  const laAdmin = n.vaiTro === "OWNER";
  const ra: ViecCho[] = [];
  const cho = (ngay: string | undefined) => {
    const d = soNgayCho(ngay, homNay);
    return d > 0 ? `lâu nhất đã ${d} ngày` : "mới trong hôm nay";
  };
  const them = (v: ViecCho) => {
    if (v.so > 0) ra.push(v);
  };

  if (q.lapPhieuXuong) {
    const ds = phieuODang(n.slips, n.transactions, "tra_lai");
    them({
      ma: "tra-lai",
      tieuDe: "Phiếu bị trả lại, cần sửa",
      moTa: "Sửa số hoặc bổ sung ảnh rồi trình lại.",
      so: ds.length,
      donVi: "phiếu",
      nut: "Sửa phiếu",
      tab: "xuong",
      muc: "lap-phieu",
      gap: true,
    });
  }

  if (q.duyetXuong) {
    const ds = phieuKyDuoc(phieuODang(n.slips, n.transactions, "cho_ql_xuong"), n.uid);
    const chuaNhay = ds.filter((s) => !s.nhaySig).length;
    const ngay = cuNhat(ds.map((s) => s.date));
    them({
      ma: "duyet-xuong",
      tieuDe: "Phiếu giao bia chờ duyệt xuất xưởng",
      moTa:
        `${cho(ngay)[0].toUpperCase()}${cho(ngay).slice(1)}` +
        (laAdmin && chuaNhay ? `, ${chuaNhay} phiếu chưa ký nháy` : "") +
        ".",
      so: ds.length,
      donVi: "phiếu",
      nut: "Duyệt phiếu",
      tab: "ql-xuong",
      muc: "duyet",
      gap: soNgayCho(ngay, homNay) >= 2,
    });
  }

  if (q.duyetKhoTong) {
    const ds = phieuKyDuoc(phieuODang(n.slips, n.transactions, "cho_kho_tong"), n.uid);
    const ngay = cuNhat(ds.map((s) => s.date));
    them({
      ma: "nhan-kho",
      tieuDe: "Bia từ xưởng chờ kho tổng ký nhận",
      moTa: `Ký nhận xong hàng mới vào tồn, ${cho(ngay)}.`,
      so: ds.length,
      donVi: "phiếu",
      nut: "Nhận hàng",
      tab: "kho-tong",
      muc: "nhan-bia",
      gap: soNgayCho(ngay, homNay) >= 2,
    });
  }

  if (q.ghiXuat) {
    const tre = n.donDiDuong.filter((d) => soNgayCho(d.ngay, homNay) > 3).length;
    them({
      ma: "di-duong",
      tieuDe: "Đơn đi đường chờ xác nhận",
      moTa: tre
        ? `${tre} đơn đã quá 3 ngày. Cần ảnh giao hàng để xác nhận.`
        : "Cần ảnh giao hàng để xác nhận.",
      so: n.donDiDuong.length,
      donVi: "đơn",
      nut: "Xác nhận đơn",
      tab: "in-transit",
      gap: tre > 0,
    });
  }

  if (n.vaiTro === "QUAN_LY_XUONG" || laAdmin) {
    const keg = n.kiemKeKeg.filter((k) => k.location === "XUONG" && choDuyet(k) && nguoiKhacDem(n.uid)(k)).length;
    const bon = n.kiemKeBon.filter(choDuyet).filter(nguoiKhacDem(n.uid)).length;
    them({
      ma: "kk-xuong",
      tieuDe: "Kiểm kê xưởng chờ ký duyệt",
      moTa: [keg ? `${keg} bản keg & lít` : "", bon ? `${bon} bản bồn` : ""].filter(Boolean).join(", ") + ".",
      so: keg + bon,
      donVi: "bản",
      nut: "Ký duyệt",
      tab: "ql-xuong",
      muc: keg ? "kiem-ke" : "kiem-ke-bon",
      gap: false,
    });
  }

  if (q.duyetXuong) {
    them({
      ma: "danh-gia",
      tieuDe: "Đánh giá sản lượng chờ duyệt",
      moTa: "Số thực chiết nhân viên xưởng đã ghi.",
      so: n.danhGia.filter(choDuyet).length,
      donVi: "bản",
      nut: "Xem và duyệt",
      tab: "ql-xuong",
      muc: "danh-gia",
      gap: false,
    });
  }

  if (n.vaiTro === "KE_TOAN" || laAdmin) {
    // Kiểm kê đột xuất và vỏ keg thu về không có bước ký duyệt.
    const kk = n.kiemKeKeg.filter(
      (k) =>
        k.location === "KHO_TONG" && choDuyet(k) && nguoiKhacDem(n.uid)(k) && !laKiemKeDotXuat(k) && !laBanGhiThuVeVoKeg(k),
    );
    them({
      ma: "kk-kho",
      tieuDe: "Kiểm kê kho tổng chờ kế toán ký",
      moTa: "Ký duyệt là chốt số của tháng.",
      so: kk.length,
      donVi: "bản",
      nut: "Ký duyệt",
      tab: "kho-tong",
      muc: "kiem-ke",
      gap: false,
    });

    const ngay = cuNhat(n.chuyenChuaXuat.map((c) => c.ngay));
    them({
      ma: "chua-xuat-hd",
      tieuDe: "Chuyến chưa xuất hóa đơn",
      moTa: `Tính từ ngày giao, ${cho(ngay)}.`,
      so: n.chuyenChuaXuat.length,
      donVi: "chuyến",
      nut: "Chọn để xuất",
      tab: "debt",
      muc: "chua-xuat",
      gap: false,
    });

    const cs = hoaDonChoSo(n.hoaDon);
    const ngayCs = cuNhat(cs.map((h) => h.ngayKetXuat));
    them({
      ma: "cho-so-hd",
      tieuDe: "Hóa đơn đã tải tệp, chưa điền số",
      moTa: `Tính từ lúc tải tệp, ${cho(ngayCs)}.`,
      so: cs.length,
      donVi: "tờ",
      nut: "Điền số",
      tab: "debt",
      muc: "da-xuat",
      gap: soNgayCho(ngayCs, homNay) > 3,
    });
  }

  if (q.quanTri) {
    them({
      ma: "tai-khoan",
      tieuDe: "Tài khoản mới chờ duyệt",
      moTa: "Cấp vai trò để người đó dùng được app.",
      so: n.soTaiKhoanChoDuyet,
      donVi: "tài khoản",
      nut: "Duyệt tài khoản",
      tab: "settings",
      gap: true,
    });
  }

  // Việc để lâu lên trước; trong cùng mức giữ thứ tự của luồng hàng.
  return [...ra.filter((v) => v.gap), ...ra.filter((v) => !v.gap)];
}

/** Ba màn hay dùng nhất của mỗi vai trò, cho thanh nút dưới đáy điện thoại. */
const TAB_CHINH: Record<string, string[]> = {
  OWNER: ["ql-xuong", "kho-tong", "debt"],
  KE_TOAN: ["kho-tong", "in-transit", "debt"],
  QUAN_LY_XUONG: ["ql-xuong", "xuong", "kho-tong"],
  SAN_XUAT: ["xuong", "kho-tong", "reports"],
  NHAP_KHO: ["xuong", "kho-tong", "reports"],
  XUAT_KHO: ["export", "in-transit", "kho-tong"],
  DNC: ["debt", "bnc", "partners"],
};

export function tabChinhCua(vaiTro: string, tabCo: readonly string[]): string[] {
  return (TAB_CHINH[vaiTro] || []).filter((t) => tabCo.includes(t));
}

/** Độ khỏe tồn kho: làm tròn XUỐNG để còn mã âm thì không bao giờ hiện 100% / đủ vạch. */
export function doKhoeTon(ton: { soLuong: number }[], soVach: number) {
  const tongMa = ton.length;
  const maKhoe = ton.filter((t) => t.soLuong >= 0).length;
  const phan = tongMa ? maKhoe / tongMa : 0;
  return { tongMa, maKhoe, tyLe: Math.floor(phan * 100), vachSang: Math.floor(phan * soVach) };
}
