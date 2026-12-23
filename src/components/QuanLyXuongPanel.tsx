import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CalendarPlus,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import { format } from "date-fns";
import type {
  DanhGiaSanXuat,
  ImportSlip,
  KeHoachSanXuat,
  KiemKeBon,
  KiemKeKegItem,
  KiemKeKegLit,
  Product,
  Transaction,
} from "../types";
import type { AnhChungTu } from "../anh/moHinh";
import type { TepCho } from "../anh/ChonAnh";
import KiemKeKegLitSection from "./KiemKeKegLitSection";
import {
  tongHopKeHoachVaThucXuat,
} from "../lib/loBia";
import { cn, formatNumber } from "../lib/utils";
import { taoSheetDep, XLSXDep } from "../lib/excelDep";
import {
  COT_MAU_KE_HOACH,
  docBangKeHoach,
  hangMauKeHoach,
  type DongKeHoach,
} from "../lib/keHoachSX";
import { isoSangVn } from "../lib/oNgay";
import ONgay from "./ONgay";
import DuyetPhieu from "./DuyetPhieu";
import { ThanhThe } from "./GiaoDien";
import { SoLieuDanhGia, SoLieuGiaoBia, SoLieuKiemKeBon } from "./SoLieuXuong";

export type QuanLyXuongSubTab =
  | "duyet"
  | "so-lieu"
  | "ke-hoach"
  | "danh-gia"
  | "kiem-ke"
  | "chung-tu";

/** Lý do trả lại hay gặp — bấm là điền sẵn, sửa tiếp được. */
const LY_DO_TRA_XUONG = [
  "Số lượng trên ảnh hiện trạng không khớp phiếu",
  "Ảnh mờ hoặc không đếm được keg",
  "Sai mặt hàng hoặc mã lô",
];

interface Props {
  /** Mục mở sẵn khi vào từ màn Việc của tôi. */
  mucDau?: string;
  products: Product[];
  transactions: Transaction[];
  slips: ImportSlip[];
  approvedSlips: Set<string>;
  anhTheoChungTu: Map<string, AnhChungTu[]>;
  keHoach: KeHoachSanXuat[];
  danhGia: DanhGiaSanXuat[];
  kiemKeBon: KiemKeBon[];
  kiemKeKeg: KiemKeKegLit[];
  isAdmin?: boolean;
  busy: boolean;
  onDuyetRao1: (slipCode: string) => Promise<void>;
  /** Admin ký nháy xác nhận số trên phiếu (trước Rào 1). Không truyền = không phải admin. */
  onKyNhay?: (slipCode: string) => Promise<void>;
  onTraLaiPhieu: (slipCode: string, reason: string) => Promise<void>;
  onMoBieuMau: (slipCode: string) => void;
  /** Phát hành kế hoạch nhiều mã bia (lưới / file Excel). Sản lượng 0 = bỏ dòng. */
  onLuuKeHoach: (dong: DongKeHoach[], nguon: string) => Promise<boolean>;
  onDuyetDanhGia: (id: string, status: "approved" | "returned", reason?: string) => Promise<void>;
  onXoaDanhGia: (id: string) => Promise<void>;
  onDuyetKiemKeBon: (id: string, status: "approved" | "returned", reason?: string) => Promise<void>;
  onXoaKiemKeBon: (id: string) => Promise<void>;
  onDuyetKiemKeKeg: (id: string, status: "approved" | "returned", reason?: string) => Promise<void>;
  onXoaKiemKeKeg: (id: string) => Promise<void>;
  onLuuKiemKeKegLit?: (input: {
    date: string;
    shiftOrPeriod: string;
    location: "XUONG" | "KHO_TONG";
    items: KiemKeKegItem[];
    totalKegs: number;
    totalLiters: number;
    note: string;
    photos: TepCho[];
  }) => Promise<boolean>;
  nhatKyPhieuContent?: ReactNode;
  /** Ký duyệt & chốt kiểm kê tháng ở Xưởng (keg/lít, bồn): GIÁM SÁT XƯỞNG (và admin). */
  laGiamSatXuong?: boolean;
}

