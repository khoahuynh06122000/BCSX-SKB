import { useMemo, useState } from "react";
import {
  Download,
  Receipt,
  AlertTriangle,
  CheckCircle2,
  FileClock,
} from "lucide-react";
import { format } from "date-fns";
import type { Transaction, Product, Partner } from "../types";
import { invoiceUnitOf } from "../lib/invoice";
import { dungBangCongNo, nhanNgayGiao, type DongCongNo } from "../lib/congNo";
import type { HoaDonGhiNhan } from "../lib/hoaDon";
import {
  bangCuaToMoi,
  bangTuDong,
  chuyenBoSungCuaTo,
  chuyenChuaXuat,
  chuyenConDiDuong,
  dongTheoHoaDon,
  hoaDonHieuLuc,
  lapHoaDonMoi,
  soGoiYKeTiep,
  soHoaDonTrung,
  tienToHoaDon,
  type ChuyenChuaXuat,
} from "../lib/hoaDonTheoChuyen";
import { dotTuHoaDon } from "../lib/traCuuHoaDon";
import { stableHash } from "../lib/hash";
import { taoWorkbookCongNo } from "../lib/congNoExcel";
// Ghi bang XLSXDep chu khong phai `xlsx`: dung `xlsx` thi workbook da gan dinh
// dang van bi ghi ra trang tron, vi ban cong dong khong ghi thuoc tinh `s`.
import { XLSXDep } from "../lib/excelDep";
import {
  CAU_HINH_MAC_DINH,
  dienThang,
  dungTepSap,
  thangCuaNhanDot,
  kiemCanChungTu,
  type CauHinhSap,
  type DongHangSap,
} from "../lib/sapTemplate";
import duongTepMauSap from "../assets/mau-template-sap.xlsx?url";
import {
  boCalcChain,
  MUC_BO,
  suaSheetVaChu,
} from "../lib/sapTemplateXml";
import { docZip, giaiNen, suaXlsx } from "../lib/zipXlsx";
import { cn, formatNumber } from "../lib/utils";

import ONgay from "./ONgay";
import BangChotHoaDon from "./BangChotHoaDon";
import DieuChinhCongNo from "./DieuChinhCongNo";
import type { DongGhiDieuChinh } from "../lib/dieuChinhCongNo";

/**
 * CÔNG NỢ · HÓA ĐƠN
 *
 * Dựng đúng sheet "Chốt" của file công nợ tháng — xem `src/lib/congNo.ts` để
 * biết từng quy tắc lấy ra từ đâu trong file thật.
 *
 * CHỌN CHUYẾN, KHÔNG KHAI ĐỢT (anh Khoa 08/12/2026). Thẻ "Chưa xuất" liệt kê
 * MỌI chuyến giao đã ghi mà chưa nằm trong tờ hóa đơn nào — ở bất kỳ ngày nào.
 * Người làm hóa đơn tích chọn, app gom mỗi đơn vị (mã BP) thành một tờ và ghi
 * lại đúng các chuyến của tờ. Phiếu nhập lùi ngày sau khi tờ đã phát hành nay
 * nằm ở đây (kèm cảnh báo) để lập hóa đơn bổ sung, không bị tính lẫn vào tờ cũ.
 * Xem `src/lib/hoaDonTheoChuyen.ts`.
 *
 * Bản trước khai "đợt" ở localStorage từng máy — hai máy khai khác nhau là
 * lệch khoá hóa đơn (sự cố 25/11/2026). Không còn khai đợt nữa.
 */

interface Props {
  transactions: Transaction[];
  products: Product[];
  partners: Partner[];
  /** `"chua"`: chuyến còn phải xuất hóa đơn · `"da"`: tờ đã kết xuất, chờ điền số. */
  phan?: "chua" | "da";
  /** Hóa đơn đã ghi (tờ bị thay thế đã lọc bỏ ở nơi gọi). */
  hoaDon: HoaDonGhiNhan[];
  /** Mọi tờ, kể cả tờ đã bị thay thế — để số hóa đơn mới không trùng số cũ. */
  tatCaHoaDon: HoaDonGhiNhan[];
  /** Trả `true` khi đã lưu. Không truyền = vai trò chỉ xem. */
  onSaveHoaDon?: (ds: HoaDonGhiNhan[]) => Promise<boolean>;
  /** Ghi một lần điều chỉnh công nợ. Không truyền = vai trò chỉ xem. */
  onGhiDieuChinh?: (dong: DongGhiDieuChinh[]) => Promise<boolean>;
  /** Xoá một lần điều chỉnh (cả cặp). Chỉ admin. */
  onXoaDieuChinh?: (nhom: string) => Promise<void>;
}

const ngay10 = (s: unknown) => String(s ?? "").slice(0, 10);

/** Một tờ ở thẻ "Đã xuất": tờ + số đang gõ. */
interface ToDaXuat {
  khoa: string;
  ban: HoaDonGhiNhan;
  nhanDot: string;
  maBp: string;
  donVi: string;
  dong: DongCongNo[];
  soGoiY: string;
  soDaGhi: string;
  ngayDaGhi: string;
  /** Chuyến nhập lùi ngày, ngày giao thuộc khoảng của một tờ đã xuất trước. */
  boSung: { ngay: string; moTa: string; soHoaDonCu: string }[];
}

