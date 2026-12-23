/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * LÔ BIA KEG ĐÃ NHẬP KHO TỔNG (24/12/2026): lô nào có keg thiếu bia, còn bao
 * nhiêu lít, đã nằm bao nhiêu ngày. Lô cũ nhất lên đầu để giao keg thiếu trước.
 */

import { useMemo } from "react";
import { FileText } from "lucide-react";
import type { Partner, Product, Transaction } from "../types";
import { tongCot, type NguonLoc } from "../lib/bangDuLieu";
import { loBiaKeg, TT_LO, type DongLo, type LuotNhapLo } from "../lib/kegLo";
import { LIT_KEG_CHUAN } from "../lib/loBia";
import { isoSangVn } from "../lib/oNgay";
import { formatNumber, homNayDiaPhuong } from "../lib/utils";
import BangDuLieu, { NhanTrangThai, type CotHien, type KieuGom, type Tong } from "./BangDuLieu";
import { nut } from "./GiaoDien";

const TONG_LO: { gt: string; tong: Tong }[] = [
  { gt: TT_LO.thieu, tong: "cho" },
  { gt: TT_LO.daGiao, tong: "dang" },
  { gt: TT_LO.du, tong: "xong" },
];
const mauLo = (tt: string): Tong => TONG_LO.find((x) => x.gt === tt)?.tong || "nhat";
const hut = (r: DongLo) => Math.round((r.kegThieu * LIT_KEG_CHUAN - r.litThieu) * 100) / 100;
const giaoO = (l: LuotNhapLo) => (l.giao ? `${l.giao.noi}, ${isoSangVn(l.giao.ngay)}` : "");
const chuKegThieu = (r: DongLo) => r.luot.filter((l) => l.litThieu).map((l) => `${formatNumber(l.litThieu)} L`).join(" + ");

const COT: CotHien<DongLo>[] = [
  { id: "ngay", nhan: "Ngày nhập", kieu: "ngay", lay: (r) => r.ngay, phu: (r) => (r.soNgay ? `${r.soNgay} ngày trước` : "hôm nay"), rong: 12 },
  { id: "soNgay", nhan: "Số ngày từ lúc nhập", kieu: "so", lay: (r) => r.soNgay, rong: 12, chiXuat: true },
  { id: "lo", nhan: "Mã lô", lay: (r) => r.lo, rong: 24, lop: "font-bold text-slate-900" },
  { id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia, rong: 38, lop: "min-w-56 font-bold text-slate-900" },
  { id: "lit", nhan: "Tổng lít", kieu: "so", cong: true, lay: (r) => r.lit, rong: 12, lop: "font-bold text-slate-900" },
  { id: "keg", nhan: "Tổng keg", kieu: "so", cong: true, lay: (r) => r.keg, rong: 10 },
  { id: "kegThieu", nhan: "Keg thiếu", kieu: "so", cong: true, lay: (r) => r.kegThieu, rong: 10, hien: (r) => r.kegThieu || <span className="text-slate-300">–</span> },
  {
    id: "litThieu",
    nhan: "Lít keg thiếu",
    kieu: "so",
    lay: (r) => r.litThieu || null,
    hien: (r) => (r.kegThieu ? <strong className="text-slate-900">{chuKegThieu(r)}</strong> : <span className="text-slate-300">–</span>),
    phu: (r) => r.kegThieu > 0 && `hụt ${formatNumber(hut(r))} L`,
    rong: 14,
  },
  { id: "hut", nhan: "Hụt so với quy cách (L)", kieu: "so", lay: (r) => (r.kegThieu ? hut(r) : null), rong: 14, chiXuat: true },
  { id: "tt", nhan: "Trạng thái", lay: (r) => r.trangThai, hien: (r) => <NhanTrangThai chu={r.trangThai} tong={mauLo(r.trangThai)} />, rong: 24 },
  { id: "giao", nhan: "Đơn trùng số lít keg thiếu", lay: (r) => r.luot.map(giaoO).filter(Boolean).join("; "), rong: 34, chiXuat: true },
  { id: "phieu", nhan: "Phiếu nhập", lay: (r) => r.luot.map((l) => l.slipCode).filter(Boolean).join(", "), rong: 18, chiXuat: true },
];

const NGUON: NguonLoc<DongLo> = {
  ngay: (r) => r.ngay,
  nhom: [
    { id: "tt", nhan: "Trạng thái", lay: (r) => r.trangThai },
    { id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia },
  ],
  chuTim: (r) => [r.lo, r.tenBia, ...r.luot.map((l) => l.slipCode)].join("|"),
};

