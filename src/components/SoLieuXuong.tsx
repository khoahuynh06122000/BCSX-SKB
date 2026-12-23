/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * SỐ LIỆU XƯỞNG (23/12/2026): giao bia, đánh giá sản lượng, kiểm kê bồn.
 * Cả ba dùng chung `BangDuLieu` — lọc, xếp, gom, xuất Excel giống nhau. Bấm một
 * dòng thì mở chi tiết ngay dưới dòng: ảnh, chữ ký và nút xử lý.
 */

import { useMemo, type ReactNode } from "react";
import { Check, FileText, PenLine, RotateCcw, Trash2 } from "lucide-react";
import type { DanhGiaSanXuat, KiemKeBon, KiemKeKegItem, KiemKeKegLit, Product } from "../types";
import type { AnhChungTu } from "../anh/moHinh";
import OAnhLuoi from "../anh/OAnhLuoi";
import LienKetAnhGoc from "../anh/LienKetAnhGoc";
import { gioKy, noiDungKiemKeBon, noiDungKiemKeKeg } from "../lib/chuKy";
import { DANH_SACH_BON_BIA, kiemKeBonCuaThang, laKiemKeDotXuat, soKegCuaDong } from "../lib/loBia";
import { isoSangVn } from "../lib/oNgay";
import {
  dongGiaoBia,
  nguoiDuyet,
  trangThaiKiemKe,
  TT_KIEM_KE,
  TT_PHIEU,
  type DongGiaoBia,
  type PhieuGiao,
} from "../lib/soLieuXuong";
import { bangXuat, locThang, tongCot, type Cot, type NguonLoc } from "../lib/bangDuLieu";
import { cn, formatNumber } from "../lib/utils";
import BangDuLieu, { NhanTrangThai, type CotHien, type KieuGom, type Tong } from "./BangDuLieu";
import { KhoiKyBienBan } from "./ChuKy";
import { nut, useHoiLyDo } from "./GiaoDien";

const lit = (n: number) => `${formatNumber(Math.round(n * 10) / 10)} L`;
const soPhieu = (ds: DongGiaoBia[]) => new Set(ds.map((r) => r.code)).size;
const thangVn = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** Hàng ảnh nhỏ, bấm là mở ảnh gốc. */
function HangAnh({ anh, nhan }: { anh: AnhChungTu[]; nhan: string }) {
  if (!anh.length) return <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">Chưa có ảnh</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {anh.map((a, i) => (
        <LienKetAnhGoc key={a.id} url={a.url} title={`${nhan}, ảnh ${i + 1}`} className="w-32 h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
          <OAnhLuoi url={a.url} alt={`${nhan}, ảnh ${i + 1}`} rong={400} className="w-full h-full object-cover" />
        </LienKetAnhGoc>
      ))}
    </div>
  );
}

/** Ai nhập, ai duyệt hoặc trả lại, lúc nào. Bản duyệt trước khi có chữ ký điện tử chỉ còn dòng này. */
function AiLamGi({ goc }: { goc: DanhGiaSanXuat | KiemKeBon | KiemKeKegLit }) {
  const luc = (ai: string | undefined, viec: string, khi?: string) => [`${ai || "Không rõ người"} ${viec}`, gioKy(khi || "")].filter(Boolean).join(", ");
  return (
    <div className="space-y-1 text-sm text-slate-600">
      <p>{luc(goc.createdBy, "nhập", goc.createdAt)}</p>
      {goc.approvalStatus === "approved" && <p className="font-semibold text-emerald-700">{luc(goc.approvedBy, "duyệt", goc.approvedAt)}</p>}
      {goc.approvalStatus === "returned" && (
        <p className="font-semibold text-rose-700 dark:text-rose-400">
          {luc(goc.approvedBy, "trả lại", goc.approvedAt)}
          {goc.rejectedReason && `: ${goc.rejectedReason}`}
        </p>
      )}
    </div>
  );
}

/* ------------------------------ Giao bia ------------------------------ */

const TONG_PHIEU: { gt: string; tong: Tong }[] = [
  { gt: TT_PHIEU.choXuong, tong: "cho" },
  { gt: TT_PHIEU.choKho, tong: "dang" },
  { gt: TT_PHIEU.vaoKho, tong: "xong" },
  { gt: TT_PHIEU.traLai, tong: "loi" },
  { gt: TT_PHIEU.choKy, tong: "nhat" },
];
const mauPhieu = (tt: string): Tong => TONG_PHIEU.find((x) => x.gt === tt)?.tong || "nhat";

const COT_GIAO: CotHien<DongGiaoBia>[] = [
  { id: "code", nhan: "Số phiếu", lay: (r) => r.code, phu: (r) => isoSangVn(r.ngay), rong: 16, lop: "whitespace-nowrap font-bold text-slate-900" },
  { id: "ngay", nhan: "Ngày", kieu: "ngay", lay: (r) => r.ngay, rong: 12, chiXuat: true },
  { id: "maVt", nhan: "Mã SAP", lay: (r) => r.maVt, rong: 12, chiXuat: true },
  {
    id: "bia",
    nhan: "Loại bia",
    lay: (r) => r.tenBia,
    phu: (r) => (r.lo ? `Lô ${r.lo}` : <span className="text-rose-700 dark:text-rose-400">Chưa có mã lô</span>),
    rong: 38,
    lop: "min-w-60 font-bold text-slate-900",
  },
  { id: "lo", nhan: "Mã lô", lay: (r) => r.lo, rong: 14, chiXuat: true },
  { id: "sl", nhan: "Số lượng", kieu: "so", lay: (r) => r.soLuong, phu: (r) => r.dvt, rong: 12 },
  { id: "dvt", nhan: "ĐVT", lay: (r) => r.dvt, rong: 7, chiXuat: true },
  {
    id: "keg",
    nhan: "Keg",
    kieu: "so",
    cong: true,
    lay: (r) => r.keg,
    phu: (r) => r.litThieu > 0 && <span className="whitespace-nowrap text-amber-800">1 keg {formatNumber(r.litThieu)} L</span>,
    rong: 9,
  },
  { id: "kegThieu", nhan: "Keg thiếu", kieu: "so", cong: true, lay: (r) => (r.litThieu ? 1 : null), rong: 10, chiXuat: true },
  { id: "litThieu", nhan: "Bia trong keg thiếu (L)", kieu: "so", lay: (r) => r.litThieu || null, rong: 14, chiXuat: true },
  { id: "thung", nhan: "Thùng", kieu: "so", cong: true, lay: (r) => r.thung, rong: 9 },
  { id: "lit", nhan: "Lít", kieu: "so", cong: true, lay: (r) => r.lit, rong: 12, lop: "font-bold text-slate-900" },
  {
    id: "anh",
    nhan: "Ảnh",
    kieu: "so",
    lay: (r) => r.soAnh,
    hien: (r) => r.soAnh || <span className="font-semibold text-rose-700 dark:text-rose-400">Thiếu</span>,
    rong: 7,
  },
  { id: "tt", nhan: "Trạng thái", lay: (r) => r.trangThai, hien: (r) => <NhanTrangThai chu={r.trangThai} tong={mauPhieu(r.trangThai)} />, rong: 18 },
  { id: "nguoi", nhan: "Người lập", lay: (r) => r.nguoiLap, rong: 22, chiXuat: true },
  { id: "xuong", nhan: "Xưởng duyệt", lay: (r) => r.phieu.slip?.managerSig?.name, rong: 22, chiXuat: true },
  { id: "kho", nhan: "Kho nhận", lay: (r) => r.phieu.slip?.warehouseSig?.name, rong: 22, chiXuat: true },
  { id: "lyDo", nhan: "Lý do trả lại", lay: (r) => r.phieu.slip?.rejectedReason, rong: 30, chiXuat: true },
];