export default function DebtExport({
  phan = "chua",
  transactions,
  products,
  partners,
  hoaDon,
  tatCaHoaDon,
  onSaveHoaDon,
  onGhiDieuChinh,
  onXoaDieuChinh,
}: Props) {
  const tienTo = useMemo(() => tienToHoaDon(hoaDon, "C26TKB#"), [hoaDon]);
  /** Đang dựng tệp TEMPLATE. Chặn bấm hai lần vì phải tải tệp mẫu về trước. */
  const [dangTaiSap, setDangTaiSap] = useState(false);

  /* ---------------- Phân bổ xuất kho vào từng tờ ---------------- */
  const { theoId, phanBo } = useMemo(
    () => dongTheoHoaDon({ transactions, products, partners, hoaDon }),
    [transactions, products, partners, hoaDon],
  );
  const dsChuyen = useMemo(
    () => chuyenChuaXuat(phanBo.chuaXuat, products, partners, hoaDon, chuyenConDiDuong(transactions)),
    [phanBo, products, partners, hoaDon, transactions],
  );

  /* ---------------- Thẻ "Chưa xuất": lọc + chọn ---------------- */
  const [locTu, setLocTu] = useState("");
  const [locDen, setLocDen] = useState("");
  const [locDonVi, setLocDonVi] = useState("");
  const [chiNhapSau, setChiNhapSau] = useState(false);
  const [chon, setChon] = useState<Set<string>>(() => new Set());

  const donViCo = useMemo(() => {
    const m = new Map<string, string>();
    dsChuyen.forEach((c) =>
      m.set(c.khoaDonVi, c.maBp ? `${c.donVi} · ${c.maBp}` : c.donVi),
    );
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], "vi"));
  }, [dsChuyen]);

  const hienRa = useMemo(
    () =>
      dsChuyen.filter(
        (c) =>
          (!locTu || c.ngay >= locTu) &&
          (!locDen || c.ngay <= locDen) &&
          (!locDonVi || c.khoaDonVi === locDonVi) &&
          (!chiNhapSau || !!c.nhapSau),
      ),
    [dsChuyen, locTu, locDen, locDonVi, chiNhapSau],
  );
  const soNhapSau = dsChuyen.filter((c) => c.nhapSau).length;

  /** Chỉ những chuyến còn trong danh sách — chọn rồi mà chuyến đã xuất ở máy khác thì tự rơi ra. */
  const chuyenChon = useMemo(
    () => dsChuyen.filter((c) => chon.has(c.khoa) && !c.conDiDuong),
    [dsChuyen, chon],
  );
  /** Chuyến còn dòng đang đi đường thì chưa chọn được: xác nhận giao xong đã. */
  const chonDuoc = hienRa.filter((c) => !c.conDiDuong);
  const hetHienDaChon = chonDuoc.length > 0 && chonDuoc.every((c) => chon.has(c.khoa));
  const doiChon = (k: string) =>
    setChon((s) => {
      const t = new Set(s);
      if (t.has(k)) t.delete(k);
      else t.add(k);
      return t;
    });
  const chonHetHien = () =>
    setChon((s) => {
      const t = new Set(s);
      if (hetHienDaChon) chonDuoc.forEach((c) => t.delete(c.khoa));
      else chonDuoc.forEach((c) => t.add(c.khoa));
      return t;
    });

  /* Tờ sẽ lập từ các chuyến đã chọn (ngày kết xuất điền lúc lưu). */
  const toMoi = useMemo(
    () => lapHoaDonMoi(chuyenChon, hoaDon, stableHash, ""),
    [chuyenChon, hoaDon],
  );
  const dongMoi = useMemo(
    () => bangCuaToMoi(toMoi, chuyenChon, products, partners),
    [toMoi, chuyenChon, products, partners],
  );
  const bangMoi = useMemo(() => bangTuDong(dongMoi), [dongMoi]);

  /* Cảnh báo dữ liệu trên toàn bộ chuyến chưa xuất. */
  const canhBao = useMemo(() => {
    const ngays = phanBo.chuaXuat.map((t) => ngay10(t.date)).filter(Boolean).sort();
    const diDuong = transactions.filter((t) => t.type === "OUT" && t.status === "in_transit");
    if (!ngays.length && !diDuong.length) return [];
    return dungBangCongNo({
      transactions: [...phanBo.chuaXuat, ...diDuong],
      products,
      partners,
      dot: [{ id: "chua", tuNgay: ngays[0] || "0000-00-00", denNgay: ngays[ngays.length - 1] || "0000-00-00" }],
      tienToHoaDon: "",
      soHoaDonBatDau: 0,
    }).canhBao.filter((c) => c.loai !== "ngoai_dot" && c.loai !== "dot_chong_nhau");
  }, [phanBo, transactions, products, partners]);

  /* ---------------- Thẻ "Đã xuất": tờ chờ điền số ---------------- */
  const goiYDau = useMemo(() => soGoiYKeTiep(hoaDon, tienTo), [hoaDon, tienTo]);
  const dsTo = useMemo<ToDaXuat[]>(() => {
    const homNay = new Date();
    // Tờ đã có số: chỉ giữ tờ đợt tháng trước tới nay (để sửa chỗ gõ nhầm);
    // tờ cũ hơn tra ở phần Tra cứu.
    const moc = format(new Date(homNay.getFullYear(), homNay.getMonth() - 1, 1), "yyyy-MM-dd");
    let i = 0;
    return hoaDon
      .filter(hoaDonHieuLuc)
      .filter((h) => !String(h.soHoaDon || "").trim() || ngay10(h.denNgay) >= moc)
      // Tờ không còn dòng hàng nào (tờ cũ tháng 9 kết xuất theo đợt khai rồi bỏ
      // dở, hàng đã nằm ở tờ khác) — không có gì để điền số, khỏi hiện dòng trống.
      .filter((h) => (theoId.get(h.id) || []).length > 0)
      .sort(
        (a, b) =>
          ngay10(a.tuNgay).localeCompare(ngay10(b.tuNgay)) ||
          String(a.ngayKetXuat || "").localeCompare(String(b.ngayKetXuat || "")) ||
          a.donVi.localeCompare(b.donVi, "vi"),
      )
      .map((h) => {
        const so = String(h.soHoaDon || "").trim();
        const soGoiY = so ? "" : `${tienTo}${String(goiYDau + i++).padStart(8, "0")}`;
        return {
          khoa: h.id,
          ban: h,
          nhanDot: nhanNgayGiao(ngay10(h.tuNgay), ngay10(h.denNgay)),
          maBp: h.maBp,
          donVi: h.donVi,
          dong: theoId.get(h.id) || [],
          soGoiY,
          soDaGhi: so,
          ngayDaGhi: ngay10(h.ngayHoaDon),
          boSung: chuyenBoSungCuaTo(h, phanBo.theoHoaDon.get(h.id) || [], hoaDon, products),
        };
      });
  }, [hoaDon, theoId, phanBo, products, goiYDau, tienTo]);
  const [hienCaDaDien, setHienCaDaDien] = useState(false);
  const toChoDien = dsTo.filter((d) => !d.soDaGhi);
  const toHienRa = hienCaDaDien ? dsTo : toChoDien;

  /** Chữ đang gõ trong bảng, chưa bấm lưu. */
  const [nhap, setNhap] = useState<Record<string, { soHoaDon: string; ngayHoaDon: string }>>({});
  const [dangLuu, setDangLuu] = useState(false);
  const oCuaDong = (d: ToDaXuat) =>
    nhap[d.khoa] ?? { soHoaDon: d.soDaGhi, ngayHoaDon: d.ngayDaGhi };
  const suaO = (khoa: string, truong: "soHoaDon" | "ngayHoaDon", giaTri: string) => {
    const d = dsTo.find((x) => x.khoa === khoa);
    if (!d) return;
    setNhap((t) => ({
      ...t,
      [khoa]: { ...(t[khoa] ?? { soHoaDon: d.soDaGhi, ngayHoaDon: d.ngayDaGhi }), [truong]: giaTri },
    }));
  };

  const dienGoiY = () => {
    const t = { ...nhap };
    dsTo.forEach((d) => {
      const o = t[d.khoa] ?? { soHoaDon: d.soDaGhi, ngayHoaDon: d.ngayDaGhi };
      if (!o.soHoaDon.trim() && d.soGoiY) {
        t[d.khoa] = { soHoaDon: d.soGoiY, ngayHoaDon: o.ngayHoaDon || ngay10(d.ban.denNgay) };
      }
    });
    setNhap(t);
  };

  const luuHoaDon = async () => {
    const ds: HoaDonGhiNhan[] = dsTo
      .map((d) => ({ d, o: oCuaDong(d) }))
      .filter(
        ({ d, o }) =>
          o.soHoaDon.trim() &&
          (o.soHoaDon.trim() !== d.soDaGhi || (o.ngayHoaDon || "") !== d.ngayDaGhi),
      )
      .map(({ d, o }) => ({
        id: d.khoa,
        tuNgay: d.ban.tuNgay,
        denNgay: d.ban.denNgay,
        maBp: d.ban.maBp,
        donVi: d.ban.donVi,
        soHoaDon: o.soHoaDon.trim(),
        ngayHoaDon: o.ngayHoaDon || ngay10(d.ban.denNgay),
      }));
    if (!ds.length) {
      alert("Không có ô nào thay đổi.");
      return;
    }
    const trung = soHoaDonTrung(ds, tatCaHoaDon);
    if (trung.length) {
      alert(`Số hóa đơn bị trùng: ${trung.join(", ")}.\n\nMỗi tờ một số riêng. Kiểm lại rồi lưu. Chưa lưu gì.`);
      return;
    }
    if (!onSaveHoaDon) return;
    setDangLuu(true);
    try {
      // Lưu hỏng thì giữ nguyên số đang gõ để bấm lại.
      if (await onSaveHoaDon(ds)) setNhap({});
    } finally {
      setDangLuu(false);
    }
  };

  /**
   * Đưa một tờ ngược về "chưa xuất": bỏ mốc kết xuất VÀ danh sách chuyến, các
   * chuyến của tờ quay lại thẻ "Chưa xuất". Chặn khi tờ đã có số — hóa đơn đã
   * phát hành thật, đưa về là mời gọi xuất trùng.
   */
  const banBoKetXuat = (d: ToDaXuat): HoaDonGhiNhan => ({
    id: d.khoa,
    tuNgay: d.ban.tuNgay,
    denNgay: d.ban.denNgay,
    maBp: d.ban.maBp,
    donVi: d.ban.donVi,
    soHoaDon: "",
    ngayHoaDon: d.ngayDaGhi,
    ngayKetXuat: "",
    chuyen: [],
  });
  const boKetXuat = async (d: ToDaXuat) => {
    if (!onSaveHoaDon) return;
    if (d.soDaGhi) {
      alert(
        `Tờ ${d.donVi} đã có số hóa đơn ${d.soDaGhi} — không đưa về "chưa xuất" được.\n\n` +
          `Hóa đơn đã phát hành thật rồi; muốn sửa thì lập hóa đơn thay thế ở phần Tra cứu.`,
      );
      return;
    }
    if (
      !window.confirm(
        `Đưa tờ ${d.donVi} (${d.nhanDot}) về "Chưa xuất hóa đơn"?\n\n` +
          `Các chuyến của tờ quay lại danh sách chọn để kết xuất lại.`,
      )
    )
      return;
    await onSaveHoaDon([banBoKetXuat(d)]);
  };
  const boNhieuKetXuat = async (ds: ToDaXuat[]) => {
    const bo = ds.filter((d) => !d.soDaGhi);
    if (!bo.length || !onSaveHoaDon) return;
    if (
      !window.confirm(
        `Bỏ ${bo.length} tờ đang chờ điền số hóa đơn?\n\n` +
          bo.map((d) => `· ${d.donVi} (${d.nhanDot})`).join("\n") +
          `\n\nCác chuyến quay về "Chưa xuất hóa đơn". Tệp đã tải về máy lần trước thì bỏ đi, đừng mang đi phát hành.`,
      )
    )
      return;
    await onSaveHoaDon(bo.map(banBoKetXuat));
  };

  /* ---------------- Tệp công nợ (sheet Chốt) của các chuyến chọn ---------------- */
  const handleDownload = () => {
    if (!bangMoi.dong.length) return;
    const matHang = products
      .filter((p) => p.materialCode)
      .map((p) => ({
        maVatTu: p.materialCode as string,
        ten: p.name,
        dvt: invoiceUnitOf(p.category),
      }));
    // Danh mục đơn vị cho sheet "Đơn giá": mỗi mã SAP một dòng, vì 20 bộ phận
    // BNC dùng chung một mã và hóa đơn chỉ biết mã.
    const theoMa = new Map<string, string>();
    partners
      .filter((p) => p.sapCode && p.type !== "SUPPLIER")
      .forEach((p) => {
        const ten = p.name.split("·")[0].trim();
        if (!theoMa.has(p.sapCode)) theoMa.set(p.sapCode, ten);
      });
    const donVi = Array.from(theoMa.entries())
      .map(([maSap, ten]) => ({ ten, maSap }))
      .sort((a, b) => a.ten.localeCompare(b.ten, "vi"));
    const wb = taoWorkbookCongNo(bangMoi, matHang, donVi);
    const dauKy = toMoi.map((h) => h.tuNgay).sort()[0];
    XLSXDep.writeFile(wb, `Cong no ${format(new Date(dauKy + "T00:00:00"), "MM.yyyy")}.xlsx`);
  };

  /* -------- Tệp TEMPLATE để xuất hóa đơn trên hệ thống khác -------- */
  const [ngayChungTu, setNgayChungTu] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [cauHinhSap, setCauHinhSap] = useState<CauHinhSap>(CAU_HINH_MAC_DINH);
  const [moCauHinh, setMoCauHinh] = useState(false);

  /*
   * Dòng hàng cho tệp TEMPLATE, lấy thẳng từ bảng Chốt của các tờ sắp lập.
   * Không tính lại tiền: hai tệp bắt buộc khớp nhau từng đồng.
   */
  const tepSap = useMemo(() => {
    const dong: DongHangSap[] = dongMoi.map((r) => ({
      khoaDot: r.khoaHoaDon || r.ngayGiaoBia,
      thang: thangCuaNhanDot(r.ngayGiaoBia),
      maBp: r.maBp,
      donVi: r.donVi,
      tenHangHoa: r.tenHangHoa,
      dvt: r.dvt,
      soLuong: r.soLuong,
      thanhTien: r.thanhTienSkb,
    }));
    return dungTepSap({ dong, ngayChungTu, cauHinh: cauHinhSap });
  }, [dongMoi, ngayChungTu, cauHinhSap]);

  /**
   * Tải tệp TEMPLATE: mở ĐÚNG TỆP MẪU của bộ phận ra, chỉ điền dữ liệu vào —
   * kẻ ô, tô màu, gộp ô, vùng in, tên sheet còn nguyên.
   */
  const taiTepSap = async () => {
    if (!tepSap.oDong.length || dangTaiSap || !onSaveHoaDon) return;
    const lech = kiemCanChungTu(tepSap);
    if (lech.length) {
      alert(
        `Có ${lech.length} chứng từ không cân (Nợ khác Có). Không tải xuống để tránh hệ thống bên kia từ chối cả tệp.`,
      );
      return;
    }
    const nhapSau = chuyenChon.filter((c) => c.nhapSau);
    if (
      nhapSau.length &&
      !window.confirm(
        `${nhapSau.length} chuyến được nhập SAU khi đợt của nó đã xuất hóa đơn:\n\n` +
          nhapSau
            .slice(0, 8)
            .map((c) => `· ${nhanNgayGiao(c.ngay, c.ngay)} ${c.noiNhan} — đợt ${c.nhapSau!.nhanDot}${c.nhapSau!.soHoaDon ? ` (${c.nhapSau!.soHoaDon})` : ""}`)
            .join("\n") +
          `\n\nCác chuyến này KHÔNG có trong tờ cũ — kết xuất thành HÓA ĐƠN BỔ SUNG. Tiếp tục?`,
      )
    )
      return;
    setDangTaiSap(true);
    try {
      const goc = new Uint8Array(await (await fetch(duongTepMauSap)).arrayBuffer());
      const muc = docZip(goc);
      const doc = async (ten: string) => {
        const m = muc.find((x) => x.ten === ten);
        if (!m) throw new Error(`Tệp mẫu thiếu ${ten}`);
        return new TextDecoder().decode(await giaiNen(m));
      };

      const { sheetXml, chuXml } = suaSheetVaChu(
        await doc("xl/worksheets/sheet1.xml"),
        await doc("xl/sharedStrings.xml"),
        tepSap,
      );
      const boCC = boCalcChain(
        await doc("[Content_Types].xml"),
        await doc("xl/_rels/workbook.xml.rels"),
      );

      const blob = await suaXlsx(
        goc,
        {
          "xl/worksheets/sheet1.xml": sheetXml,
          "xl/sharedStrings.xml": chuXml,
          "[Content_Types].xml": boCC.contentTypes,
          "xl/_rels/workbook.xml.rels": boCC.rels,
        },
        MUC_BO,
      );

      /*
       * TỆP DỰNG XONG, GHI TỜ ĐƯỢC RỒI MỚI ĐƯA TỆP: mỗi đơn vị một tờ, mang
       * đúng danh sách chuyến vừa kết xuất. Đưa tệp trước mà ghi hỏng thì tệp
       * đã nằm trong máy, các chuyến vẫn ở "Chưa xuất" và bị xuất lần hai.
       */
      if (!(await onSaveHoaDon(lapHoaDonMoi(chuyenChon, hoaDon, stableHash, new Date().toISOString()))))
        return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `TEMPLATE xuat hoa don ${ngayChungTu}.xlsx`;
      a.click();
      URL.revokeObjectURL(a.href);
      setChon(new Set());
    } catch (e) {
      alert(`Không tạo được tệp TEMPLATE: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setDangTaiSap(false);
    }
  };

  const suaCauHinh = (truong: keyof CauHinhSap, giaTri: string) =>
    setCauHinhSap((c) => ({ ...c, [truong]: giaTri }));

  const tien = (n: number) => formatNumber(Math.round(n));
  const nghiemTrong = (loai: string) => loai === "thieu_ma_vat_tu" || loai === "thieu_ma_bp";
  const dotDaCo = useMemo(() => dotTuHoaDon(hoaDon), [hoaDon]);
  const soLuongDong = (c: ChuyenChuaXuat) =>
    c.dong
      .map((x) => `${x.ten.replace(/^Bia\s+/i, "")} ${formatNumber(x.soLuong)}${x.dvt === "LIT" ? " L" : " lon"}`)
      .join(" · ");

  return (
    <div className="space-y-4">
      {phan === "chua" && (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex gap-3">
          <Receipt className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <p className="text-[13px] font-bold text-slate-500 leading-relaxed">
            Dưới đây là <strong>mọi chuyến giao đã ghi mà chưa nằm trong tờ hóa đơn nào</strong>.
            Tích chọn những chuyến muốn xuất — app gom mỗi đơn vị thành <strong>một tờ</strong>{" "}
            (20 bộ phận BNC gộp về mã BP <strong>AD0103</strong>) và ghi lại đúng các chuyến của tờ.
          </p>
        </div>
      )}

      {phan === "chua" && canhBao.length > 0 && (
        <div className="space-y-2">
          {canhBao.map((c, i) => (
            <div
              key={i}
              className={cn(
                "p-3 rounded-2xl border flex gap-3",
                nghiemTrong(c.loai) ? "border-amber-300 bg-amber-50" : "border-blue-200 bg-blue-50",
              )}
            >
              <AlertTriangle
                className={cn("w-5 h-5 shrink-0 mt-0.5", nghiemTrong(c.loai) ? "text-amber-600" : "text-blue-600")}
              />
              <p
                className={cn(
                  "text-[13px] font-bold leading-relaxed",
                  nghiemTrong(c.loai) ? "text-amber-800" : "text-blue-800",
                )}
              >
                {c.moTa} — <strong>{c.soDong} dòng</strong>, {formatNumber(c.soLuong)}
              </p>
            </div>
          ))}
        </div>
      )}

      {phan === "chua" && (
        <div className="rounded-2xl border-2 border-amber-300 overflow-hidden">
          <div className="px-4 py-3.5 bg-amber-50 border-b-2 border-amber-200 space-y-3">
            <div className="flex items-center gap-2.5">
              <FileClock className="w-5 h-5 text-amber-600 shrink-0" />
              <p className="text-[15px] font-black text-amber-900 tracking-tight">
                Chưa xuất hóa đơn · {dsChuyen.length} chuyến
              </p>
            </div>
            {soNhapSau > 0 && (
              <p className="text-[12px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2 leading-relaxed">
                <strong>{soNhapSau} chuyến nhập SAU khi đợt của nó đã xuất hóa đơn</strong> (đánh dấu đỏ).
                Tờ cũ không có các chuyến này — chọn và kết xuất thành hóa đơn bổ sung.
              </p>
            )}
            {/* Bộ lọc */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
              <label className="block">
                <span className="text-xs font-black text-slate-400">Từ ngày giao</span>
                <ONgay
                  value={locTu}
                  onChange={(v: string) => setLocTu(v)}
                  className="w-full mt-0.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-[14px] font-bold text-slate-900"
                />
              </label>
              <label className="block">
                <span className="text-xs font-black text-slate-400">Đến ngày giao</span>
                <ONgay
                  value={locDen}
                  onChange={(v: string) => setLocDen(v)}
                  className="w-full mt-0.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-[14px] font-bold text-slate-900"
                />
              </label>
              <label className="block">
                <span className="text-xs font-black text-slate-400">Đơn vị</span>
                <select
                  value={locDonVi}
                  onChange={(e) => setLocDonVi(e.target.value)}
                  className="w-full mt-0.5 px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-[14px] font-bold text-slate-900"
                >
                  <option value="">Mọi đơn vị</option>
                  {donViCo.map(([k, ten]) => (
                    <option key={k} value={k}>
                      {ten}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex gap-2 flex-wrap">
                {soNhapSau > 0 && (
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={chiNhapSau}
                      onChange={(e) => setChiNhapSau(e.target.checked)}
                      className="w-4 h-4"
                    />
                    <span className="text-[12px] font-bold text-rose-700">Chỉ chuyến nhập sau</span>
                  </label>
                )}
                {(locTu || locDen || locDonVi || chiNhapSau) && (
                  <button
                    onClick={() => {
                      setLocTu("");
                      setLocDen("");
                      setLocDonVi("");
                      setChiNhapSau(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-[13px] font-black text-slate-500 hover:bg-white"
                  >
                    Xoá lọc
                  </button>
                )}
              </div>
            </div>
          </div>

          {dsChuyen.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] font-bold text-slate-400">
              Mọi chuyến giao đã nằm trong tờ hóa đơn.
            </p>
          ) : hienRa.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] font-bold text-slate-400">
              Không có chuyến nào khớp bộ lọc.
            </p>
          ) : (
            <>
            {/* Điện thoại: mỗi chuyến một dòng xếp dọc, chạm cả dòng để tích. */}
            <div className="md:hidden">
              <label className="flex items-center gap-3 px-4 min-h-12 border-b border-slate-200 text-sm font-semibold text-slate-700">
                <input type="checkbox" checked={hetHienDaChon} onChange={chonHetHien} className="w-5 h-5" />
                Chọn cả {hienRa.length} chuyến đang hiện
              </label>
              <ul className="divide-y divide-slate-200">
                {hienRa.map((c) => (
                  <li key={c.khoa}>
                    <label
                      className={cn(
                        "flex gap-3 px-4 py-3",
                        chon.has(c.khoa) ? "bg-amber-50" : c.nhapSau && "bg-rose-50/60",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={chon.has(c.khoa) && !c.conDiDuong}
                        disabled={!!c.conDiDuong}
                        onChange={() => doiChon(c.khoa)}
                        className="w-5 h-5 mt-0.5 shrink-0"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="text-[15px] font-bold text-slate-900">{c.noiNhan}</span>
                          <span className="shrink-0 text-[15px] font-bold text-slate-900 tabular-nums">
                            {tien(c.thanhTien)}
                          </span>
                        </span>
                        <span className="block text-sm text-slate-600 tabular-nums">
                          {nhanNgayGiao(c.ngay, c.ngay)}
                          {c.donVi !== c.noiNhan && `, hóa đơn cho ${c.donVi}`}
                        </span>
                        <span className="block mt-1 text-sm text-slate-600">{soLuongDong(c)}</span>
                        {c.conDiDuong && (
                          <span className="block mt-1 text-sm font-semibold text-amber-800">
                            Còn {c.conDiDuong} dòng đang đi đường. Xác nhận giao xong mới xuất được.
                          </span>
                        )}
                        {c.nhapSau && (
                          <span className="block mt-1 text-sm font-semibold text-rose-700 dark:text-rose-400">
                            Nhập sau khi đã xuất{c.nhapSau.soHoaDon ? ` ${c.nhapSau.soHoaDon}` : ""}, đợt {c.nhapSau.nhanDot}
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
            <div className="hidden md:block overflow-x-auto max-h-[60vh] overflow-y-auto">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-white z-10">
                  <tr>
                    <th className="px-3 py-3 w-8">
                      <input
                        type="checkbox"
                        checked={hetHienDaChon}
                        onChange={chonHetHien}
                        title="Chọn / bỏ chọn mọi chuyến đang hiện"
                        className="w-4 h-4"
                      />
                    </th>
                    {["Ngày giao", "Nơi nhận", "Hóa đơn cho", "Mặt hàng", "Thành tiền"].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-3 text-[13px] font-black text-slate-400 whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {hienRa.map((c) => (
                    <tr
                      key={c.khoa}
                      onClick={() => !c.conDiDuong && doiChon(c.khoa)}
                      className={cn(
                        "border-t border-slate-100 text-[13px] font-bold text-slate-600",
                        c.conDiDuong ? "cursor-not-allowed" : "cursor-pointer",
                        chon.has(c.khoa) ? "bg-amber-50" : "hover:bg-slate-50",
                        c.nhapSau && "bg-rose-50/60",
                      )}
                    >
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={chon.has(c.khoa) && !c.conDiDuong}
                          disabled={!!c.conDiDuong}
                          onChange={() => doiChon(c.khoa)}
                          onClick={(e) => e.stopPropagation()}
                          className="w-4 h-4"
                        />
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-slate-900">
                        {nhanNgayGiao(c.ngay, c.ngay)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {c.noiNhan}
                        {c.conDiDuong && (
                          <span className="block text-[13px] font-semibold text-amber-800">
                            Còn {c.conDiDuong} dòng đang đi đường, xác nhận giao xong mới xuất được
                          </span>
                        )}
                        {c.nhapSau && (
                          <span className="block text-[13px] font-black text-rose-600">
                            Nhập sau khi đã xuất{c.nhapSau.soHoaDon ? ` ${c.nhapSau.soHoaDon}` : ""} · đợt {c.nhapSau.nhanDot}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {c.donVi}
                        {c.maBp && <span className="font-mono text-slate-400"> · {c.maBp}</span>}
                      </td>
                      <td className="px-3 py-2.5 text-[12px]">{soLuongDong(c)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-900 whitespace-nowrap">
                        {tien(c.thanhTien)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}

          {/* ----- Các tờ sẽ lập + tải tệp ----- */}
          {chuyenChon.length > 0 && (
            <div className="px-4 py-4 bg-slate-50 border-t-2 border-amber-200 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-[14px] font-black text-slate-800">
                  Đã chọn {chuyenChon.length} chuyến → {toMoi.length} hóa đơn · {tien(bangMoi.tong.thanhTienSkb)} (trước VAT)
                </p>
                <button
                  onClick={() => setChon(new Set())}
                  className="px-2.5 py-1.5 rounded-lg text-[13px] font-black text-slate-500 hover:bg-white"
                >
                  Bỏ chọn hết
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left whitespace-nowrap">
                  <thead>
                    <tr>
                      {["Đơn vị", "Ngày giao", "Chuyến", "Số lượng", "Thành tiền", "Sau thuế"].map((h) => (
                        <th key={h} className="px-3 py-2 text-[13px] font-black text-slate-400">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {toMoi.map((h) => {
                      const d = dongMoi.filter((r) => r.khoaHoaDon === h.id);
                      return (
                        <tr key={h.id} className="border-t border-slate-200 text-[13px] font-bold text-slate-600">
                          <td className="px-3 py-2 text-slate-900">
                            {h.donVi}
                            {h.maBp && <span className="font-mono text-slate-400"> · {h.maBp}</span>}
                          </td>
                          <td className="px-3 py-2">{nhanNgayGiao(h.tuNgay, h.denNgay)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{(h.chuyen || []).length}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {formatNumber(d.reduce((s, r) => s + r.soLuong, 0))}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-900">
                            {tien(d.reduce((s, r) => s + r.thanhTienSkb, 0))}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {tien(d.reduce((s, r) => s + r.sauThueSkb, 0))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="block">
                  <span className="text-[13px] font-black text-slate-400">Ngày chứng từ</span>
                  <ONgay
                    value={ngayChungTu}
                    onChange={(v: string) => setNgayChungTu(v)}
                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-[15px] font-bold text-slate-900"
                  />
                  <span className="block text-[13px] font-bold text-slate-400 mt-1">
                    Ngày hạch toán, không phải ngày giao bia
                  </span>
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[13px] font-black text-slate-400">Tiêu đề chứng từ</span>
                  <input
                    value={cauHinhSap.tieuDeChungTu}
                    onChange={(e) => suaCauHinh("tieuDeChungTu", e.target.value)}
                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-[15px] font-bold text-slate-900 font-mono"
                  />
                  <span className="block text-[13px] font-bold text-slate-400 mt-1">
                    <strong>{"{T}"}</strong> tự đổi theo tháng giao của từng tờ. Ví dụ đơn giao tháng 10:{" "}
                    {dienThang(cauHinhSap.tieuDeChungTu, 10)}BNC
                  </span>
                </label>
              </div>

              <button
                onClick={() => setMoCauHinh(!moCauHinh)}
                className="text-[12px] font-black text-slate-500 hover:text-primary"
              >
                {moCauHinh ? "Ẩn" : "Sửa"} mã cố định (tài khoản, mã thuế, công ty)
              </button>
              {moCauHinh && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-white border border-slate-100">
                  {(
                    [
                      ["docType", "Doc. type"],
                      ["compCode", "Comp. Code"],
                      ["currency", "Currency"],
                      ["businessPlace", "Business Place"],
                      ["taxCode", "Tax Code"],
                      ["paymentTerm", "Payment Term"],
                      ["profitCenter", "Profit Center"],
                      ["taiKhoanPhaiThu", "TK phải thu"],
                      ["taiKhoanDoanhThu", "TK doanh thu"],
                      ["taiKhoanThue", "TK thuế GTGT"],
                    ] as [keyof CauHinhSap, string][]
                  ).map(([k, nhan]) => (
                    <label key={k} className="block">
                      <span className="text-xs font-black text-slate-400">{nhan}</span>
                      <input
                        value={cauHinhSap[k]}
                        onChange={(e) => suaCauHinh(k, e.target.value)}
                        className="w-full mt-0.5 px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-[14px] font-bold font-mono text-slate-900"
                      />
                    </label>
                  ))}
                  <p className="col-span-2 sm:col-span-4 text-[12px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2 leading-relaxed">
                    Mã thuế: tệp mẫu ghi <strong>O2</strong>, còn chú thích ở sheet 1 ghi <strong>TO2</strong>. Em để
                    mặc định theo tệp mẫu vì đó là tệp đã dùng được — anh xem lại rồi sửa nếu cần.
                  </p>
                </div>
              )}

              <div className="flex gap-2 flex-wrap">
                {onSaveHoaDon && <button
                  onClick={taiTepSap}
                  disabled={dangTaiSap || !tepSap.oDong.length}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-[12px] font-black hover:brightness-125 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  {dangTaiSap ? "Đang dựng tệp..." : `Tải tệp TEMPLATE (${tepSap.tong.soChungTu} chứng từ)`}
                </button>}
                <button
                  onClick={handleDownload}
                  className="px-4 py-2.5 rounded-xl bg-primary text-white text-[12px] font-black hover:brightness-110 transition-all flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Tải file công nợ ({bangMoi.tong.soDong} dòng)
                </button>
              </div>
              {onSaveHoaDon && <p className="text-[12px] font-bold text-slate-500 leading-relaxed">
                Tải tệp TEMPLATE xong là các tờ trên chuyển sang thẻ <strong>Đã xuất hóa đơn</strong> để điền số. Bấm
                nhầm thì ở thẻ đó có nút <strong>Đưa về chưa xuất</strong> (khi tờ chưa có số).
              </p>}
            </div>
          )}
        </div>
      )}

      {phan === "da" && (
        <div className="rounded-2xl border-2 border-emerald-200 overflow-hidden">
          <div className="px-4 py-3.5 bg-emerald-50 border-b-2 border-emerald-200 space-y-1.5">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <p className="text-[15px] font-black text-emerald-900 tracking-tight">
                {hienCaDaDien ? `Đã xuất hóa đơn · ${dsTo.length} tờ` : `Chờ điền số hóa đơn · ${toChoDien.length} tờ`}
              </p>
            </div>
            <p className="text-[12px] font-bold text-emerald-700 leading-relaxed">
              Những tờ <strong>đã kết xuất tệp TEMPLATE</strong>, đang <strong>chờ điền số hóa đơn</strong>. Điền số và
              ngày rồi bấm Lưu là tờ rời khỏi bảng này — xem lại ở phần <strong>Tra cứu</strong> bên dưới.
            </p>
            {dsTo.length > toChoDien.length && (
              <label className="flex items-center gap-2 cursor-pointer w-fit">
                <input
                  type="checkbox"
                  checked={hienCaDaDien}
                  onChange={(e) => setHienCaDaDien(e.target.checked)}
                  className="w-4 h-4 shrink-0 text-primary rounded border-emerald-300 focus:ring-emerald-200"
                />
                <span className="text-[12px] font-bold text-emerald-700">
                  Hiện cả {dsTo.length - toChoDien.length} tờ đã điền số từ tháng trước (để sửa chỗ gõ nhầm)
                </span>
              </label>
            )}
            <p className="text-[12px] font-bold text-emerald-700/80 leading-relaxed">
              Số app tự đánh chỉ là <strong>gợi ý</strong> điền sẵn — ghi một số không có thật vào sổ thì sau này đối
              chiếu với cơ quan thuế không lần ra được gì.
            </p>
          </div>

          {toHienRa.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] font-bold text-slate-400">
              Đã điền số hóa đơn cho mọi tờ đã kết xuất. Xem lại ở phần Tra cứu bên dưới.
            </p>
          ) : (
            <>
              <BangChotHoaDon
                khoi={toHienRa.map((d) => {
                  const o = oCuaDong(d);
                  return {
                    khoa: d.khoa,
                    soHoaDon: o.soHoaDon,
                    ngayHoaDon: o.ngayHoaDon,
                    dong: d.dong,
                    ghiChu: d.boSung.length ? (
                      <span className="text-rose-600">
                        Gồm đơn nhập sau:{" "}
                        {d.boSung
                          .map((b) => `${b.ngay.slice(8, 10)}/${b.ngay.slice(5, 7)} ${b.moTa} (sau ${b.soHoaDonCu})`)
                          .join("; ")}
                      </span>
                    ) : undefined,
                  };
                })}
                onSua={onSaveHoaDon && ((khoa, truong, giaTri) => suaO(khoa, truong, giaTri))}
                goiYSo={(khoa) => dsTo.find((x) => x.khoa === khoa)?.soGoiY || ""}
                onBo={onSaveHoaDon && ((khoa) => {
                  const d = dsTo.find((x) => x.khoa === khoa);
                  if (d) void boKetXuat(d);
                })}
              />
              {onSaveHoaDon && <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex gap-2 justify-end flex-wrap">
                {toChoDien.length > 0 && (
                  <button
                    onClick={() => boNhieuKetXuat(toChoDien)}
                    className="mr-auto px-3.5 py-2.5 rounded-lg text-[13px] font-black text-rose-600 hover:bg-rose-50"
                  >
                    Bỏ cả {toChoDien.length} tờ chờ
                  </button>
                )}
                <button
                  onClick={dienGoiY}
                  className="px-3.5 py-2.5 rounded-lg bg-slate-100 text-[13px] font-black text-slate-600 hover:bg-slate-200"
                >
                  Điền số gợi ý
                </button>
                <button
                  onClick={luuHoaDon}
                  disabled={dangLuu}
                  className="px-3.5 py-2.5 rounded-lg bg-slate-900 text-white text-[13px] font-black hover:brightness-125 disabled:opacity-40"
                >
                  {dangLuu ? "Đang lưu..." : "Lưu số hóa đơn"}
                </button>
              </div>}
            </>
          )}
        </div>
      )}

      {phan === "chua" && (
        /*
          ĐIỀU CHỈNH CÔNG NỢ kiểu cũ — chỉ còn xem lại lần đã ghi (đã thay bằng
          hóa đơn thay thế). Đợt lấy theo các tờ đã có số.
        */
        <DieuChinhCongNo
          transactions={transactions}
          products={products}
          partners={partners}
          dot={dotDaCo}
          hoaDon={hoaDon}
          onGhi={onGhiDieuChinh}
          onXoa={onXoaDieuChinh}
        />
      )}
    </div>
  );
}