const TREO = { nhan: "có keg thiếu chưa thấy giao", dung: (r: DongLo) => r.trangThai === TT_LO.thieu };
const SOAT = [{ id: "lo", nhan: "Thiếu mã lô", dung: (r: DongLo) => !r.lo }];

const GOM: KieuGom<DongLo> = {
  thanh: "thieu",
  cach: [{ id: "bia", nhan: "Loại bia", lay: (r) => r.tenBia, khoan: (k, tc) => ({ ...tc, chon: { ...tc.chon, bia: [k] } }) }],
  cot: [
    { id: "lo", nhan: "Số lô", tinh: (ds) => ds.length },
    { id: "lit", nhan: "Tổng lít", tinh: (ds) => tongCot(ds, (r) => r.lit) },
    { id: "keg", nhan: "Tổng keg", tinh: (ds) => tongCot(ds, (r) => r.keg) },
    { id: "thieu", nhan: "Keg thiếu", tinh: (ds) => tongCot(ds, (r) => r.kegThieu) },
    { id: "litThieu", nhan: "Lít keg thiếu", tinh: (ds) => tongCot(ds, (r) => r.litThieu) },
  ],
};

export default function SoLieuLo({
  giaoDich,
  products,
  partners,
  onMoBieuMau,
}: {
  giaoDich: readonly Transaction[];
  products: readonly Product[];
  partners: readonly Partner[];
  onMoBieuMau: (code: string) => void;
}) {
  const homNay = homNayDiaPhuong();
  const ds = useMemo(() => loBiaKeg(giaoDich, products, partners, homNay), [giaoDich, products, partners, homNay]);

  const chiTiet = (r: DongLo) => (
    <ul className="space-y-3 text-sm">
      {r.luot.map((l) => (
        <li key={l.id} className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="font-bold text-slate-900">
              {[l.slipCode, isoSangVn(l.ngay)].filter(Boolean).join(", ")}: {formatNumber(l.lit)} L
            </p>
            <p className="text-slate-600">
              {formatNumber(l.day)} keg đủ {formatNumber(LIT_KEG_CHUAN)} L{l.litThieu ? `, 1 keg chỉ có ${formatNumber(l.litThieu)} L` : ""}
            </p>
            {l.litThieu > 0 && (
              <p className={l.giao ? "text-slate-600" : "font-semibold text-amber-800"}>
                {l.giao
                  ? `Có vẻ đã giao ${giaoO(l)}: đơn ${formatNumber(l.giao.lit)} L có đúng ${formatNumber(l.litThieu)} L lẻ.`
                  : "Chưa thấy đơn giao nào có đúng số lít lẻ này. Nên giao keg này trước."}
              </p>
            )}
          </div>
          {l.slipCode && (
            <button type="button" onClick={() => onMoBieuMau(l.slipCode)} className={nut.phu}>
              <FileText className="w-4 h-4" /> Biểu mẫu BM-SKB-01
            </button>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Đơn xuất chưa ghi mã lô nên app chưa biết mỗi lô còn lại bao nhiêu. Keg thiếu được coi là có vẻ đã giao khi có đơn trùng đúng số lít lẻ.
      </p>
      <BangDuLieu
        ten="Lô bia keg đã nhập kho"
        tep="Lo-bia-keg"
        ds={ds}
        khoa={(r) => r.id}
        cot={COT}
        nguon={NGUON}
        goiYTim="Tìm mã lô, loại bia, số phiếu"
        kyDau="thang-nay"
        sapDau={{ cot: "ngay", giam: false }}
        oTong={{
          nhom: "tt",
          ds: TONG_LO,
          so: (d) => ({ chinh: `${formatNumber(d.length)} lô`, phu: `${formatNumber(tongCot(d, (r) => r.kegThieu))} keg thiếu` }),
        }}
        treo={TREO}
        soat={SOAT}
        gom={GOM}
        chiTiet={chiTiet}
        the={(r) => ({
          tren: r.lo || "Chưa có mã lô",
          phai: r.kegThieu ? `thiếu: ${chuKegThieu(r)}` : `${formatNumber(r.keg)} keg`,
          duoi: (
            <span className="block space-y-1">
              <span className="block">
                {r.tenBia}, {isoSangVn(r.ngay)}
              </span>
              <NhanTrangThai chu={r.trangThai} tong={mauLo(r.trangThai)} />
            </span>
          ),
        })}
        chuRong="Chưa có lô bia keg nào nhập kho"
      />
    </div>
  );
}
