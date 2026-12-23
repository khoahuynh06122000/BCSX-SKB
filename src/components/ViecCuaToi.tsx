/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * MÀN MỞ ĐẦU: VIỆC ĐANG CHỜ + LỐI TẮT + TRA NHANH TỒN KHO (23/12/2026)
 *
 * Mọi vai trò mở app là vào đây. Phép tính việc nằm ở `lib/viecCuaToi.ts`.
 * Ba thẻ số trên cùng chỉ tóm lại `viec` / `ton` đang có — không đọc thêm gì.
 */

import { useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowRight, Check, ClipboardList, Hourglass, Package, type LucideIcon } from "lucide-react";
import type { Product } from "../types";
import type { ViecCho } from "../lib/viecCuaToi";
import { quyDoiHienTrang } from "../lib/loBia";
import { vnNorm } from "../lib/danhBa";
import { cn, formatNumber } from "../lib/utils";
import { nut, OTim } from "./GiaoDien";

export interface LoiTat {
  id: string;
  nhan: string;
  icon: LucideIcon;
}

interface Props {
  viec: ViecCho[];
  loiTat: LoiTat[];
  onMo: (tab: string, muc?: string) => void;
  /** null = vai trò không xem kho. */
  ton: { product: Product; soLuong: number; choDuyet: number; lit: number }[] | null;
}

type DongTon = NonNullable<Props["ton"]>[number];
type Loc = "tat" | "am" | "cho" | "lit" | "lon";

/** "Lít" → "lit", "Lon" → "lon": so đơn vị không phụ thuộc dấu / hoa thường. */
const loaiDonVi = (t: DongTon) => vnNorm(t.product.unit || "");

function hopLoc(t: DongTon, loc: Loc): boolean {
  if (loc === "am") return t.soLuong < 0;
  if (loc === "cho") return t.choDuyet > 0;
  if (loc === "lit") return loaiDonVi(t) === "lit";
  if (loc === "lon") return loaiDonVi(t) === "lon";
  return true;
}

const conHang = (t: DongTon) => t.soLuong !== 0 || t.choDuyet > 0;

