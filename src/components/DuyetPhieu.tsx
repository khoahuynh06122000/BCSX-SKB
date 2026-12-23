/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * BÀN DUYỆT PHIẾU GIAO BIA (23/12/2026)
 *
 * Dùng chung cho hai lần ký: xưởng duyệt xuất và kho tổng ký nhận. Người duyệt
 * làm đúng một việc lặp lại: nhìn ảnh, so với số trên phiếu, ký, sang phiếu
 * sau. Nên bên trái là hàng đợi, bên phải là MỘT phiếu với ảnh to và số to đứng
 * cạnh nhau; ký xong tự sang phiếu kế tiếp, không phải cuộn tìm lại.
 *
 * Phiếu cũ đứng trên: để lâu thì phải xử lý trước.
 */

import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, FileText, PenLine, RotateCcw } from "lucide-react";
import type { ImportSlip, Product, Transaction } from "../types";
import type { AnhChungTu } from "../anh/moHinh";
import OAnhLuoi from "../anh/OAnhLuoi";
import { quyDoiHienTrang } from "../lib/loBia";
import { cn, formatNumber, homNayDiaPhuong } from "../lib/utils";
import { isoSangVn } from "../lib/oNgay";
import { vnNorm } from "../lib/danhBa";
import { soNgayCho } from "../lib/viecCuaToi";
import { nut, OTim, useHoiLyDo, XemAnh } from "./GiaoDien";

export interface PhieuCho {
  code: string;
  slip?: ImportSlip;
  txs: Transaction[];
}

interface Props {
  ds: PhieuCho[];
  products: Product[];
  anhTheoChungTu: Map<string, AnhChungTu[]>;
  busy: boolean;
  /** Chữ trên nút ký — nói đúng hậu quả của lần ký này. */
  nhanDuyet: string;
  /** false = chỉ xem, không có nút ký / trả lại. */
  duocDuyet: boolean;
  onDuyet: (code: string) => Promise<void>;
  onTraLai: (code: string, lyDo: string) => Promise<void>;
  onMoBieuMau: (code: string) => void;
  /** Admin ký nháy xác nhận số (chỉ ở lần duyệt của xưởng). */
  onKyNhay?: (code: string) => Promise<void>;
  /** Có hiện trạng thái ký nháy không. */
  coKyNhay?: boolean;
  lyDoHayGap: string[];
  chuRong: string;
}

type Loc = "tat-ca" | "chua-nhay" | "thieu-anh";