export default function QuanLyXuongPanel({
  mucDau,
  products,
  transactions,
  slips,
  approvedSlips,
  anhTheoChungTu,
  keHoach,
  danhGia,
  kiemKeBon,
  kiemKeKeg,
  isAdmin = false,
  busy,
  onDuyetRao1,
  onKyNhay,
  onTraLaiPhieu,
  onMoBieuMau,
  onLuuKeHoach,
  onDuyetDanhGia,
  onXoaDanhGia,
  onDuyetKiemKeBon,
  onXoaKiemKeBon,
  onDuyetKiemKeKeg,
  onXoaKiemKeKeg,
  onLuuKiemKeKegLit,
  nhatKyPhieuContent,
  laGiamSatXuong = false,
}: Props) {
  const [subTab, setSubTab] = useState<QuanLyXuongSubTab>(() =>
    mucDau === "kiem-ke-bon"
      ? "kiem-ke"
      : (["duyet", "so-lieu", "ke-hoach", "danh-gia", "kiem-ke"] as const).find((m) => m === mucDau) || "duyet",
  );
  const [kkSubView, setKkSubView] = useState<"keg-lit" | "bon">(mucDau === "kiem-ke-bon" ? "bon" : "keg-lit");

  const pendingDanhGiaCount = useMemo(
    () => danhGia.filter((d) => !d.approvalStatus || d.approvalStatus === "pending").length,
    [danhGia],
  );
  const chuaDuyet = (r: { approvalStatus?: string }) => !r.approvalStatus || r.approvalStatus === "pending";
  const choDuyetKeg = kiemKeKeg.filter((k) => k.location === "XUONG" && chuaDuyet(k)).length;
  const choDuyetBon = kiemKeBon.filter(chuaDuyet).length;

  /* ---------- Tab 1: Duyệt Rào 1 + Nhật ký ---------- */
  const slipsWithRows = useMemo(() => {
    const byCode = new Map<string, { slip?: ImportSlip; txs: Transaction[]; code: string }>();
    slips.forEach((s) => {
      byCode.set(s.code, { code: s.code, slip: s, txs: [] });
    });
    transactions
      .filter((t) => t.type === "IN" && t.slipCode)
      .forEach((t) => {
        const code = t.slipCode!;
        const entry = byCode.get(code) || { code, txs: [] };
        entry.txs.push(t);
        byCode.set(code, entry);
      });
    return Array.from(byCode.values())
      .filter((x) => x.txs.length > 0)
      .sort((a, b) => b.code.localeCompare(a.code));
  }, [slips, transactions]);

  const pendingRao1 = useMemo(
    () => slipsWithRows.filter((x) => x.slip?.status === "cho_ql_xuong"),
    [slipsWithRows],
  );

  /* ---------- Tab 2: Kế hoạch sản xuất theo từng mã bia ---------- */
  const [planDate, setPlanDate] = useState(format(new Date(), "yyyy-MM-dd"));
  /** Lưới đang điền: mã bia → ô sản lượng / ghi chú (chuỗi gõ dở). Không có mã lô — lô chỉ có khi chiết thực tế. */
  const [luoi, setLuoi] = useState<Record<string, { sl: string; ghiChu: string }>>({});
  const oFile = useRef<HTMLInputElement>(null);

  const keHoachNgay = useMemo(
    () => keHoach.filter((k) => k.date.slice(0, 10) === planDate),
    [keHoach, planDate],
  );
  /** Kế hoạch đã lưu của ngày đang chọn, theo mã bia (bản sửa sau cùng). */
  const daLuuTheoMa = useMemo(() => {
    const m = new Map<string, KeHoachSanXuat>();
    [...keHoachNgay]
      .sort((a, b) => (a.updatedAt || a.createdAt).localeCompare(b.updatedAt || b.createdAt))
      .forEach((k) => m.set(k.productId, k));
    return m;
  }, [keHoachNgay]);

  // Đổi ngày, hoặc kế hoạch đã lưu đổi (vừa phát hành) → lưới nạp lại từ bản lưu.
  const khoaDaLuu = JSON.stringify([...daLuuTheoMa.values()].map((k) => [k.id, k.targetQty, k.note]));
  useEffect(() => {
    const m: Record<string, { sl: string; ghiChu: string }> = {};
    daLuuTheoMa.forEach((k, pid) => {
      m[pid] = { sl: String(k.targetQty ?? ""), ghiChu: k.note || "" };
    });
    setLuoi(m);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planDate, khoaDaLuu]);

  const planProgress = useMemo(
    () =>
      tongHopKeHoachVaThucXuat(
        keHoach,
        transactions,
        slips,
        products,
        approvedSlips,
        planDate,
      ),
    [keHoach, transactions, slips, products, approvedSlips, planDate],
  );
  const tienDoTheoMa = useMemo(
    () => new Map(planProgress.map((r) => [r.productId, r])),
    [planProgress],
  );

  /** Các dòng lưới khác bản đã lưu — chỉ những dòng này được gửi đi. */
  const dongThayDoi = useMemo<DongKeHoach[]>(() => {
    const ra: DongKeHoach[] = [];
    products.forEach((p) => {
      const o = luoi[p.id];
      const cu = daLuuTheoMa.get(p.id);
      const sl = o && o.sl.trim() !== "" ? Math.max(0, Number(o.sl.replace(",", ".")) || 0) : 0;
      const ghiChu = (o?.ghiChu || "").trim();
      if (!cu && sl <= 0) return;
      if (cu && Number(cu.targetQty) === sl && (cu.note || "") === ghiChu) return;
      ra.push({ date: planDate, productId: p.id, targetQty: sl, note: ghiChu });
    });
    return ra;
  }, [products, luoi, daLuuTheoMa, planDate]);

  const doiO = (pid: string, truong: "sl" | "ghiChu", v: string) =>
    setLuoi((cu) => ({
      ...cu,
      [pid]: { sl: "", ghiChu: "", ...cu[pid], [truong]: v },
    }));

  const handlePhatHanh = async () => {
    if (!dongThayDoi.length || busy) return;
    await onLuuKeHoach(dongThayDoi, "Giám sát xưởng lập trên app");
  };

  /** File mẫu: đủ mọi mã bia của ngày đang chọn, điền sẵn kế hoạch đã có. */
  const taiFileMau = () => {
    const wb = XLSXDep.utils.book_new();
    XLSXDep.utils.book_append_sheet(
      wb,
      taoSheetDep({
        tieuDeTren: ["KẾ HOẠCH SẢN XUẤT THEO MÃ BIA", `Ngày ${isoSangVn(planDate)} · Sun KraftBeer`],
        tieuDe: [...COT_MAU_KE_HOACH],
        cot: [{ rong: 12 }, { rong: 13 }, { rong: 38 }, { rong: 7 }, { rong: 14, kieu: "so" }, { rong: 30 }],
        hang: hangMauKeHoach(products, planDate, keHoach),
      }),
      "KeHoach",
    );
    XLSXDep.utils.book_append_sheet(
      wb,
      XLSXDep.utils.aoa_to_sheet([
        ["HƯỚNG DẪN ĐIỀN KẾ HOẠCH SẢN XUẤT"],
        [""],
        ["1. Mỗi dòng là MỘT mã bia của MỘT ngày. Điền cột \"Sản lượng KH\" (theo ĐVT) và ghi chú nếu có. Không có mã lô — mã lô ghi khi chiết thực tế."],
        ["2. KHÔNG sửa cột Mã SAP / Tên bia — app khớp mã bia theo hai cột này."],
        ["3. Muốn lập nhiều ngày: chép thêm dòng, đổi cột Ngày (dd/MM/yyyy)."],
        ["4. Để TRỐNG sản lượng = không đụng kế hoạch đã có của dòng đó. Ghi 0 = bỏ kế hoạch dòng đó."],
        ["5. Nạp lại file nhiều lần không bị trùng: mỗi ngày × mã bia chỉ một dòng kế hoạch, nạp lại là ghi đè."],
      ]),
      "HuongDan",
    );
    XLSXDep.writeFile(wb, `Ke-hoach-SX-${planDate}.xlsx`);
  };

  const napFile = async (f: File) => {
    try {
      const wb = XLSXDep.read(await f.arrayBuffer(), { type: "array", cellDates: true });
      const ten = wb.SheetNames.includes("KeHoach") ? "KeHoach" : wb.SheetNames[0];
      const aoa = XLSXDep.utils.sheet_to_json<unknown[]>(wb.Sheets[ten], { header: 1, raw: true });
      const kq = docBangKeHoach(aoa, products, planDate);
      if (!kq.dong.length) {
        alert(`Không đọc được dòng kế hoạch nào từ "${f.name}".\n\n${kq.loi.slice(0, 10).join("\n") || "File không có dòng nào điền sản lượng."}`);
        return;
      }
      if (
        kq.loi.length &&
        !window.confirm(
          `File có ${kq.loi.length} dòng KHÔNG nạp được:\n${kq.loi.slice(0, 10).join("\n")}${kq.loi.length > 10 ? `\n… và ${kq.loi.length - 10} dòng nữa` : ""}\n\nVẫn nạp ${kq.dong.length} dòng đọc được?`,
        )
      )
        return;
      await onLuuKeHoach(kq.dong, `Nạp file ${f.name}`.slice(0, 128));
    } catch (e) {
      alert("Không đọc được file Excel: " + (e instanceof Error ? e.message : String(e)));
    }
  };

  return (
    <div className="space-y-6 anim-view-enter">
      <ThanhThe
        dang={subTab}
        onChon={setSubTab}
        the={[
          { id: "duyet", nhan: "Duyệt phiếu", so: pendingRao1.length },
          { id: "so-lieu", nhan: "Số liệu giao bia" },
          { id: "ke-hoach", nhan: "Kế hoạch" },
          { id: "danh-gia", nhan: "Đánh giá sản lượng", so: pendingDanhGiaCount },
          { id: "kiem-ke", nhan: "Kiểm kê", so: choDuyetKeg + choDuyetBon },
          ...(nhatKyPhieuContent ? [{ id: "chung-tu" as const, nhan: "Chứng từ, ảnh" }] : []),
        ]}
      />

      {/* ================= DUYỆT XUẤT XƯỞNG (RÀO 1) ================= */}
      {subTab === "duyet" && (
        <DuyetPhieu
          ds={pendingRao1}
          products={products}
          anhTheoChungTu={anhTheoChungTu}
          busy={busy}
          nhanDuyet="Duyệt xuất xưởng"
          duocDuyet
          onDuyet={onDuyetRao1}
          onTraLai={onTraLaiPhieu}
          onMoBieuMau={onMoBieuMau}
          onKyNhay={onKyNhay}
          coKyNhay
          lyDoHayGap={LY_DO_TRA_XUONG}
          chuRong="Phiếu giao bia mới của xưởng sẽ hiện ở đây để đối chiếu ảnh và ký."
        />
      )}

      {/* ================= SỐ LIỆU GIAO BIA ================= */}
      {subTab === "so-lieu" && (
        <SoLieuGiaoBia
          phieu={slipsWithRows}
          products={products}
          daVaoTon={approvedSlips}
          anhTheoChungTu={anhTheoChungTu}
          busy={busy}
          onDuyet={onDuyetRao1}
          onTraLai={onTraLaiPhieu}
          onKyNhay={onKyNhay}
          onMoBieuMau={onMoBieuMau}
          lyDoHayGap={LY_DO_TRA_XUONG}
        />
      )}

      {subTab === "chung-tu" && nhatKyPhieuContent}

      {subTab === "danh-gia" && (
        <SoLieuDanhGia danhGia={danhGia} products={products} busy={busy} onDuyet={onDuyetDanhGia} onXoa={onXoaDanhGia} />
      )}

      {/* ================= TAB 2: KẾ HOẠCH SẢN XUẤT (KẾ THỪA) ================= */}
      {subTab === "ke-hoach" && (
        <div className="space-y-6 anim-view-enter">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-slate-200 text-slate-900 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold">Kế hoạch sản xuất theo mã bia</h2>
              </div>
              <CalendarPlus className="w-5 h-5 text-amber-400" />
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-end gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="space-y-1">
                  <p className="text-xs font-black text-slate-400">Ngày kế hoạch</p>
                  <div className="w-44">
                    <ONgay
                      aria-label="Ngày kế hoạch"
                      value={planDate}
                      onChange={(v) => v && setPlanDate(v)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-amber-600"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={taiFileMau}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-slate-700 hover:border-slate-400 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Tải file mẫu
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => oFile.current?.click()}
                    className="px-3.5 py-2 rounded-xl border border-emerald-300 bg-white text-xs font-extrabold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40 flex items-center gap-1.5"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Nạp file Excel
                  </button>
                  <input
                    ref={oFile}
                    type="file"
                    accept=".xlsx,.xls"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void napFile(f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy || !dongThayDoi.length}
                    onClick={() => void handlePhatHanh()}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-extrabold shadow"
                  >
                    Phát hành kế hoạch{dongThayDoi.length ? ` (${dongThayDoi.length} dòng)` : ""}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold text-xs">
                    <tr>
                      <th className="py-3 px-4">Mã bia</th>
                      <th className="py-3 px-2">ĐVT</th>
                      <th className="py-3 px-2 text-right">Sản lượng KH</th>
                      <th className="py-3 px-2">Ghi chú</th>
                      <th className="py-3 px-3 text-right">Xưởng đã giao</th>
                      <th className="py-3 px-3 text-right">Kho đã nhận</th>
                      <th className="py-3 px-4">Tiến độ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => {
                      const o = luoi[p.id] || { sl: "", ghiChu: "" };
                      const td = tienDoTheoMa.get(p.id);
                      const doi = dongThayDoi.some((d) => d.productId === p.id);
                      const coKH = (Number(o.sl) || 0) > 0;
                      return (
                        <tr key={p.id} className={cn(doi ? "bg-amber-50/60" : coKH ? "" : "text-slate-400")}>
                          <td className="py-2 px-4">
                            <p className={cn("font-bold", coKH ? "text-slate-900" : "text-slate-500")}>{p.name}</p>
                            {p.materialCode && (
                              <p className="text-xs font-mono text-slate-400">{p.materialCode}</p>
                            )}
                          </td>
                          <td className="py-2 px-2 font-bold">{p.unit}</td>
                          <td className="py-2 px-2 text-right">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={o.sl}
                              onChange={(e) => doiO(p.id, "sl", e.target.value)}
                              placeholder="—"
                              className="w-24 px-2 py-1.5 rounded-lg border border-slate-300 focus:border-amber-500 text-right font-mono font-black tabular-nums outline-none bg-white text-slate-900"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={o.ghiChu}
                              maxLength={2000}
                              onChange={(e) => doiO(p.id, "ghiChu", e.target.value)}
                              placeholder="Ghi chú"
                              className="w-60 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold outline-none bg-white text-slate-900"
                            />
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-amber-700 tabular-nums">
                            {td ? formatNumber(td.sentFromBrewery) : "—"}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                            {td ? formatNumber(td.receivedByWarehouse) : "—"}
                          </td>
                          <td className="py-2 px-4 w-40">
                            {td && td.plannedQty > 0 ? (
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full bar-fill",
                                      td.pctBrewery >= 100 ? "bg-emerald-500" : "bg-amber-500",
                                    )}
                                    style={{ width: `${Math.min(100, td.pctBrewery)}%` }}
                                  />
                                </div>
                                <span className="font-mono text-[13px] font-bold w-10 text-right">{td.pctBrewery}%</span>
                              </div>
                            ) : (
                              <span className="text-xs">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-[13px] font-semibold text-slate-500">
                Điền sản lượng cho mã bia cần sản xuất ngày {isoSangVn(planDate)} (dòng đổi tô vàng), rồi bấm Phát hành.
                Xoá trống / ghi 0 một dòng đã phát hành = bỏ kế hoạch mã bia đó. Nhiều ngày một lúc: tải file mẫu, điền, nạp lại.
              </p>
            </div>
          </div>

        </div>
      )}

      {/* ================= TAB 3: DUYỆT & QUẢN LÝ KIỂM KÊ XƯỞNG (KEG & BỒN) ================= */}
      {subTab === "kiem-ke" && (
        <div className="space-y-5 anim-view-enter">
          <ThanhThe
            dang={kkSubView}
            onChon={setKkSubView}
            the={[
              { id: "keg-lit", nhan: "Keg và lít", so: choDuyetKeg },
              { id: "bon", nhan: "Bồn FST, BBT", so: choDuyetBon },
            ]}
          />

          {kkSubView === "keg-lit" ? (
            <KiemKeKegLitSection
              location="XUONG"
              products={products}
              records={kiemKeKeg}
              anhTheoChungTu={anhTheoChungTu}
              canWrite={isAdmin && Boolean(onLuuKiemKeKegLit)}
              anForm
              canApprove={laGiamSatXuong}
              tenNguoiDuyet="Giám sát xưởng"
              canDelete={true}
              busy={busy}
              onSave={onLuuKiemKeKegLit || (async () => false)}
              onApprove={onDuyetKiemKeKeg}
              onDelete={onXoaKiemKeKeg}
            />
          ) : (
            <SoLieuKiemKeBon
              kiemKeBon={kiemKeBon}
              products={products}
              anhTheoChungTu={anhTheoChungTu}
              duocKy={laGiamSatXuong}
              busy={busy}
              onDuyet={onDuyetKiemKeBon}
              onXoa={onXoaKiemKeBon}
            />
          )}
        </div>
      )}
    </div>
  );
}