export default function ViecCuaToi({ viec, loiTat, onMo, ton }: Props) {
  const [tim, setTim] = useState("");
  const [hetHang, setHetHang] = useState(false);
  const [loc, setLoc] = useState<Loc>("tat");
  const khoa = vnNorm(tim);

  const dsTon = useMemo(
    () =>
      (ton || [])
        .filter(
          (t) =>
            hopLoc(t, loc) &&
            (khoa ? vnNorm(`${t.product.name} ${t.product.materialCode || ""}`).includes(khoa) : hetHang || conHang(t)),
        )
        .sort((a, b) => b.lit - a.lit),
    [ton, khoa, hetHang, loc],
  );
  const soHet = (ton || []).filter((t) => hopLoc(t, loc) && !conHang(t)).length;

  /* Số cho ba thẻ tóm tắt và chip lọc */
  const tongLit = (ton || []).reduce((s, t) => s + t.lit, 0);
  const soAm = (ton || []).filter((t) => t.soLuong < 0).length;
  const dongCho = (ton || []).filter((t) => t.choDuyet > 0);
  const choTheoDonVi = new Map<string, number>();
  for (const t of dongCho) choTheoDonVi.set(t.product.unit, (choTheoDonVi.get(t.product.unit) || 0) + t.choDuyet);
  const soGap = viec.filter((v) => v.gap).length;

  const chip: { id: Loc; nhan: string }[] = [
    { id: "tat", nhan: "Tất cả" },
    { id: "am", nhan: `Âm kho (${soAm})` },
    { id: "cho", nhan: `Chờ ký (${dongCho.length})` },
    { id: "lit", nhan: "Lít" },
    { id: "lon", nhan: "Lon" },
  ];

  return (
    <div className="space-y-6">
      {ton && (
        <section aria-label="Tóm tắt" className="grid gap-3 sm:grid-cols-3">
          <TheSo
            icon={ClipboardList}
            nhan="Việc cần xử lý"
            mau={soGap ? "do" : viec.length ? "hophach" : "xanh"}
            so={formatNumber(viec.length)}
            phu={
              soGap ? (
                <span className="text-rose-700 font-semibold">{soGap} việc để lâu, làm trước</span>
              ) : viec.length ? (
                "Không việc nào quá hạn"
              ) : (
                <span className="text-emerald-700 font-semibold">Đã xử lý hết</span>
              )
            }
          />
          <TheSo
            icon={Package}
            nhan="Tồn kho hiện tại"
            mau="hophach"
            so={
              <>
                {formatNumber(Math.round(tongLit))} <span className="text-lg font-semibold text-slate-500">L</span>
              </>
            }
            phu={
              soAm ? (
                <button
                  type="button"
                  onClick={() => setLoc("am")}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold hover:ring-1 hover:ring-rose-500/40"
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> {soAm} mã đang âm kho
                </button>
              ) : (
                <span className="text-emerald-700 font-semibold">Không mã nào âm kho</span>
              )
            }
          />
          <TheSo
            icon={Hourglass}
            nhan="Đang chờ ký nhận"
            mau={dongCho.length ? "hophach" : "xanh"}
            so={
              <>
                {formatNumber(dongCho.length)} <span className="text-lg font-semibold text-slate-500">mã</span>
              </>
            }
            phu={
              choTheoDonVi.size
                ? [...choTheoDonVi].map(([dv, sl]) => `${formatNumber(sl)} ${dv}`).join(" · ")
                : "Không có hàng chờ ký nhận"
            }
          />
        </section>
      )}

      <div className={cn("grid gap-6 items-start", ton && "xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]")}>
        <div className="space-y-6 min-w-0">
          <section aria-labelledby="viec-cho">
            <h2 id="viec-cho" className="text-lg font-bold text-slate-900 mb-3">
              {viec.length ? `${viec.length} việc đang chờ` : "Việc đang chờ"}
            </h2>
            {viec.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex items-center gap-4">
                <span className="w-12 h-12 shrink-0 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <Check className="w-7 h-7 text-emerald-600" />
                </span>
                <p className="text-sm text-slate-600">
                  Không có việc nào chờ xử lý. Phiếu cần duyệt, đơn cần xác nhận sẽ hiện ở đây.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {viec.map((v) => (
                  <li key={v.ma}>
                    <button
                      type="button"
                      onClick={() => onMo(v.tab, v.muc)}
                      className="group relative w-full overflow-hidden text-left flex items-center gap-4 p-3 pl-5 sm:p-4 sm:pl-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                    >
                      <span
                        aria-hidden
                        className={cn("absolute left-0 inset-y-0 w-1.5", v.gap ? "bg-rose-500" : "bg-amber-500")}
                      />
                      <span
                        className={cn(
                          "w-16 h-16 shrink-0 rounded-xl flex flex-col items-center justify-center",
                          v.gap ? "bg-rose-50" : "bg-amber-50",
                        )}
                      >
                        <span
                          className={cn(
                            "block text-2xl font-bold font-mono tabular-nums leading-none",
                            v.gap ? "text-rose-700" : "text-slate-900",
                          )}
                        >
                          {v.so}
                        </span>
                        <span className="block mt-1 text-[13px] text-slate-500">{v.donVi}</span>
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center gap-2 flex-wrap">
                          <span className="text-[15px] font-bold text-slate-900">{v.tieuDe}</span>
                          {v.gap && (
                            <span className="px-2 rounded-full bg-rose-100 text-rose-700 text-[13px] font-semibold">để lâu</span>
                          )}
                        </span>
                        <span className="block text-sm text-slate-600">{v.moTa}</span>
                      </span>
                      <span
                        className={cn(
                          nut.phu,
                          "hidden sm:inline-flex shrink-0 group-hover:border-amber-500 group-hover:bg-amber-50 group-hover:text-slate-900",
                        )}
                      >
                        {v.nut} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                      <ArrowRight className="sm:hidden w-5 h-5 shrink-0 text-slate-400" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {loiTat.length > 0 && (
            <section aria-labelledby="mo-nhanh">
              <h2 id="mo-nhanh" className="text-lg font-bold text-slate-900 mb-3">
                Mở nhanh
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {loiTat.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onMo(l.id)}
                    className="group flex items-center gap-3 p-3 min-h-16 rounded-2xl border border-slate-200 bg-white shadow-sm text-left text-sm font-semibold text-slate-800 hover:-translate-y-0.5 hover:shadow-md hover:border-amber-500/50 active:translate-y-0 transition-all focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <span className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center bg-amber-50 text-amber-700 group-hover:bg-amber-700 group-hover:text-white transition-colors">
                      <l.icon className="w-5 h-5" />
                    </span>
                    <span className="min-w-0">{l.nhan}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {ton && (
          <section aria-labelledby="ton-kho" className="min-w-0">
            <div className="flex items-baseline justify-between gap-3 mb-3">
              <h2 id="ton-kho" className="text-lg font-bold text-slate-900">
                Tồn kho lúc này
              </h2>
              <p className="text-sm text-slate-600">
                Tổng{" "}
                <strong className="text-slate-900 font-mono tabular-nums">{formatNumber(Math.round(tongLit))} L</strong>
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-3 border-b border-slate-200 space-y-2.5">
                <OTim value={tim} onChange={setTim} goiY="Gõ tên bia, không cần dấu" />
                <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Lọc tồn kho">
                  {chip.map((c) => {
                    const chon = loc === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={chon}
                        onClick={() => setLoc(c.id)}
                        className={cn(
                          "shrink-0 px-3 min-h-9 rounded-full border text-[13px] font-semibold whitespace-nowrap transition-colors",
                          "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                          chon
                            ? c.id === "am"
                              ? "bg-rose-700 border-rose-700 text-white"
                              : "bg-slate-900 border-slate-900 text-white"
                            : "bg-white border-slate-300 text-slate-600 hover:border-slate-500 hover:text-slate-900",
                        )}
                      >
                        {c.nhan}
                      </button>
                    );
                  })}
                </div>
              </div>
              <ul className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto custom-scrollbar">
                {dsTon.map(({ product: p, soLuong, choDuyet }) => (
                  <li key={p.id} className="px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors">
                    <span
                      aria-hidden
                      title={soLuong < 0 ? "Âm kho" : choDuyet > 0 ? "Có hàng chờ ký nhận" : soLuong > 0 ? "Còn hàng" : "Đã hết"}
                      className={cn(
                        "w-2.5 h-2.5 shrink-0 rounded-full",
                        soLuong < 0
                          ? "bg-rose-500 ring-4 ring-rose-500/15"
                          : choDuyet > 0
                            ? "bg-amber-500 ring-4 ring-amber-500/15"
                            : soLuong > 0
                              ? "bg-emerald-500"
                              : "bg-slate-300",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                      {choDuyet > 0 && (
                        <p className="text-[13px] text-amber-800 font-mono tabular-nums">
                          +{formatNumber(choDuyet)} {p.unit} chờ ký nhận
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={cn(
                          "text-base font-bold font-mono tabular-nums",
                          soLuong < 0 ? "text-rose-700" : soLuong === 0 ? "text-slate-400" : "text-slate-900",
                        )}
                      >
                        {formatNumber(soLuong)} <span className="font-sans text-sm font-semibold">{p.unit}</span>
                      </p>
                      {soLuong > 0 && (
                        <p className="text-[13px] text-slate-500 tabular-nums">
                          {quyDoiHienTrang(p, soLuong).replace(/\s*\(.*\)$/, "").toLowerCase()}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
                {!dsTon.length && (
                  <li className="p-6 text-center text-sm text-slate-500">
                    {khoa
                      ? "Không có loại bia nào khớp."
                      : loc !== "tat"
                        ? "Không có loại bia nào trong nhóm này."
                        : "Kho chưa có hàng."}
                  </li>
                )}
              </ul>
              {!khoa && soHet > 0 && loc !== "am" && loc !== "cho" && (
                <button
                  type="button"
                  onClick={() => setHetHang((v) => !v)}
                  className="w-full min-h-11 border-t border-slate-200 text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                >
                  {hetHang ? "Ẩn loại đã hết" : `Hiện thêm ${soHet} loại đã hết`}
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/** Thẻ số tóm tắt: nhãn, số to, dòng phụ. Dải màu trên đầu theo trạng thái. */
function TheSo({
  icon: Icon,
  nhan,
  so,
  phu,
  mau,
}: {
  icon: LucideIcon;
  nhan: string;
  so: ReactNode;
  phu: ReactNode;
  mau: "do" | "hophach" | "xanh";
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-0 h-1",
          mau === "do" ? "bg-rose-500" : mau === "xanh" ? "bg-emerald-500" : "bg-amber-500",
        )}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-600">{nhan}</p>
        <span
          className={cn(
            "w-9 h-9 rounded-xl flex items-center justify-center",
            mau === "do" ? "bg-rose-50 text-rose-700" : mau === "xanh" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
          )}
        >
          <Icon className="w-[18px] h-[18px]" />
        </span>
      </div>
      <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-slate-900 leading-tight">{so}</p>
      <div className="mt-1.5 text-[13px] text-slate-500">{phu}</div>
    </div>
  );
}