const NGUON_GIAO: NguonLoc<DongGiaoBia> = {
  ngay: (r) => r.ngay,
  nhom: [
    { id: "tt", nhan: "Trạng thái", lay: (r) => r.trangThai },
    { id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia },
    { id: "dang", nhan: "Keg / lon", lay: (r) => r.dang },
    { id: "nguoi", nhan: "Người lập", lay: (r) => r.nguoiLap },
  ],
  chuTim: (r) => [r.code, r.tenBia, r.maVt, r.lo, r.nguoiLap].join("|"),
};

const SOAT_GIAO = [
  { id: "keg", nhan: "Có keg thiếu", dung: (r: DongGiaoBia) => r.litThieu > 0 },
  { id: "anh", nhan: "Thiếu ảnh", dung: (r: DongGiaoBia) => !r.soAnh },
  { id: "lo", nhan: "Thiếu mã lô", dung: (r: DongGiaoBia) => !r.lo },
];

const TREO_GIAO = { nhan: "chưa vào kho", dung: (r: DongGiaoBia) => r.trangThai !== TT_PHIEU.vaoKho };

const GOM_GIAO: KieuGom<DongGiaoBia> = {
  thanh: "lit",
  cach: [
    {
      id: "phieu",
      nhan: "Phiếu",
      lay: (r) => r.code,
      giam: true,
      // Giữ từ khoá đang tìm: nhóm chỉ gồm các dòng khớp từ khoá đó.
      khoan: (k, tc) => ({ ...tc, tim: [tc.tim, k].filter(Boolean).join(" ") }),
    },
    { id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia, khoan: (k, tc) => ({ ...tc, chon: { ...tc.chon, bia: [k] } }) },
    { id: "ngay", nhan: "Ngày", lay: (r) => r.ngay, hien: isoSangVn, giam: true, khoan: (k, tc) => ({ ...tc, tu: k, den: k }) },
    {
      id: "thang",
      nhan: "Tháng",
      lay: (r) => r.ngay.slice(0, 7),
      hien: thangVn,
      giam: true,
      khoan: (k, tc) => locThang(tc, k),
    },
  ],
  cot: [
    // Một phiếu có nhiều loại bia: cộng số phiếu của các nhóm là đếm trùng.
    { id: "phieu", nhan: "Số phiếu", tinh: soPhieu, cong: false },
    { id: "keg", nhan: "Keg", tinh: (ds) => tongCot(ds, (r) => r.keg) },
    { id: "thung", nhan: "Thùng", tinh: (ds) => tongCot(ds, (r) => r.thung) },
    { id: "lit", nhan: "Tổng lít", tinh: (ds) => tongCot(ds, (r) => r.lit) },
    { id: "vao", nhan: "Đã vào kho (L)", tinh: (ds) => tongCot(ds.filter((r) => r.trangThai === TT_PHIEU.vaoKho), (r) => r.lit) },
    {
      id: "cho",
      nhan: "Đang chờ (L)",
      tinh: (ds) => tongCot(ds.filter((r) => r.trangThai !== TT_PHIEU.vaoKho && r.trangThai !== TT_PHIEU.traLai), (r) => r.lit),
    },
  ],
};

