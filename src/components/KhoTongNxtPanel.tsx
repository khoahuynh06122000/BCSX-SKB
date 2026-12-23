import { useCallback, useMemo, useState } from "react";
import {
  Layers,
} from "lucide-react";
import type {
  ImportSlip,
  KiemKeKegItem,
  KiemKeKegLit,
  Partner,
  Product,
  Transaction,
} from "../types";
import type { AnhChungTu } from "../anh/moHinh";
import type { TepCho } from "../anh/ChonAnh";
import KiemKeKegLitSection from "./KiemKeKegLitSection";
import KiemKeVoKegThuVeSection from "./KiemKeVoKegThuVeSection";
import CanDoiKegSection from "./CanDoiKegSection";
import type { DongSoKeg } from "../lib/soKeg";
import { dungBangTonKy } from "../lib/tonKho";
import { tinhTonTheoLo } from "../lib/loBia";
import { pendingSlipTransactions } from "../lib/slip";
import { cn, formatNumber, homNayDiaPhuong } from "../lib/utils";
import ONgay from "./ONgay";
import DuyetPhieu from "./DuyetPhieu";
import { ThanhThe } from "./GiaoDien";

const LY_DO_TRA_KHO = [
  "Thực tế nhận lệch số keg so với phiếu",
  "Keg hỏng hoặc rò rỉ khi nhận",
  "Sai mặt hàng hoặc mã lô",
];

interface Props {
  /** Mục mở sẵn khi vào từ màn Việc của tôi. */
  mucDau?: string;
  products: Product[];
  partners: Partner[];
  transactions: Transaction[];
  countedTransactions: Transaction[];
  slips: ImportSlip[];
  approvedSlips: Set<string>;
  anhTheoChungTu: Map<string, AnhChungTu[]>;
  kiemKeKeg: KiemKeKegLit[];
  canApproveGate2: boolean;
  canWriteInventory: boolean;
  isAdmin?: boolean;
  /** Ký duyệt & chốt kiểm kê tháng ở Kho tổng: KẾ TOÁN (và admin). */
  canApproveKiemKe?: boolean;
  busy: boolean;
  onDuyetRao2: (slipCode: string) => Promise<void>;
  onTraLaiPhieu: (slipCode: string, reason: string) => Promise<void>;
  onMoBieuMau: (slipCode: string) => void;
  onLuuKiemKeKegLit: (input: {
    date: string;
    shiftOrPeriod: string;
    location: "XUONG" | "KHO_TONG";
    items: KiemKeKegItem[];
    totalKegs: number;
    totalLiters: number;
    note: string;
    photos: TepCho[];
  }) => Promise<boolean>;
  onDuyetKiemKeKeg?: (id: string, status: "approved" | "returned", reason?: string) => Promise<void>;
  onXoaKiemKeKeg?: (id: string) => Promise<void>;
  /** Sổ keg (tồn đầu sở hữu / ĐVTV, mua thêm, hỏng) — để cân đối keg rỗng. */
  soKeg: DongSoKeg[];
  /** Ghi sổ keg: admin, kế toán. */
  canGhiSoKeg: boolean;
  onThemSoKeg: (d: Omit<DongSoKeg, "id" | "createdBy" | "createdAt" | "uid">) => Promise<boolean>;
  onXoaSoKeg: (id: string) => Promise<void>;
}