export default function DuyetPhieu({
  ds,
  products,
  anhTheoChungTu,
  busy,
  nhanDuyet,
  duocDuyet,
  onDuyet,
  onTraLai,
  onMoBieuMau,
  onKyNhay,
  coKyNhay = false,
  lyDoHayGap,
  chuRong,
}: Props) {
  const [tim, setTim] = useState("");
  const [loc, setLoc] = useState<Loc>("tat-ca");
  const [chon, setChon] = useState("");
  /** Điện thoại: đang ở danh sách hay đang mở một phiếu. */
  const [moChiTiet, setMoChiTiet] = useState(false);
  const [anhChon, setAnhChon] = useState(0);
  const [phongTo, setPhongTo] = useState(false);
  const [hoiLyDo, hopLyDo] = useHoiLyDo();
  const viTriCu = useRef(0);
  const dinhRef = useRef<HTMLDivElement>(null);
  const homNay = homNayDiaPhuong();

  const sp = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const anhCua = (code: string) => anhTheoChungTu.get(code) || [];
  const ngayCua = (x: PhieuCho) => x.slip?.date || String(x.txs[0]?.date || "").slice(0, 10);
  const litCua = (x: PhieuCho) =>
    x.txs.reduce((s, t) => s + (t.quantity || 0) * ((sp.get(t.productId)?.capacityPerUnit || 1000) / 1000), 0);

  const xep = useMemo(() => [...ds].sort((a, b) => a.code.localeCompare(b.code)), [ds]);
  const demNhay = xep.filter((x) => !x.slip?.nhaySig).length;
  const demThieuAnh = xep.filter((x) => !anhCua(x.code).length).length;
  const khoaTim = vnNorm(tim);
  const hien = xep.filter((x) => {
    if (loc === "chua-nhay" && x.slip?.nhaySig) return false;
    if (loc === "thieu-anh" && anhCua(x.code).length) return false;
    if (!khoaTim) return true;
    return vnNorm(
      [x.code, isoSangVn(ngayCua(x)), x.slip?.creatorSig?.name, ...x.txs.flatMap((t) => [t.productName, t.batchNumber])].join(" "),
    ).includes(khoaTim);
  });

  if (!xep.length) {
    return (
      <div className="py-16 px-6 text-center bg-white rounded-2xl border border-slate-200">
        <Check className="w-9 h-9 mx-auto text-emerald-600" />
        <p className="mt-3 text-base font-bold text-slate-900">Đã xử lý hết phiếu</p>
        <p className="mt-1 text-sm text-slate-500">{chuRong}</p>
      </div>
    );
  }

  // Phiếu vừa ký rời khỏi danh sách → đứng yên tại chỗ, tức là sang phiếu sau.
  const viTri = hien.findIndex((x) => x.code === chon);
  const i = viTri >= 0 ? viTri : Math.min(viTriCu.current, Math.max(0, hien.length - 1));
  viTriCu.current = i;
  const x = hien[i] as PhieuCho | undefined;

  const mo = (code: string) => {
    setChon(code);
    setAnhChon(0);
    setMoChiTiet(true);
    // Điện thoại: danh sách dài, mở phiếu phải thấy từ đầu phiếu.
    if (window.innerWidth < 1024) setTimeout(() => dinhRef.current?.scrollIntoView({ block: "start" }), 0);
  };

  const traLai = async (code: string) => {
    const lyDo = await hoiLyDo({ tieuDe: `Trả lại phiếu ${code}`, goiY: lyDoHayGap, nut: "Trả lại phiếu" });
    if (lyDo) await onTraLai(code, lyDo);
  };

  const oLoc: { id: Loc; nhan: string; so: number }[] = [
    { id: "tat-ca", nhan: "Tất cả", so: xep.length },
    ...(coKyNhay && demNhay ? [{ id: "chua-nhay" as const, nhan: "Chưa ký nháy", so: demNhay }] : []),
    ...(demThieuAnh ? [{ id: "thieu-anh" as const, nhan: "Thiếu ảnh", so: demThieuAnh }] : []),
  ];

  const anh = x ? anhCua(x.code) : [];
  const anhDang = anh[Math.min(anhChon, anh.length - 1)];
  const soNgay = x ? soNgayCho(ngayCua(x), homNay) : 0;

  return (
    <div ref={dinhRef} className="scroll-mt-2 grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-4 items-start">
      {hopLyDo}

      {/* ---------- Hàng đợi ---------- */}
      <div className={cn("min-w-0 bg-white rounded-2xl border border-slate-200 lg:sticky lg:top-0", moChiTiet && "hidden lg:block")}>
        <div className="p-3 space-y-2 border-b border-slate-200">
          <OTim value={tim} onChange={setTim} goiY="Tìm số phiếu, bia, mã lô" />
          {oLoc.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {oLoc.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={loc === o.id}
                  onClick={() => setLoc(o.id)}
                  className={cn(
                    "px-2.5 min-h-9 rounded-lg text-sm border",
                    loc === o.id
                      ? "border-primary bg-amber-50 text-slate-900 font-bold"
                      : "border-slate-200 text-slate-600 hover:border-slate-400",
                  )}
                >
                  {o.nhan} <span className="tabular-nums">{o.so}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <ul className="lg:max-h-[calc(100dvh-310px)] lg:min-h-60 overflow-y-auto custom-scrollbar divide-y divide-slate-100">
          {hien.map((p) => {
            const cho = soNgayCho(ngayCua(p), homNay);
            const dang = p.code === x?.code;
            const soAnh = anhCua(p.code).length;
            return (
              <li key={p.code}>
                <button
                  type="button"
                  aria-current={dang ? "true" : undefined}
                  onClick={() => mo(p.code)}
                  className={cn(
                    "w-full text-left px-4 py-3 border-l-4 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                    dang ? "lg:border-primary lg:bg-amber-50 border-transparent" : "border-transparent hover:bg-slate-50",
                  )}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-[15px] font-bold text-slate-900">{p.code}</span>
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatNumber(Math.round(litCua(p) * 10) / 10)} L
                    </span>
                  </span>
                  <span className="mt-0.5 flex items-baseline justify-between gap-2 text-[13px] text-slate-500">
                    <span className="truncate">{p.txs.map((t) => t.productName).join(", ")}</span>
                    <span className={cn("shrink-0", cho >= 2 && "text-rose-700 dark:text-rose-400 font-semibold")}>
                      {cho === 0 ? "hôm nay" : `chờ ${cho} ngày`}
                    </span>
                  </span>
                  {(!soAnh || (coKyNhay && p.slip?.nhaySig)) && (
                    <span className="mt-1 flex gap-3 text-[13px] font-semibold">
                      {!soAnh && <span className="text-rose-700 dark:text-rose-400">Thiếu ảnh</span>}
                      {coKyNhay && p.slip?.nhaySig && (
                        <span className="text-emerald-700 dark:text-emerald-400">Đã ký nháy</span>
                      )}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          {!hien.length && (
            <li className="p-6 text-center text-sm text-slate-500">
              Không có phiếu nào khớp.{" "}
              <button
                type="button"
                className="font-bold text-primary underline"
                onClick={() => {
                  setTim("");
                  setLoc("tat-ca");
                }}
              >
                Bỏ lọc
              </button>
            </li>
          )}
        </ul>
      </div>

      {/* ---------- Phiếu đang xem ---------- */}
      {x && (
        <section
          aria-label={`Phiếu ${x.code}`}
          className={cn("min-w-0 bg-white rounded-2xl border border-slate-200", !moChiTiet && "hidden lg:block")}
        >
          <header className="flex items-start gap-3 p-4 sm:p-5">
            <button
              type="button"
              onClick={() => setMoChiTiet(false)}
              aria-label="Về danh sách phiếu"
              className="lg:hidden -ml-2 w-11 h-11 shrink-0 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-slate-900">{x.code}</h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Ngày {isoSangVn(ngayCua(x))}, {x.slip?.creatorSig?.name || x.txs[0]?.createdBy || "không rõ người"} lập.
                {soNgay >= 2 && <strong className="text-rose-700 dark:text-rose-400"> Đã chờ {soNgay} ngày.</strong>}
              </p>
              {x.slip?.managerSig && (
                <p className="text-sm text-emerald-700 dark:text-emerald-400 font-semibold">
                  {x.slip.managerSig.name} đã duyệt xuất xưởng
                </p>
              )}
              {coKyNhay && (
                <p className={cn("text-sm", x.slip?.nhaySig ? "text-emerald-700 dark:text-emerald-400 font-semibold" : "text-slate-500")}>
                  {x.slip?.nhaySig ? `${x.slip.nhaySig.name} đã ký nháy xác nhận số` : "Admin chưa ký nháy xác nhận số"}
                </p>
              )}
            </div>
            <div className="flex items-center shrink-0">
              <button
                type="button"
                disabled={i <= 0}
                onClick={() => mo(hien[i - 1].code)}
                aria-label="Phiếu trước"
                className="w-11 h-11 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm text-slate-500 tabular-nums">
                {i + 1}/{hien.length}
              </span>
              <button
                type="button"
                disabled={i >= hien.length - 1}
                onClick={() => mo(hien[i + 1].code)}
                aria-label="Phiếu sau"
                className="w-11 h-11 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 px-4 sm:px-5 pb-5">
            {/* Số trên phiếu */}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-500 mb-1">Số trên phiếu</h3>
              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {x.txs.map((t) => {
                  const p = sp.get(t.productId);
                  const [chinh, phu] = tachQuyDoi(quyDoiHienTrang(p, t.quantity));
                  return (
                    <li key={t.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[15px] font-bold text-slate-900 leading-snug">{t.productName}</p>
                        <p className="text-sm text-slate-500">
                          {t.batchNumber ? `Lô ${t.batchNumber}` : "Chưa có mã lô"}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-2xl font-bold text-slate-900 tabular-nums leading-tight">{chinh}</p>
                        <p className="text-sm text-slate-500 tabular-nums">
                          {formatNumber(t.quantity)} {p?.unit}
                          {phu && `, ${phu}`}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {x.txs.length > 1 && (
                <p className="pt-3 flex justify-between text-sm text-slate-600">
                  Cả phiếu
                  <strong className="text-slate-900 tabular-nums">
                    {formatNumber(Math.round(litCua(x) * 10) / 10)} L
                  </strong>
                </p>
              )}
              {x.slip?.note && (
                <p className="mt-3 p-3 rounded-xl bg-slate-50 text-sm text-slate-700">Ghi chú: {x.slip.note}</p>
              )}
            </div>

            {/* Ảnh hiện trạng */}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-500 mb-2">
                Ảnh hiện trạng{anh.length > 1 ? `, ${anh.length} tấm` : ""}
              </h3>
              {anhDang ? (
                <>
                  <button
                    type="button"
                    onClick={() => setPhongTo(true)}
                    aria-label="Phóng to ảnh"
                    className="block w-full h-64 sm:h-80 rounded-xl overflow-hidden bg-slate-100 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <OAnhLuoi
                      key={anhDang.id}
                      url={anhDang.url}
                      alt={`Ảnh hiện trạng phiếu ${x.code}`}
                      rong={1200}
                      className="w-full h-full object-contain"
                    />
                  </button>
                  {anh.length > 1 && (
                    <div className="mt-2 flex gap-2 overflow-x-auto custom-scrollbar pb-1">
                      {anh.map((a, k) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setAnhChon(k)}
                          aria-label={`Xem ảnh ${k + 1}`}
                          aria-pressed={a.id === anhDang.id}
                          className={cn(
                            "w-20 h-16 shrink-0 rounded-lg overflow-hidden border-2",
                            a.id === anhDang.id ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                          )}
                        >
                          <OAnhLuoi url={a.url} alt="" rong={200} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="h-40 rounded-xl border border-dashed border-rose-300 bg-rose-50 flex items-center justify-center px-6 text-center text-sm font-semibold text-rose-800 dark:text-rose-300">
                  Phiếu này chưa có ảnh hiện trạng. Trả lại để người lập bổ sung.
                </div>
              )}
            </div>
          </div>

          {/* Thanh nút: luôn nằm trong tầm tay, không phải cuộn xuống tìm. */}
          <footer className="sticky -bottom-3 sm:-bottom-6 z-10 bg-white border-t border-slate-200 rounded-b-2xl p-3 sm:px-5 flex flex-wrap items-center gap-2">
            {duocDuyet && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setAnhChon(0);
                  void onDuyet(x.code);
                }}
                className={cn(nut.chinh, "w-full sm:w-auto sm:px-6")}
              >
                <Check className="w-4 h-4" /> {nhanDuyet}
              </button>
            )}
            {onKyNhay && !x.slip?.nhaySig && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setChon(x.code);
                  void onKyNhay(x.code);
                }}
                className={cn(nut.phu, "flex-1 sm:flex-none px-3")}
                title="Admin xác nhận đã đối chiếu số trên phiếu"
              >
                <PenLine className="w-4 h-4" /> Ký nháy
              </button>
            )}
            {duocDuyet && (
              <button type="button" disabled={busy} onClick={() => void traLai(x.code)} className={cn(nut.nguy, "flex-1 sm:flex-none px-3")}>
                <RotateCcw className="w-4 h-4" /> Trả lại
              </button>
            )}
            <button
              type="button"
              onClick={() => onMoBieuMau(x.code)}
              className={cn(nut.phu, "flex-1 sm:flex-none px-3 sm:ml-auto border-transparent")}
              title="Biểu mẫu BM-SKB-01"
            >
              <FileText className="w-4 h-4" /> Biểu mẫu
            </button>
          </footer>
        </section>
      )}

      {phongTo && x && anh.length > 0 && (
        <XemAnh anh={anh} dau={Math.min(anhChon, anh.length - 1)} tieuDe={x.code} onDong={() => setPhongTo(false)} />
      )}
    </div>
  );
}

/** "30 Keg (keg cuối 8,2L)" → ["30 keg", "keg cuối 8,2L"]; cỡ keg chuẩn thì khỏi nhắc. */
function tachQuyDoi(s: string): [string, string] {
  const m = /^(.*?)\s*\((.*)\)$/.exec(s);
  const chinh = (m ? m[1] : s).replace("Keg", "keg").replace("Thùng", "thùng");
  const phu = m && /cuối/.test(m[2]) ? m[2] : "";
  return [chinh, phu];
}