export function SoLieuGiaoBia({
  phieu,
  products,
  daVaoTon,
  anhTheoChungTu,
  busy,
  onDuyet,
  onTraLai,
  onKyNhay,
  onMoBieuMau,
  lyDoHayGap,
}: {
  phieu: PhieuGiao[];
  products: Product[];
  daVaoTon: Set<string>;
  anhTheoChungTu: Map<string, AnhChungTu[]>;
  busy: boolean;
  onDuyet: (code: string) => Promise<void>;
  onTraLai: (code: string, lyDo: string) => Promise<void>;
  onKyNhay?: (code: string) => Promise<void>;
  onMoBieuMau: (code: string) => void;
  lyDoHayGap: string[];
}) {
  const [hoiLyDo, hopLyDo] = useHoiLyDo();
  const ds = useMemo(
    () => dongGiaoBia(phieu, products, daVaoTon, (c) => anhTheoChungTu.get(c)?.length || 0),
    [phieu, products, daVaoTon, anhTheoChungTu],
  );

  const chiTiet = (r: DongGiaoBia) => {
    const s = r.phieu.slip;
    const dongPhieu = ds.filter((x) => x.code === r.code);
    const duocXuLy = !daVaoTon.has(r.code) && s?.status !== "cho_kho_tong";
    const ky = [
      { nhan: "Người lập", sig: s?.creatorSig },
      ...(s?.nhaySig ? [{ nhan: "Ký nháy", sig: s.nhaySig }] : []),
      { nhan: "Xưởng duyệt", sig: s?.managerSig },
      { nhan: "Kho nhận", sig: s?.warehouseSig },
    ];
    return (
      <div className="space-y-4">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900">
              Cả phiếu {r.code}: {lit(tongCot(dongPhieu, (x) => x.lit))}
            </p>
            <ul className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white text-sm">
              {dongPhieu.map((x) => (
                <li key={x.id} className="flex items-baseline justify-between gap-3 px-3 py-2">
                  <span className="min-w-0">
                    <span className="font-semibold text-slate-900">{x.tenBia}</span>
                    <span className="block text-[13px] text-slate-500">{x.lo ? `Lô ${x.lo}` : "Chưa có mã lô"}</span>
                  </span>
                  <span className="shrink-0 font-bold tabular-nums text-slate-900">
                    {formatNumber(x.soLuong)} {x.dvt}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
              {ky.map((k) => (
                <div key={k.nhan} className="contents">
                  <dt className="text-slate-500">{k.nhan}</dt>
                  <dd className={k.sig ? "font-semibold text-slate-900" : "text-slate-400"}>
                    {k.sig ? [k.sig.name, gioKy(k.sig.signedAt)].filter(Boolean).join(", ") : k.nhan === "Người lập" && r.nguoiLap ? r.nguoiLap : "Chưa ký"}
                  </dd>
                </div>
              ))}
            </dl>
            {s?.rejectedReason && (
              <p className="mt-2 text-sm font-semibold text-rose-700 dark:text-rose-400">Trả lại: {s.rejectedReason}</p>
            )}
            {s?.note && <p className="mt-2 text-sm text-slate-600">Ghi chú: {s.note}</p>}
          </div>
          <HangAnh anh={anhTheoChungTu.get(r.code) || []} nhan={`Phiếu ${r.code}`} />
        </div>
        <div className="flex flex-wrap gap-2">
          {duocXuLy && (
            <button type="button" disabled={busy} onClick={() => void onDuyet(r.code)} className={nut.chinh}>
              <Check className="w-4 h-4" /> Duyệt xuất xưởng
            </button>
          )}
          {onKyNhay && !s?.nhaySig && s?.status === "cho_ql_xuong" && (
            <button type="button" disabled={busy} onClick={() => void onKyNhay(r.code)} className={nut.phu}>
              <PenLine className="w-4 h-4" /> Ký nháy
            </button>
          )}
          {duocXuLy && s?.status !== "tra_lai" && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const lyDo = await hoiLyDo({ tieuDe: `Trả lại phiếu ${r.code}`, goiY: lyDoHayGap, nut: "Trả lại phiếu" });
                if (lyDo) void onTraLai(r.code, lyDo);
              }}
              className={nut.nguy}
            >
              <RotateCcw className="w-4 h-4" /> Trả lại
            </button>
          )}
          <button type="button" onClick={() => onMoBieuMau(r.code)} className={nut.phu}>
            <FileText className="w-4 h-4" /> Biểu mẫu BM-SKB-01
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {hopLyDo}
      <BangDuLieu
        ten="Bia xưởng giao kho tổng"
        tep="Giao-bia-xuong"
        ds={ds}
        khoa={(r) => r.id}
        cot={COT_GIAO}
        nguon={NGUON_GIAO}
        goiYTim="Tìm số phiếu, bia, mã SAP, mã lô"
        kyDau="thang-nay"
        sapDau={{ cot: "code", giam: true }}
        oTong={{
          nhom: "tt",
          ds: TONG_PHIEU,
          so: (d) => ({ chinh: lit(tongCot(d, (r) => r.lit)), phu: `${formatNumber(soPhieu(d))} phiếu` }),
        }}
        treo={TREO_GIAO}
        soat={SOAT_GIAO}
        gom={GOM_GIAO}
        chiTiet={chiTiet}
        the={(r) => ({
          tren: r.tenBia,
          phai: lit(r.lit),
          duoi: (
            <span className="flex justify-between gap-3">
              <span>
                {r.code}, {isoSangVn(r.ngay)}
              </span>
              <NhanTrangThai chu={r.trangThai} tong={mauPhieu(r.trangThai)} />
            </span>
          ),
        })}
        chuRong="Chưa có phiếu giao bia nào"
      />
    </>
  );
}

/* ------------------------------ Đánh giá sản lượng ------------------------------ */

const TT_DUYET = { cho: "Chờ duyệt", xong: "Đã duyệt", traLai: "Đã trả lại" } as const;
const TONG_DUYET: { gt: string; tong: Tong }[] = [
  { gt: TT_DUYET.cho, tong: "cho" },
  { gt: TT_DUYET.xong, tong: "xong" },
  { gt: TT_DUYET.traLai, tong: "loi" },
];

interface DongDanhGia {
  goc: DanhGiaSanXuat;
  tenBia: string;
  maVt: string;
  dvt: string;
  litKH: number;
  litThuc: number;
  trangThai: string;
}

const mauDuyet = (tt: string): Tong => TONG_DUYET.find((x) => x.gt === tt)?.tong || "nhat";
const lechKeHoach = (r: DongDanhGia) => Math.round((r.goc.actualBrewedQty - r.goc.plannedQty) * 100) / 100;
const datPhanTram = (kh: number, thuc: number) => (kh > 0 ? Math.round((thuc / kh) * 1000) / 10 : null);

const COT_DANH_GIA: CotHien<DongDanhGia>[] = [
  { id: "ngay", nhan: "Ngày", kieu: "ngay", lay: (r) => r.goc.date, phu: (r) => r.goc.shift, rong: 12, lop: "font-bold text-slate-900" },
  { id: "ca", nhan: "Ca", lay: (r) => r.goc.shift, rong: 12, chiXuat: true },
  { id: "maVt", nhan: "Mã SAP", lay: (r) => r.maVt, rong: 12, chiXuat: true },
  { id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia, phu: (r) => `${r.goc.createdBy} ghi`, rong: 38, lop: "min-w-60 font-bold text-slate-900" },
  { id: "kh", nhan: "Kế hoạch", kieu: "so", lay: (r) => r.goc.plannedQty, phu: (r) => r.dvt, rong: 12 },
  { id: "thuc", nhan: "Thực chiết", kieu: "so", lay: (r) => r.goc.actualBrewedQty, phu: (r) => r.dvt, rong: 12, lop: "font-bold text-slate-900" },
  { id: "dvt", nhan: "ĐVT", lay: (r) => r.dvt, rong: 7, chiXuat: true },
  {
    id: "lech",
    nhan: "Lệch",
    kieu: "so",
    lay: lechKeHoach,
    hien: (r) => {
      const l = lechKeHoach(r);
      return <span className={cn(l < 0 && "font-semibold text-rose-700 dark:text-rose-400")}>{l > 0 ? "+" : ""}{formatNumber(l)}</span>;
    },
    rong: 11,
  },
  { id: "dat", nhan: "Đạt %", kieu: "so", lay: (r) => datPhanTram(r.goc.plannedQty, r.goc.actualBrewedQty), rong: 9 },
  { id: "litThuc", nhan: "Thực chiết (L)", kieu: "so", cong: true, lay: (r) => r.litThuc, rong: 14 },
  { id: "rating", nhan: "Đánh giá", lay: (r) => r.goc.rating, rong: 20, lop: "whitespace-nowrap" },
  {
    id: "tt",
    nhan: "Trạng thái",
    lay: (r) => r.trangThai,
    hien: (r) => <NhanTrangThai chu={r.trangThai} tong={mauDuyet(r.trangThai)} />,
    rong: 14,
  },
  { id: "nguoi", nhan: "Người ghi", lay: (r) => r.goc.createdBy, rong: 22, chiXuat: true },
  { id: "duyet", nhan: "Người duyệt", lay: (r) => nguoiDuyet(r.goc), rong: 22, chiXuat: true },
  { id: "note", nhan: "Ghi chú", lay: (r) => r.goc.note, rong: 34, chiXuat: true },
];

const NGUON_DANH_GIA: NguonLoc<DongDanhGia> = {
  ngay: (r) => r.goc.date,
  nhom: [
    { id: "tt", nhan: "Trạng thái", lay: (r) => r.trangThai },
    { id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia },
    { id: "rating", nhan: "Đánh giá", lay: (r) => r.goc.rating },
    { id: "nguoi", nhan: "Người ghi", lay: (r) => r.goc.createdBy },
  ],
  chuTim: (r) => [r.tenBia, r.maVt, r.goc.shift, r.goc.createdBy, r.goc.note].join("|"),
};

const SOAT_DANH_GIA = [
  { id: "hut", nhan: "Chiết hụt kế hoạch", dung: (r: DongDanhGia) => r.goc.actualBrewedQty < r.goc.plannedQty },
];

const GOM_DANH_GIA: KieuGom<DongDanhGia> = {
  thanh: "thuc",
  cach: [
    { id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia, khoan: (k, tc) => ({ ...tc, chon: { ...tc.chon, bia: [k] } }) },
    { id: "ngay", nhan: "Ngày", lay: (r) => r.goc.date, hien: isoSangVn, giam: true, khoan: (k, tc) => ({ ...tc, tu: k, den: k }) },
  ],
  cot: [
    { id: "ban", nhan: "Số bản", tinh: (ds) => ds.length },
    { id: "kh", nhan: "Kế hoạch (L)", tinh: (ds) => tongCot(ds, (r) => r.litKH) },
    { id: "thuc", nhan: "Thực chiết (L)", tinh: (ds) => tongCot(ds, (r) => r.litThuc) },
    {
      id: "dat",
      nhan: "Đạt %",
      tinh: (ds) => datPhanTram(tongCot(ds, (r) => r.litKH), tongCot(ds, (r) => r.litThuc)),
      cong: false,
    },
  ],
};

/** Nút duyệt / trả lại / xoá dưới mỗi bản ghi mở ra. */
function NutDuyet({
  trangThai,
  nhanDuyet,
  duocDuyet = true,
  busy,
  onDuyet,
  onTraLai,
  onXoa,
}: {
  trangThai?: string;
  nhanDuyet: string;
  duocDuyet?: boolean;
  busy: boolean;
  onDuyet: () => void;
  onTraLai: () => void;
  onXoa?: () => void;
}): ReactNode {
  return (
    <div className="flex flex-wrap gap-2">
      {duocDuyet && trangThai !== "approved" && (
        <button type="button" disabled={busy} onClick={onDuyet} className={nut.chinh}>
          <Check className="w-4 h-4" /> {nhanDuyet}
        </button>
      )}
      {duocDuyet && trangThai !== "returned" && (
        <button type="button" disabled={busy} onClick={onTraLai} className={nut.nguy}>
          <RotateCcw className="w-4 h-4" /> Trả lại
        </button>
      )}
      {onXoa && (
        <button type="button" disabled={busy} onClick={onXoa} className={cn(nut.phu, "ml-auto border-transparent shadow-none text-slate-500")}>
          <Trash2 className="w-4 h-4" /> Xoá
        </button>
      )}
    </div>
  );
}

export function SoLieuDanhGia({
  danhGia,
  products,
  busy,
  onDuyet,
  onXoa,
}: {
  danhGia: DanhGiaSanXuat[];
  products: Product[];
  busy: boolean;
  onDuyet: (id: string, status: "approved" | "returned", lyDo?: string) => Promise<void>;
  onXoa: (id: string) => Promise<void>;
}) {
  const [hoiLyDo, hopLyDo] = useHoiLyDo();
  const ds = useMemo<DongDanhGia[]>(() => {
    const sp = new Map(products.map((p) => [p.id, p]));
    return danhGia.map((g) => {
      const p = sp.get(g.productId);
      const l = (p?.capacityPerUnit ?? 0) / 1000;
      return {
        goc: g,
        tenBia: p?.name || g.productId,
        maVt: p?.materialCode || "",
        dvt: p?.unit || "",
        litKH: g.plannedQty * l,
        litThuc: Math.round(g.actualBrewedQty * l * 100) / 100,
        trangThai: g.approvalStatus === "approved" ? TT_DUYET.xong : g.approvalStatus === "returned" ? TT_DUYET.traLai : TT_DUYET.cho,
      };
    });
  }, [danhGia, products]);
  return (
    <>
      {hopLyDo}
      <BangDuLieu
        ten="Đánh giá sản lượng xưởng"
        tep="Danh-gia-san-luong"
        ds={ds}
        khoa={(r) => r.goc.id}
        cot={COT_DANH_GIA}
        nguon={NGUON_DANH_GIA}
        goiYTim="Tìm loại bia, ca, người ghi"
        kyDau="toan-bo"
        sapDau={{ cot: "ngay", giam: true }}
        oTong={{
          nhom: "tt",
          ds: TONG_DUYET,
          so: (d) => ({ chinh: `${formatNumber(d.length)} bản`, phu: `thực chiết ${lit(tongCot(d, (r) => r.litThuc))}` }),
        }}
        soat={SOAT_DANH_GIA}
        gom={GOM_DANH_GIA}
        chiTiet={({ goc }) => (
          <div className="space-y-3 text-sm">
            <AiLamGi goc={goc} />
            {goc.note && <p className="text-slate-600">Ghi chú: {goc.note}</p>}
            <NutDuyet
              trangThai={goc.approvalStatus}
              nhanDuyet="Duyệt"
              busy={busy}
              onDuyet={() => void onDuyet(goc.id, "approved")}
              onTraLai={async () => {
                const lyDo = await hoiLyDo({ tieuDe: "Trả lại đánh giá sản lượng", goiY: ["Số liệu sản lượng hoặc ghi chú ca chưa khớp"] });
                if (lyDo) void onDuyet(goc.id, "returned", lyDo);
              }}
              onXoa={() => void onXoa(goc.id)}
            />
          </div>
        )}
        the={(r) => ({
          tren: r.tenBia,
          phai: `${formatNumber(r.goc.actualBrewedQty)} ${r.dvt}`,
          duoi: (
            <span className="flex justify-between gap-3">
              <span>
                {isoSangVn(r.goc.date)}, kế hoạch {formatNumber(r.goc.plannedQty)}
              </span>
              <NhanTrangThai chu={r.trangThai} tong={mauDuyet(r.trangThai)} />
            </span>
          ),
        })}
        chuRong="Chưa có bản đánh giá sản lượng nào"
      />
    </>
  );
}

/* ------------------------------ Kiểm kê bồn ------------------------------ */

const TONG_KIEM_KE: { gt: string; tong: Tong }[] = [
  { gt: TT_KIEM_KE.cho, tong: "cho" },
  { gt: TT_KIEM_KE.chot, tong: "xong" },
  { gt: TT_KIEM_KE.thay, tong: "nhat" },
  { gt: TT_KIEM_KE.dotXuat, tong: "dang" },
  { gt: TT_KIEM_KE.traLai, tong: "loi" },
];
const mauKiemKe = (tt: string): Tong => TONG_KIEM_KE.find((x) => x.gt === tt)?.tong || "nhat";

interface DongBon {
  goc: KiemKeBon;
  tenBia: string;
  sucChua: number | null;
  trangThai: string;
}

const phanTramDay = (r: DongBon) => (r.sucChua ? Math.round((r.goc.liters / r.sucChua) * 1000) / 10 : null);

const COT_BON: CotHien<DongBon>[] = [
  { id: "thang", nhan: "Tháng", lay: (r) => r.goc.month, xuat: (r) => thangVn(r.goc.month), hien: (r) => thangVn(r.goc.month), rong: 10, lop: "whitespace-nowrap tabular-nums font-bold text-slate-900" },
  { id: "bon", nhan: "Bồn", lay: (r) => r.goc.tankId, phu: (r) => r.goc.tankGroup, rong: 10, lop: "whitespace-nowrap font-bold text-slate-900" },
  { id: "loai", nhan: "Loại bồn", lay: (r) => r.goc.tankGroup, rong: 10, chiXuat: true },
  { id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia, phu: (r) => r.goc.batchNumber && `Lô ${r.goc.batchNumber}`, rong: 38, lop: "min-w-60 font-bold text-slate-900" },
  { id: "lo", nhan: "Mã lô", lay: (r) => r.goc.batchNumber, rong: 14, chiXuat: true },
  // Tồn bồn là số tại một thời điểm: cộng nhiều tháng vào nhau là vô nghĩa, nên không đặt `cong`.
  { id: "lit", nhan: "Lít", kieu: "so", lay: (r) => r.goc.liters, rong: 12, lop: "font-bold text-slate-900" },
  { id: "suc", nhan: "Sức chứa", kieu: "so", lay: (r) => r.sucChua, rong: 12 },
  { id: "day", nhan: "Đầy %", kieu: "so", lay: phanTramDay, rong: 9 },
  { id: "tt", nhan: "Trạng thái", lay: (r) => r.trangThai, hien: (r) => <NhanTrangThai chu={r.trangThai} tong={mauKiemKe(r.trangThai)} />, rong: 22 },
  { id: "nguoi", nhan: "Người kiểm", lay: (r) => r.goc.createdBy, rong: 22, chiXuat: true },
  { id: "duyet", nhan: "Người ký duyệt", lay: (r) => nguoiDuyet(r.goc), rong: 22, chiXuat: true },
];

const NGUON_BON: NguonLoc<DongBon> = {
  ngay: (r) => `${r.goc.month}-01`,
  nhom: [
    { id: "tt", nhan: "Trạng thái", lay: (r) => r.trangThai },
    { id: "loai", nhan: "Loại bồn", lay: (r) => r.goc.tankGroup },
    { id: "bon", nhan: "Bồn", lay: (r) => r.goc.tankId },
    { id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia },
  ],
  chuTim: (r) => [r.goc.tankId, r.tenBia, r.goc.batchNumber, r.goc.createdBy].join("|"),
};

const SOAT_BON = [{ id: "vuot", nhan: "Vượt sức chứa", dung: (r: DongBon) => (phanTramDay(r) ?? 0) > 100 }];

const litChot = (ds: DongBon[], nhom?: string) =>
  tongCot(ds.filter((r) => r.trangThai === TT_KIEM_KE.chot && (!nhom || r.goc.tankGroup === nhom)), (r) => r.goc.liters);

const GOM_BON: KieuGom<DongBon> = {
  thanh: "tong",
  cach: [
    {
      id: "thang",
      nhan: "Tháng",
      lay: (r) => r.goc.month,
      hien: thangVn,
      giam: true,
      khoan: (k, tc) => locThang(tc, k),
    },
  ],
  cot: [
    { id: "chot", nhan: "Bồn đã chốt", tinh: (ds) => ds.filter((r) => r.trangThai === TT_KIEM_KE.chot).length, cong: false },
    { id: "cho", nhan: "Chờ ký", tinh: (ds) => ds.filter((r) => r.trangThai === TT_KIEM_KE.cho).length, cong: false },
    { id: "fst", nhan: "FST (L)", tinh: (ds) => litChot(ds, "FST"), cong: false },
    { id: "bbt", nhan: "BBT (L)", tinh: (ds) => litChot(ds, "BBT"), cong: false },
    { id: "tong", nhan: "Tổng đã chốt (L)", tinh: (ds) => litChot(ds), cong: false },
  ],
};

export function SoLieuKiemKeBon({
  kiemKeBon,
  products,
  anhTheoChungTu,
  duocKy,
  busy,
  onDuyet,
  onXoa,
}: {
  kiemKeBon: KiemKeBon[];
  products: Product[];
  anhTheoChungTu: Map<string, AnhChungTu[]>;
  duocKy: boolean;
  busy: boolean;
  onDuyet: (id: string, status: "approved" | "returned", lyDo?: string) => Promise<void>;
  onXoa: (id: string) => Promise<void>;
}) {
  const [hoiLyDo, hopLyDo] = useHoiLyDo();
  const ds = useMemo<DongBon[]>(() => {
    const sp = new Map(products.map((p) => [p.id, p.name]));
    const chot = new Set([...new Set(kiemKeBon.map((k) => k.month))].flatMap((t) => kiemKeBonCuaThang(kiemKeBon, t).map((k) => k.id)));
    return kiemKeBon.map((k) => ({
      goc: k,
      tenBia: sp.get(k.productId) || k.productId,
      sucChua: DANH_SACH_BON_BIA.find((b) => b.id === k.tankId)?.sucChuaLit ?? null,
      trangThai: trangThaiKiemKe(k, chot.has(k.id)),
    }));
  }, [kiemKeBon, products]);

  const ky = (kk: KiemKeBon) => {
    const daChot = kiemKeBonCuaThang(kiemKeBon, kk.month).find((x) => x.tankId === kk.tankId);
    const hoi = daChot
      ? `Bồn ${kk.tankId} tháng ${thangVn(kk.month)} đã chốt ${formatNumber(daChot.liters)} L.\n\nKý duyệt bản này (${formatNumber(kk.liters)} L) sẽ THAY làm số chốt tháng. Tiếp tục?`
      : `Ký duyệt và CHỐT bồn ${kk.tankId} tháng ${thangVn(kk.month)}: ${formatNumber(kk.liters)} L?`;
    if (window.confirm(hoi)) void onDuyet(kk.id, "approved");
  };

  return (
    <>
      {hopLyDo}
      <BangDuLieu
        ten="Kiểm kê bồn FST, BBT"
        tep="Kiem-ke-bon"
        ds={ds}
        khoa={(r) => r.goc.id}
        cot={COT_BON}
        nguon={NGUON_BON}
        goiYTim="Tìm bồn, loại bia, mã lô"
        kyDau="toan-bo"
        sapDau={{ cot: "thang", giam: true }}
        oTong={{
          nhom: "tt",
          ds: TONG_KIEM_KE,
          so: (d) => {
            // Một bồn có thể kiểm lại nhiều lần trong tháng: chỉ cộng bản đã chốt.
            const thang = new Set(d.map((r) => r.goc.month)).size;
            const chot = litChot(d);
            const bon = `${new Set(d.map((r) => r.goc.tankId)).size} bồn`;
            return { chinh: `${formatNumber(d.length)} bản`, phu: thang > 1 ? `${thang} tháng` : chot ? `đã chốt ${lit(chot)}` : bon };
          },
        }}
        soat={SOAT_BON}
        gom={GOM_BON}
        chiTiet={({ goc }) => (
          <div className="space-y-4">
            <HangAnh anh={anhTheoChungTu.get(goc.id) || []} nhan={`Bồn ${goc.tankId} tháng ${thangVn(goc.month)}`} />
            <AiLamGi goc={goc} />
            <KhoiKyBienBan
              noiDung={noiDungKiemKeBon(goc)}
              cot={[
                { nhan: "Người kiểm kê", sig: goc.nguoiLapSig },
                { nhan: "Giám sát xưởng ký duyệt", sig: goc.approvalStatus === "approved" ? goc.duyetSig : null },
              ]}
            />
            <NutDuyet
              trangThai={goc.approvalStatus}
              nhanDuyet="Ký duyệt, chốt tháng"
              duocDuyet={duocKy}
              busy={busy}
              onDuyet={() => ky(goc)}
              onTraLai={async () => {
                const lyDo = await hoiLyDo({ tieuDe: `Trả lại kiểm kê bồn ${goc.tankId}`, goiY: ["Số đo lít bồn hoặc ảnh thước đo chưa rõ"] });
                if (lyDo) void onDuyet(goc.id, "returned", lyDo);
              }}
              onXoa={() => void onXoa(goc.id)}
            />
          </div>
        )}
        the={(r) => ({
          tren: `${r.goc.tankId}, ${r.tenBia}`,
          phai: lit(r.goc.liters),
          duoi: (
            <span className="flex justify-between gap-3">
              <span>Tháng {thangVn(r.goc.month)}</span>
              <NhanTrangThai chu={r.trangThai} tong={mauKiemKe(r.trangThai)} />
            </span>
          ),
        })}
        chuRong="Chưa có bản kiểm kê bồn nào"
      />
    </>
  );
}

/* ------------------------------ Kiểm kê keg và lít (Xưởng, Kho tổng) ------------------------------ */

interface DongKeg {
  goc: KiemKeKegLit;
  /** null: bản lưu trước 19/11/2026 ghi nhầm "keg" bằng tổng số lon. */
  keg: number | null;
  lech: number;
  soAnh: number;
  trangThai: string;
}

const lechTon = (it: KiemKeKegItem) =>
  typeof it.bookQuantity === "number" ? Math.round((it.quantity - it.bookQuantity) * 100) / 100 : null;
const coTon = (r: KiemKeKegLit) => r.items.some((i) => typeof i.bookQuantity === "number");
const coSo = (it: KiemKeKegItem) => it.quantity > 0 || typeof it.bookQuantity === "number";

/** "21 keg (20 đầy, 1 vơi 10,9 L)" hoặc "5 thùng, 3 lon lẻ". */
function cachDem(it: KiemKeKegItem): string {
  const kien = it.kienDem;
  const le = it.leDem || 0;
  if (typeof kien !== "number" || (!kien && !le)) return "";
  if (it.unit === "Lít" || it.unit === "L")
    return le ? `${formatNumber(soKegCuaDong("Lít", kien, le))} keg (${formatNumber(kien)} đầy, 1 vơi ${formatNumber(le)} L)` : `${formatNumber(kien)} keg đầy`;
  return `${formatNumber(kien)} thùng${le ? `, ${formatNumber(le)} lon lẻ` : ""}`;
}

const COT_KEG: CotHien<DongKeg>[] = [
  { id: "ngay", nhan: "Ngày kiểm", kieu: "ngay", lay: (r) => r.goc.date, phu: (r) => r.goc.shiftOrPeriod, rong: 12, lop: "font-bold text-slate-900" },
  { id: "keg", nhan: "Keg đếm", kieu: "so", lay: (r) => r.keg, rong: 10 },
  { id: "lit", nhan: "Lít", kieu: "so", lay: (r) => r.goc.totalLiters, rong: 12, lop: "font-bold text-slate-900" },
  { id: "ma", nhan: "Mặt hàng", kieu: "so", lay: (r) => r.goc.items.filter(coSo).length, rong: 10 },
  {
    id: "lech",
    nhan: "Lệch tồn app",
    kieu: "so",
    lay: (r) => (coTon(r.goc) ? r.lech : null),
    hien: (r) =>
      !coTon(r.goc) ? (
        <span className="text-slate-300">–</span>
      ) : r.lech ? (
        <span className="font-semibold text-rose-700 dark:text-rose-400">{r.lech} mã</span>
      ) : (
        <span className="font-semibold text-emerald-700">Khớp</span>
      ),
    rong: 12,
  },
  { id: "anh", nhan: "Ảnh", kieu: "so", lay: (r) => r.soAnh, hien: (r) => r.soAnh || <span className="font-semibold text-rose-700 dark:text-rose-400">Thiếu</span>, rong: 7 },
  { id: "nguoi", nhan: "Người kiểm", lay: (r) => r.goc.createdBy, phu: (r) => gioKy(r.goc.createdAt), rong: 22, lop: "whitespace-nowrap" },
  { id: "tt", nhan: "Trạng thái", lay: (r) => r.trangThai, hien: (r) => <NhanTrangThai chu={r.trangThai} tong={mauKiemKe(r.trangThai)} />, rong: 20 },
];

const NGUON_KEG: NguonLoc<DongKeg> = {
  ngay: (r) => r.goc.date,
  nhom: [
    { id: "tt", nhan: "Trạng thái", lay: (r) => r.trangThai },
    { id: "nguoi", nhan: "Người kiểm", lay: (r) => r.goc.createdBy },
  ],
  chuTim: (r) => [r.goc.shiftOrPeriod, r.goc.createdBy, r.goc.note, ...r.goc.items.filter(coSo).map((i) => i.productName)].join("|"),
};

const SOAT_KEG = [
  { id: "lech", nhan: "Lệch tồn app", dung: (r: DongKeg) => r.lech > 0 },
  { id: "anh", nhan: "Thiếu ảnh", dung: (r: DongKeg) => !r.soAnh },
];

interface DongKegXuat {
  r: DongKeg;
  /** Trống: bản kiểm không đếm được mặt hàng nào vẫn phải có mặt trong tệp. */
  it?: KiemKeKegItem;
  /** Số keg của CẢ bản chỉ ghi ở dòng đầu, để cộng cột trong Excel không bị nhân lên. */
  dau: boolean;
}
const dongKegXuat = (ds: DongKeg[]): DongKegXuat[] =>
  ds.flatMap((r) => {
    const its: (KiemKeKegItem | undefined)[] = r.goc.items.filter(coSo);
    return (its.length ? its : [undefined]).map((it, i) => ({ r, it, dau: i === 0 }));
  });

/** Tệp Excel kiểm kê: mỗi mặt hàng một dòng, để đối chiếu được ngay. */
const COT_KEG_XUAT: Cot<DongKegXuat>[] = [
  { id: "ngay", nhan: "Ngày kiểm", kieu: "ngay", lay: (x) => x.r.goc.date, rong: 12 },
  { id: "ky", nhan: "Ca / kỳ", lay: (x) => x.r.goc.shiftOrPeriod, rong: 30 },
  { id: "bia", nhan: "Loại bia", lay: (x) => x.it?.productName ?? "Không đếm được mặt hàng nào", rong: 38 },
  { id: "dvt", nhan: "ĐVT", lay: (x) => x.it?.unit, rong: 7 },
  { id: "dem", nhan: "Đếm thực tế", kieu: "so", lay: (x) => x.it?.quantity, rong: 13 },
  { id: "cach", nhan: "Cách đếm", lay: (x) => x.it && cachDem(x.it), rong: 34 },
  { id: "ton", nhan: "Tồn app", kieu: "so", lay: (x) => x.it?.bookQuantity, rong: 12 },
  { id: "lech", nhan: "Lệch", kieu: "so", lay: (x) => x.it && lechTon(x.it), rong: 11 },
  { id: "lit", nhan: "Lít", kieu: "so", lay: (x) => x.it?.liters, rong: 12 },
  { id: "keg", nhan: "Keg đếm cả bản", kieu: "so", lay: (x) => (x.dau ? x.r.keg : null), rong: 16 },
  { id: "tt", nhan: "Trạng thái", lay: (x) => x.r.trangThai, rong: 22 },
  { id: "nguoi", nhan: "Người kiểm", lay: (x) => x.r.goc.createdBy, rong: 22 },
  { id: "duyet", nhan: "Người ký duyệt", lay: (x) => nguoiDuyet(x.r.goc), rong: 22 },
  { id: "note", nhan: "Ghi chú", lay: (x) => x.r.goc.note, rong: 30 },
];

export function SoLieuKiemKeKeg({
  ten,
  tep,
  records,
  laChot,
  anhTheoChungTu,
  tenNguoiDuyet,
  busy,
  onKy,
  onTraLai,
  onXoa,
}: {
  ten: string;
  tep: string;
  records: KiemKeKegLit[];
  /** Bản này đang là bản chốt của tháng nào không. */
  laChot: Map<string, string>;
  anhTheoChungTu: Map<string, AnhChungTu[]>;
  tenNguoiDuyet: string;
  busy: boolean;
  onKy?: (r: KiemKeKegLit) => void;
  onTraLai?: (id: string, lyDo: string) => void;
  onXoa?: (id: string) => void;
}) {
  const [hoiLyDo, hopLyDo] = useHoiLyDo();
  const ds = useMemo<DongKeg[]>(
    () =>
      records.map((r) => {
        const lon = r.items.reduce((t, i) => (i.unit === "Lít" || i.unit === "L" ? t : t + (Number(i.quantity) || 0)), 0);
        return {
          goc: r,
          keg: lon > 0 && Number(r.totalKegs) === lon ? null : r.totalKegs,
          lech: r.items.filter((i) => Math.abs(lechTon(i) ?? 0) >= 0.01).length,
          soAnh: anhTheoChungTu.get(r.id)?.length || 0,
          trangThai: laKiemKeDotXuat(r) ? TT_KIEM_KE.dotXuat : trangThaiKiemKe(r, laChot.has(r.id)),
        };
      }),
    [records, laChot, anhTheoChungTu],
  );

  // Xưởng không đối chiếu tồn app: cột lệch luôn trống thì bỏ hẳn.
  const cot = useMemo(
    () => (records.some(coTon) ? COT_KEG : COT_KEG.filter((c) => c.id !== "lech")),
    [records],
  );

  const chiTiet = ({ goc }: DongKeg) => {
    const hienTon = coTon(goc);
    const o = "px-3 py-2 border-b border-slate-200";
    return (
      <div className="space-y-4">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-[13px] text-slate-500">
                <tr>
                  <th className={cn(o, "text-left")}>Loại bia</th>
                  <th className={cn(o, "text-right")}>Đếm</th>
                  {hienTon && <th className={cn(o, "text-right")}>Tồn app</th>}
                  {hienTon && <th className={cn(o, "text-right")}>Lệch</th>}
                  <th className={cn(o, "text-right")}>Lít</th>
                </tr>
              </thead>
              <tbody className="tabular-nums text-slate-700 [&>tr:last-child>td]:border-b-0">
                {goc.items.filter(coSo).map((it) => {
                  const l = lechTon(it);
                  return (
                    <tr key={it.productId}>
                      <td className={o}>
                        <span className="font-semibold text-slate-900">{it.productName}</span>
                        {cachDem(it) && <span className="block text-[13px] text-slate-500">{cachDem(it)}</span>}
                      </td>
                      <td className={cn(o, "text-right whitespace-nowrap font-bold text-slate-900")}>
                        {formatNumber(it.quantity)} {it.unit}
                      </td>
                      {hienTon && <td className={cn(o, "text-right")}>{it.bookQuantity === undefined ? "–" : formatNumber(it.bookQuantity)}</td>}
                      {hienTon && (
                        <td className={cn(o, "text-right font-bold whitespace-nowrap", l ? "text-rose-700 dark:text-rose-400" : "text-emerald-700")}>
                          {l === null ? "–" : l ? `${l > 0 ? "+" : ""}${formatNumber(l)}` : "Khớp"}
                        </td>
                      )}
                      <td className={cn(o, "text-right")}>{formatNumber(it.liters)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="space-y-3">
            <HangAnh anh={anhTheoChungTu.get(goc.id) || []} nhan={`Kiểm kê ${isoSangVn(goc.date)}`} />
            <AiLamGi goc={goc} />
            {laChot.has(goc.id) && <p className="text-sm font-semibold text-emerald-700">Bản chốt kiểm kê tháng {thangVn(laChot.get(goc.id)!)}</p>}
            {goc.note && <p className="text-sm text-slate-600">Ghi chú: {goc.note}</p>}
          </div>
        </div>
        <KhoiKyBienBan
          noiDung={noiDungKiemKeKeg(goc)}
          cot={[
            { nhan: "Người kiểm kê", sig: goc.nguoiLapSig },
            ...(laKiemKeDotXuat(goc) ? [] : [{ nhan: `${tenNguoiDuyet} ký duyệt`, sig: goc.approvalStatus === "approved" ? goc.duyetSig : null }]),
          ]}
        />
        <NutDuyet
          trangThai={goc.approvalStatus}
          nhanDuyet="Ký duyệt, chốt tháng"
          duocDuyet={!!onKy && !laKiemKeDotXuat(goc)}
          busy={busy}
          onDuyet={() => onKy?.(goc)}
          onTraLai={async () => {
            const lyDo = await hoiLyDo({ tieuDe: "Trả lại biên bản kiểm kê", goiY: ["Số keg đếm không khớp ảnh", "Ảnh mờ hoặc thiếu ảnh", "Cần đếm lại"] });
            if (lyDo) onTraLai?.(goc.id, lyDo);
          }}
          onXoa={onXoa && (() => onXoa(goc.id))}
        />
      </div>
    );
  };

  return (
    <>
      {hopLyDo}
      <BangDuLieu
        ten={ten}
        tep={tep}
        ds={ds}
        khoa={(r) => r.goc.id}
        cot={cot}
        nguon={NGUON_KEG}
        goiYTim="Tìm loại bia, ca, người kiểm"
        kyDau="toan-bo"
        sapDau={{ cot: "ngay", giam: true }}
        oTong={{
          nhom: "tt",
          ds: TONG_KIEM_KE,
          so: (d) => ({
            chinh: `${formatNumber(d.length)} bản`,
            phu: d.length ? `gần nhất ${isoSangVn(d.reduce((m, r) => (r.goc.date > m ? r.goc.date : m), ""))}` : "",
          }),
        }}
        soat={SOAT_KEG}
        chiTiet={chiTiet}
        xuatRieng={(d, tren) => bangXuat(dongKegXuat(d), COT_KEG_XUAT, tren)}
        the={(r) => ({
          tren: isoSangVn(r.goc.date),
          phai: lit(r.goc.totalLiters),
          duoi: (
            <span className="flex justify-between gap-3">
              <span>{r.goc.shiftOrPeriod}</span>
              <NhanTrangThai chu={r.trangThai} tong={mauKiemKe(r.trangThai)} />
            </span>
          ),
        })}
        chuRong="Chưa có bản kiểm kê nào"
      />
    </>
  );
}