export default function KhoTongNxtPanel({
  mucDau,
  products,
  partners,
  transactions,
  countedTransactions,
  slips,
  approvedSlips,
  anhTheoChungTu,
  kiemKeKeg,
  canApproveGate2,
  canWriteInventory,
  isAdmin = false,
  canApproveKiemKe,
  busy,
  onDuyetRao2,
  onTraLaiPhieu,
  onMoBieuMau,
  onLuuKiemKeKegLit,
  onDuyetKiemKeKeg,
  onXoaKiemKeKeg,
  soKeg,
  canGhiSoKeg,
  onThemSoKeg,
  onXoaSoKeg,
}: Props) {
  const [subTab, setSubTab] = useState<
    "nxt" | "nhan-bia" | "kiem-ke" | "thu-ve-keg"
  >(() => (["nhan-bia", "kiem-ke", "thu-ve-keg"] as const).find((m) => m === mucDau) || "nxt");
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [tuKhoa, setTuKhoa] = useState("");
  // Chọn nhanh kỳ sổ NXT: tháng này / tháng trước / năm nay / toàn bộ.
  const kyNhanh = useMemo(() => {
    const homNay = homNayDiaPhuong();
    const [y, m] = homNay.split("-").map(Number);
    const hai = (n: number) => String(n).padStart(2, "0");
    const cuoiThang = (yy: number, mm: number) => new Date(yy, mm, 0).getDate();
    const py = m === 1 ? y - 1 : y;
    const pm = m === 1 ? 12 : m - 1;
    return [
      { ma: "thang", nhan: "Tháng này", tu: `${y}-${hai(m)}-01`, den: `${y}-${hai(m)}-${hai(cuoiThang(y, m))}` },
      { ma: "truoc", nhan: "Tháng trước", tu: `${py}-${hai(pm)}-01`, den: `${py}-${hai(pm)}-${hai(cuoiThang(py, pm))}` },
      { ma: "nam", nhan: "Năm nay", tu: `${y}-01-01`, den: `${y}-12-31` },
      { ma: "het", nhan: "Toàn bộ", tu: "", den: "" },
    ];
  }, []);
  const [lotSearch, setLotSearch] = useState("");

  /* ---------- Phiếu chờ Kho tổng nhận (Rào 2) ---------- */
  const pendingRao2 = useMemo(() => {
    const byCode = new Map<string, { slip: ImportSlip; txs: Transaction[]; code: string }>();
    slips
      .filter((s) => s.status === "cho_kho_tong")
      .forEach((s) => {
        byCode.set(s.code, { code: s.code, slip: s, txs: [] });
      });
    transactions
      .filter((t) => t.type === "IN" && t.slipCode)
      .forEach((t) => {
        const entry = byCode.get(t.slipCode!);
        if (entry) entry.txs.push(t);
      });
    return Array.from(byCode.values())
      .filter((x) => x.txs.length > 0)
      .sort((a, b) => b.code.localeCompare(a.code));
  }, [slips, transactions]);

  /* ---------- Sổ Nhập · Xuất · Tồn từ nguồn chuẩn dungBangTonKy ---------- */
  const giaoDichChoKy = useMemo(
    () => pendingSlipTransactions(transactions, approvedSlips),
    [transactions, approvedSlips],
  );

  // Loại trừ in_transit như flowSummary hay vẫn tính đã rời kho?
  // Tồn kho trừ ngay khi rời kho (cả in_transit), khớp với tonTheoMatHang trong App.tsx!
  const bangTon = useMemo(
    () =>
      dungBangTonKy({
        giaoDichTinhTon: countedTransactions,
        giaoDichChoKy,
        products,
        tuNgay,
        denNgay,
        tuKhoa,
      }),
    [countedTransactions, giaoDichChoKy, products, tuNgay, denNgay, tuKhoa],
  );

  const tonTheoLo = useMemo(
    () =>
      tinhTonTheoLo(countedTransactions, products).filter((l) => {
        if (!lotSearch.trim()) return true;
        const q = lotSearch.trim().toLowerCase();
        return (
          l.batchNumber.toLowerCase().includes(q) ||
          l.productName.toLowerCase().includes(q)
        );
      }),
    [countedTransactions, products, lotSearch],
  );

  const kpiLiters = useMemo(() => {
    const capMap = new Map(products.map((p) => [p.id, (p.capacityPerUnit || 1000) / 1000]));
    const sumL = (pick: (d: (typeof bangTon.dong)[number]) => number) =>
      bangTon.dong.reduce((s, d) => s + pick(d) * (capMap.get(d.productId) || 1), 0);
    return {
      dauKy: sumL((d) => d.dauKy),
      nhap: sumL((d) => d.nhap),
      xuat: sumL((d) => d.xuatBan),
      cuoiKy: sumL((d) => d.cuoiKy),
    };
  }, [bangTon, products]);

  // Tồn sổ cho kiểm kê: tính đến ĐÚNG ngày kiểm, mọi mặt hàng — KHÔNG theo bộ
  // lọc ngày / từ khoá đang đặt ở tab Sổ NXT.
  const tonSoDenNgay = useCallback(
    (ngay: string) => {
      const b = dungBangTonKy({
        giaoDichTinhTon: countedTransactions,
        giaoDichChoKy,
        products,
        tuNgay: "",
        denNgay: ngay,
        tuKhoa: "",
      });
      const m = new Map<string, number>();
      b.dong.forEach((d) => m.set(d.productId, d.cuoiKy));
      return m;
    },
    [countedTransactions, giaoDichChoKy, products],
  );

  return (
    <div className="space-y-6 anim-view-enter">
      <ThanhThe
        dang={subTab}
        onChon={setSubTab}
        the={[
          { id: "nxt", nhan: "Tồn kho" },
          { id: "nhan-bia", nhan: "Nhận từ xưởng", so: pendingRao2.length },
          { id: "kiem-ke", nhan: "Kiểm kê" },
          { id: "thu-ve-keg", nhan: "Keg, vỏ keg thu về" },
        ]}
      />

      {/* ================= TAB 1: NHẬP · XUẤT · TỒN & TỒN LÔ ================= */}
      {subTab === "nxt" && (
        <div className="space-y-6 anim-view-enter">
          {/* 4 KPI Cards (Lít quy đổi) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm card-lift">
              <span className="text-xs font-extrabold text-slate-400">
                Tồn đầu kỳ
              </span>
              <p className="text-xl font-black font-mono text-slate-900 mt-1 tabular-nums">
                {formatNumber(Math.round(kpiLiters.dauKy * 10) / 10)} L
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-sm card-lift">
              <span className="text-xs font-extrabold text-emerald-700">
                Nhập đã ký nhận
              </span>
              <p className="text-xl font-black font-mono text-emerald-700 mt-1 tabular-nums">
                +{formatNumber(Math.round(kpiLiters.nhap * 10) / 10)} L
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-amber-200 shadow-sm card-lift">
              <span className="text-xs font-extrabold text-amber-700">
                Xuất bán và nội bộ
              </span>
              <p className="text-xl font-black font-mono text-amber-700 mt-1 tabular-nums">
                -{formatNumber(Math.round(kpiLiters.xuat * 10) / 10)} L
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#141A23] text-[#fff] shadow-md card-lift">
              <span className="text-xs font-extrabold text-amber-400">
                Tồn cuối kỳ
              </span>
              <p className="text-xl font-black font-mono text-emerald-400 mt-1 tabular-nums">
                {formatNumber(Math.round(kpiLiters.cuoiKy * 10) / 10)} L
              </p>
            </div>
          </div>

          {/* Bộ lọc kỳ NXT */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 space-y-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Sổ nhập, xuất, tồn
                </h2>
                <p className="text-xs text-slate-500">
                  Cột Chờ duyệt là phiếu chưa ký đủ, không cộng vào tồn cuối kỳ.
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-x-4 gap-y-3 rounded-2xl bg-slate-50 border border-slate-100 p-3">
                <div className="space-y-1">
                  <p className="text-xs font-black text-slate-400">Kỳ</p>
                  <div className="flex flex-wrap gap-1.5">
                    {kyNhanh.map((k) => {
                      const dangChon = tuNgay === k.tu && denNgay === k.den;
                      return (
                        <button
                          key={k.ma}
                          type="button"
                          onClick={() => {
                            setTuNgay(k.tu);
                            setDenNgay(k.den);
                          }}
                          className={cn(
                            "px-3 py-2 rounded-xl text-xs font-extrabold border transition",
                            dangChon
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-white text-slate-600 border-slate-200 hover:border-slate-400",
                          )}
                        >
                          {k.nhan}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-black text-slate-400">Từ ngày — Đến ngày</p>
                  <div className="flex items-center gap-2">
                    <div className="w-40">
                      <ONgay
                        aria-label="Từ ngày"
                        value={tuNgay}
                        max={denNgay || undefined}
                        onChange={setTuNgay}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-amber-600"
                      />
                    </div>
                    <span className="text-slate-400 font-bold">—</span>
                    <div className="w-40">
                      <ONgay
                        aria-label="Đến ngày"
                        value={denNgay}
                        min={tuNgay || undefined}
                        onChange={setDenNgay}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-amber-600"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-1 flex-1 min-w-[12rem]">
                  <p className="text-xs font-black text-slate-400">Mặt hàng</p>
                  <input
                    type="text"
                    value={tuKhoa}
                    onChange={(e) => setTuKhoa(e.target.value)}
                    placeholder="Tìm tên hoặc mã SAP..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-amber-600"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold text-xs">
                  <tr>
                    <th className="py-3 px-4">Mặt hàng bia</th>
                    <th className="py-3 px-2 text-center">ĐVT</th>
                    <th className="py-3 px-3 text-right">Đầu kỳ</th>
                    <th className="py-3 px-3 text-right text-emerald-700">Nhập kho</th>
                    <th className="py-3 px-3 text-right text-amber-700">Chờ duyệt</th>
                    <th className="py-3 px-3 text-right text-sky-700">Xuất bán</th>
                    <th className="py-3 px-3 text-right text-rose-600">Hao hụt</th>
                    <th className="py-3 px-4 text-right">Tồn cuối kỳ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {bangTon.dong.map((d) => (
                    <tr key={d.productId} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-sans font-bold text-slate-900">
                        {d.tenHang}
                      </td>
                      <td className="py-3 px-2 text-center font-sans text-slate-500">
                        {d.unit}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        {formatNumber(d.dauKy)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-emerald-700">
                        {d.nhap > 0 ? `+${formatNumber(d.nhap)}` : "0"}
                      </td>
                      <td className="py-3 px-3 text-right text-amber-600">
                        {d.choKy > 0 ? formatNumber(d.choKy) : "—"}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-sky-700">
                        {d.xuatBan > 0 ? `-${formatNumber(d.xuatBan)}` : "0"}
                      </td>
                      <td className="py-3 px-3 text-right text-rose-600">
                        {d.haoHut > 0 ? `-${formatNumber(d.haoHut)}` : "—"}
                      </td>
                      <td className="py-3 px-4 text-right font-black text-slate-900 text-sm">
                        {formatNumber(d.cuoiKy)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tồn chi tiết theo Lô bia */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  Tồn Kho Chi Tiết Theo Từng Mã Lô (FIFO)
                </h3>
              </div>
              <input
                type="text"
                value={lotSearch}
                onChange={(e) => setLotSearch(e.target.value)}
                placeholder="Lọc theo mã lô..."
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50 outline-none focus:border-amber-600"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold text-xs">
                  <tr>
                    <th className="py-3 px-4">Mã lô</th>
                    <th className="py-3 px-3">Mặt hàng</th>
                    <th className="py-3 px-3 text-center">Ngày đầu tiên</th>
                    <th className="py-3 px-3 text-right">Tổng vào lô</th>
                    <th className="py-3 px-3 text-right">Đã xuất + hao hụt</th>
                    <th className="py-3 px-4 text-right">Còn tồn lại</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {tonTheoLo
                    .filter((l) => l.closing > 0 || l.imported > 0)
                    .slice(0, 60)
                    .map((l) => (
                      <tr key={`${l.productId}-${l.batchNumber}`} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-black">
                            {l.batchNumber}
                          </span>
                          {l.slipCodes.length > 0 && (
                            <span className="block text-xs text-slate-400 mt-0.5">
                              {l.slipCodes.slice(0, 2).join(", ")}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-sans font-bold text-slate-900">
                          {l.productName}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-500">
                          {l.earliestDate}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-700">
                          {formatNumber(l.opening + l.imported)} {l.unit}
                        </td>
                        <td className="py-3 px-3 text-right text-amber-700">
                          -{formatNumber(l.exported + l.loss)}
                        </td>
                        <td className="py-3 px-4 text-right font-black text-emerald-700 text-sm">
                          {formatNumber(l.closing)} {l.unit}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= KHO TỔNG KÝ NHẬN (RÀO 2) ================= */}
      {subTab === "nhan-bia" && (
        <DuyetPhieu
          ds={pendingRao2}
          products={products}
          anhTheoChungTu={anhTheoChungTu}
          busy={busy}
          nhanDuyet="Đã nhận đủ, vào tồn kho"
          duocDuyet={canApproveGate2}
          onDuyet={onDuyetRao2}
          onTraLai={onTraLaiPhieu}
          onMoBieuMau={onMoBieuMau}
          lyDoHayGap={LY_DO_TRA_KHO}
          chuRong="Phiếu xưởng đã duyệt sẽ hiện ở đây để kho tổng đếm và ký nhận."
        />
      )}

      {/* ================= TAB 3: KIỂM KÊ KEG & LÍT KHO TỔNG ================= */}
      {subTab === "kiem-ke" && (
        <div className="anim-view-enter">
          <KiemKeKegLitSection
            location="KHO_TONG"
            products={products}
            records={kiemKeKeg}
            anhTheoChungTu={anhTheoChungTu}
            tonSoDenNgay={tonSoDenNgay}
            canWrite={canWriteInventory}
            canApprove={canApproveKiemKe ?? isAdmin}
            canKiemDotXuat={canApproveKiemKe ?? isAdmin}
            tenNguoiDuyet="Kế toán"
            canDelete={isAdmin}
            busy={busy}
            onSave={onLuuKiemKeKegLit}
            onApprove={onDuyetKiemKeKeg}
            onDelete={onXoaKiemKeKeg}
          />
        </div>
      )}

      {/* ================= TAB 4: KIỂM KÊ VỎ KEG THU VỀ ================= */}
      {subTab === "thu-ve-keg" && (
        <div className="anim-view-enter space-y-6">
          <CanDoiKegSection
            soKeg={soKeg}
            transactions={transactions}
            products={products}
            partners={partners}
            slips={slips}
            kiemKeKeg={kiemKeKeg}
            canGhi={canGhiSoKeg}
            canXoa={isAdmin}
            busy={busy}
            onThem={onThemSoKeg}
            onXoa={onXoaSoKeg}
          />
          <KiemKeVoKegThuVeSection
            transactions={transactions}
            products={products}
            partners={partners}
            kiemKeKeg={kiemKeKeg}
            anhTheoChungTu={anhTheoChungTu}
            canWrite={canWriteInventory}
            canDelete={isAdmin}
            busy={busy}
            onSave={onLuuKiemKeKegLit}
            onDelete={onXoaKiemKeKeg}
          />
        </div>
      )}
    </div>
  );
}
