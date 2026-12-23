/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * MÀN MỞ ĐẦU: VIỆC ĐANG CHỜ + LỐI TẮT + TRA NHANH TỒN KHO (23/12/2026)
 *
 * Mọi vai trò mở app là vào đây. Phép tính việc nằm ở `lib/viecCuaToi.ts`.
 * Dải điều hành trên cùng chỉ tóm lại `viec` / `ton` đang có — không đọc thêm gì.
 *
 * Dải điều hành luôn tối (mạch nha rang) ở cả nền sáng lẫn nền tối: CHỈ dùng mã
 * hex, thang `stone` và rose/emerald/amber bậc 200–500 (không bị `.dark` đảo).
 * Số chạy (`useCountUp`) chỉ là hiển thị — phép tính vẫn dùng số gốc.
 */

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  ClipboardList,
  Hourglass,
  Package,
  type LucideIcon,
} from "lucide-react";
import type { Product } from "../types";
import { doKhoeTon, type ViecCho } from "../lib/viecCuaToi";
import { quyDoiHienTrang } from "../lib/loBia";
import { vnNorm } from "../lib/danhBa";
import { cn, formatNumber } from "../lib/utils";
import { nut, OTim } from "./GiaoDien";

export interface LoiTat {
  id: string;
  nhan: string;
  icon: LucideIcon;
}

/** `thieu` = có kho dữ liệu máy chủ từ chối / đọc hỏng. */
export type TinhTrangTai = "dang-tai" | "thieu" | "du";

interface Props {
  viec: ViecCho[];
  loiTat: LoiTat[];
  onMo: (tab: string, muc?: string) => void;
  /** Dữ liệu đã về đủ chưa. Chưa đủ thì KHÔNG được nói "xong hết việc", "0 L". */
  tinhTrang: TinhTrangTai;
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

/** Số lít của một đơn vị hàng — để thanh mật độ so được cả mặt hàng Lít lẫn Lon. */
const litMoiDonVi = (t: DongTon) =>
  t.soLuong ? Math.abs(t.lit / t.soLuong) : Math.max(0, t.product.capacityPerUnit || 0) / 1000;

/** Máy đặt "giảm chuyển động" thì số hiện thẳng, không chạy. */
const giamChuyenDong = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const MS_CHAY_SO = 550;

/** Số chạy từ giá trị đang hiện tới giá trị mới (~550ms, chậm dần cuối). */
function useCountUp(dich: number): number {
  const [so, setSo] = useState(() => (giamChuyenDong() ? dich : 0));
  const dang = useRef(so);
  useEffect(() => {
    if (giamChuyenDong() || !Number.isFinite(dich)) {
      dang.current = dich;
      setSo(dich);
      return;
    }
    const tu = dang.current;
    if (tu === dich) return;
    const t0 = performance.now();
    let id = requestAnimationFrame(function buoc(t: number) {
      const k = Math.min(1, Math.max(0, (t - t0) / MS_CHAY_SO));
      const v = k < 1 ? tu + (dich - tu) * (1 - (1 - k) ** 3) : dich;
      dang.current = v;
      setSo(v);
      if (k < 1) id = requestAnimationFrame(buoc);
    });
    return () => cancelAnimationFrame(id);
  }, [dich]);
  return so;
}

/** Máy đang có mạng không — mất mạng thì số trên màn là số cũ. */
function useCoMang(): boolean {
  const [co, setCo] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  useEffect(() => {
    const doi = () => setCo(navigator.onLine);
    window.addEventListener("online", doi);
    window.addEventListener("offline", doi);
    return () => {
      window.removeEventListener("online", doi);
      window.removeEventListener("offline", doi);
    };
  }, []);
  return co;
}

/** "thứ tư, 23/12/2026" → "Thứ tư, 23/12/2026". */
function homNayChu(): string {
  const s = new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function ViecCuaToi({ viec, loiTat, onMo, tinhTrang, ton }: Props) {
  const coMang = useCoMang();
  const khungTon = useRef<HTMLElement>(null);
  const du = tinhTrang === "du";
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

  /* Mốc 100% của thanh mật độ: mặt hàng lớn nhất (tồn + chờ ký, quy ra lít). */
  const thangDo = useMemo(
    () => Math.max(1e-9, ...(ton || []).map((t) => Math.abs(t.lit) + t.choDuyet * litMoiDonVi(t))),
    [ton],
  );

  /* Số cho dải điều hành và chip lọc */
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

  const trangThai = viec.length
    ? `${viec.length} việc đang chờ${soGap ? `, ${soGap} việc để lâu` : ""}`
    : du
      ? "Mọi việc đã xử lý xong"
      : tinhTrang === "thieu"
        ? "Chưa đọc được đủ dữ liệu"
        : "Đang tải dữ liệu…";
  /** Chỉ hiện "trực tiếp" khi đúng là đang nhận đủ số từ máy chủ. */
  const kenh = !coMang
    ? { chu: "Mất mạng, số có thể đã cũ", mau: "bg-rose-500/10 ring-rose-400/30 text-rose-300", cham: "bg-rose-400" }
    : du
      ? { chu: "Vận hành trực tiếp", mau: "bg-emerald-400/10 ring-emerald-400/30 text-emerald-300", cham: "skb-pulse-ring bg-emerald-400" }
      : tinhTrang === "thieu"
        ? { chu: "Số có thể thiếu", mau: "bg-rose-500/10 ring-rose-400/30 text-rose-300", cham: "bg-rose-400" }
        : { chu: "Đang tải", mau: "bg-amber-400/10 ring-amber-400/30 text-amber-300", cham: "skb-pulse-ring bg-amber-400" };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ------------------------- Dải điều hành ------------------------- */}
      <section
        aria-label="Tóm tắt điều hành"
        className="relative overflow-hidden rounded-3xl border border-[#3a2a1c] bg-[#1a1410] bg-[linear-gradient(135deg,#1a1410_0%,#2c1e12_100%)] text-[#fef3c7] shadow-[0_28px_56px_-28px_rgba(28,18,6,0.6)] p-3.5 sm:p-6"
      >
        <span aria-hidden className="skb-hero-grid absolute inset-0 pointer-events-none" />
        <span
          aria-hidden
          className="skb-hero-glow absolute -top-40 -right-24 w-[560px] h-[340px] rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgba(251,191,36,0.26),rgba(245,158,11,0.08)_55%,transparent)]"
        />
        <span
          aria-hidden
          className="absolute inset-x-6 top-0 h-px pointer-events-none bg-[linear-gradient(90deg,transparent,rgba(253,224,71,0.55),transparent)]"
        />

        {/* Điện thoại: một dòng chữ + một hàng số, để việc đầu tiên hiện ngay không phải cuộn. */}
        <div className="relative min-w-0">
          <span
            className={cn(
              "items-center gap-2 px-2.5 py-1 mb-2 rounded-full ring-1 text-[13px] font-semibold",
              du && coMang ? "hidden sm:inline-flex" : "inline-flex",
              kenh.mau,
            )}
          >
            <span aria-hidden className={cn("w-2 h-2 rounded-full", kenh.cham)} />
            {kenh.chu}
          </span>
          <p className="text-lg sm:text-2xl leading-snug font-bold tracking-tight text-[#fff7e6]">{trangThai}</p>
          <p className="hidden sm:block mt-0.5 text-sm text-stone-400">{homNayChu()} · Sun KraftBeer Bà Nà</p>
        </div>

        <div className={cn("relative mt-3 sm:mt-5 grid gap-2 sm:gap-3 skb-stagger", ton ? "grid-cols-3" : "sm:max-w-sm")}>
          <OKpi
            icon={ClipboardList}
            nhan="Việc cần xử lý"
            ngan="Việc"
            mau={soGap ? "do" : viec.length || !du ? "hophach" : "xanh"}
            so={du || viec.length ? viec.length : null}
            phu={
              viec.length ? (
                "Bấm vào việc bên dưới để làm"
              ) : du ? (
                <span className="font-semibold text-emerald-300">Đã xử lý hết</span>
              ) : (
                "Chưa có đủ dữ liệu"
              )
            }
          />
          {ton && (
            <OKpi
              icon={Package}
              nhan="Tồn kho hiện tại"
              ngan="Tồn kho"
              mau={du && soAm ? "do" : "hophach"}
              so={du ? Math.round(tongLit) : null}
              donVi="L"
              phu={
                !du ? (
                  "Chưa có đủ dữ liệu"
                ) : soAm ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLoc("am");
                      khungTon.current?.scrollIntoView({ behavior: giamChuyenDong() ? "auto" : "smooth", block: "start" });
                    }}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30 font-semibold transition-colors hover:bg-rose-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> {soAm} mã đang âm kho
                  </button>
                ) : (
                  <span className="font-semibold text-emerald-300">Không mã nào âm kho</span>
                )
              }
            />
          )}
          {ton && (
            <OKpi
              icon={Hourglass}
              nhan="Đang chờ ký nhận"
              ngan="Chờ ký"
              mau={dongCho.length || !du ? "hophach" : "xanh"}
              so={du ? dongCho.length : null}
              donVi="mã"
              phu={
                !du
                  ? "Chưa có đủ dữ liệu"
                  : choTheoDonVi.size
                    ? [...choTheoDonVi].map(([dv, sl]) => `${formatNumber(sl)} ${dv}`).join(" · ")
                    : "Không có hàng chờ ký nhận"
              }
            />
          )}
        </div>

        {/* Thanh năng lượng chia vạch có tia sáng (tóm tắt độ khỏe kho) */}
        {ton && ton.length > 0 && du && (() => {
          const soVach = 16;
          const { tongMa, maKhoe, tyLe, vachSang } = doKhoeTon(ton, soVach);
          const hoanHao = soAm === 0 && viec.length === 0;
          return (
            <div className="relative mt-3 sm:mt-4 pt-3 border-t border-[#fff]/10">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-stone-300">
                  {hoanHao ? "Sẵn sàng vận hành 100%" : `Độ khỏe tồn kho (${maKhoe}/${tongMa} mã không âm)`}
                </span>
                <span
                  className={cn(
                    "font-mono font-bold tabular-nums",
                    hoanHao ? "text-emerald-300" : tyLe >= 80 ? "text-amber-300" : "text-rose-300",
                  )}
                >
                  {tyLe}%
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: soVach }).map((_, idx) => {
                  const bat = idx < vachSang;
                  const dau = idx === vachSang - 1 && vachSang > 0;
                  return (
                    <span
                      key={idx}
                      className={cn(
                        "relative h-2 flex-1 rounded-xs",
                        bat
                          ? hoanHao
                            ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.45)]"
                            : tyLe >= 80
                              ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]"
                              : "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.4)]"
                          : "bg-[#fff]/10",
                      )}
                    >
                      {dau && (
                        <span className="skb-spark absolute -right-1 -top-0.5 w-3 h-3 rounded-full bg-[#fef3c7] shadow-[0_0_10px_#fbbf24]" />
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </section>

      <div className={cn("grid gap-6 items-start", ton && "xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]")}>
        <div className="space-y-6 min-w-0">
          {/* ------------------------- Việc đang chờ ------------------------- */}
          <section aria-labelledby="viec-cho">
            <h2 id="viec-cho" className="text-lg font-bold text-slate-900 mb-3">
              {viec.length ? `${viec.length} việc đang chờ` : "Việc đang chờ"}
            </h2>
            {viec.length === 0 ? (
              !du ? (
                <p className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-sm text-slate-600">
                  {tinhTrang === "thieu"
                    ? "Chưa đọc được đủ dữ liệu nên chưa biết còn việc nào chờ. Tải lại trang để thử lại."
                    : "Đang tải dữ liệu, việc đang chờ sẽ hiện ở đây."}
                </p>
              ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex items-center gap-4">
                <span className="relative skb-pop w-12 h-12 shrink-0 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <span aria-hidden className="skb-unlock-ring absolute inset-0 rounded-xl ring-2 ring-emerald-400/70" />
                  <Check className="w-7 h-7 text-emerald-600" />
                </span>
                <p className="text-sm text-slate-600">
                  Không có việc nào chờ xử lý. Phiếu cần duyệt, đơn cần xác nhận sẽ hiện ở đây.
                </p>
              </div>
              )
            ) : (
              <ul className="skb-stagger space-y-2.5">
                {viec.map((v) => (
                  <li key={v.ma}>
                    <button
                      type="button"
                      onClick={() => onMo(v.tab, v.muc)}
                      className="skb-card-wow group relative w-full overflow-hidden text-left flex items-center gap-4 p-3 pl-5 sm:p-4 sm:pl-6 rounded-2xl bg-white border border-slate-200 shadow-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "absolute left-0 inset-y-0 w-1.5 origin-left transition-transform duration-300 group-hover:scale-x-150",
                          v.gap ? "bg-linear-to-b from-rose-400 to-rose-500" : "bg-linear-to-b from-amber-300 to-amber-500",
                        )}
                      />
                      <span
                        className={cn(
                          "w-16 h-16 shrink-0 rounded-xl flex flex-col items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-105",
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
                            <span className="inline-flex items-center gap-1.5 px-2 rounded-full bg-rose-100 text-rose-700 text-[13px] font-semibold">
                              <span aria-hidden className="skb-pulse-ring w-1.5 h-1.5 rounded-full bg-rose-500" />
                              để lâu
                            </span>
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
                        {v.nut}{" "}
                        <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </span>
                      <ArrowRight className="sm:hidden w-5 h-5 shrink-0 text-slate-400 transition-transform duration-300 group-hover:translate-x-1" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ------------------------- Mở nhanh ------------------------- */}
          {loiTat.length > 0 && (
            <section aria-labelledby="mo-nhanh">
              <h2 id="mo-nhanh" className="text-lg font-bold text-slate-900 mb-3">
                Mở nhanh
              </h2>
              <div className="skb-stagger grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {loiTat.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onMo(l.id)}
                    className="skb-card-wow group relative overflow-hidden flex items-center gap-3 p-3 pr-7 min-h-16 rounded-2xl border border-slate-200 bg-white shadow-sm text-left text-sm font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {/* Nền hổ phách hiện dần bằng opacity — gradient không chuyển mượt được. */}
                    <span
                      aria-hidden
                      className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-linear-to-br from-amber-50/0 via-amber-50/60 to-amber-50"
                    />
                    <span className="relative w-10 h-10 shrink-0 rounded-xl overflow-hidden flex items-center justify-center bg-amber-50 text-amber-700 ring-1 ring-amber-500/15 transition-[scale,rotate,box-shadow] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:-rotate-3 group-hover:shadow-md group-hover:shadow-amber-500/30">
                      <span
                        aria-hidden
                        className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-linear-to-br from-amber-300 to-amber-500"
                      />
                      <l.icon className="relative w-5 h-5 transition-colors duration-300 group-hover:text-[#1c1206]" />
                    </span>
                    <span className="relative min-w-0">{l.nhan}</span>
                    <ArrowUpRight
                      aria-hidden
                      className="absolute top-2 right-2 w-4 h-4 text-amber-500 opacity-0 -translate-x-1 translate-y-1 transition-[opacity,translate] duration-300 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0"
                    />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* ------------------------- Tồn kho lúc này ------------------------- */}
        {ton && (
          <section ref={khungTon} aria-labelledby="ton-kho" className="min-w-0 scroll-mt-20">
            <div className="flex items-baseline justify-between gap-3 mb-3">
              <h2 id="ton-kho" className="text-lg font-bold text-slate-900">
                Tồn kho lúc này
              </h2>
              <p className="text-sm text-slate-600">
                Tổng{" "}
                <strong className="text-slate-900 font-mono tabular-nums">{du ? `${formatNumber(Math.round(tongLit))} L` : "…"}</strong>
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
                          "shrink-0 px-3 min-h-9 rounded-full border text-[13px] font-semibold whitespace-nowrap transition-[color,background-color,border-color,scale] duration-200 active:scale-95",
                          "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                          chon
                            ? cn(
                                "skb-pop shadow-sm",
                                c.id === "am" ? "bg-rose-700 border-rose-700 text-white" : "bg-slate-900 border-slate-900 text-white",
                              )
                            : "bg-white border-slate-300 text-slate-600 hover:border-slate-500 hover:text-slate-900",
                        )}
                      >
                        {c.nhan}
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* key theo bộ lọc: đổi chip là danh sách chạy lại nhịp vào. */}
              <ul key={loc} className="skb-stagger divide-y divide-slate-100 max-h-[560px] overflow-y-auto custom-scrollbar">
                {dsTon.map((t) => {
                  const { product: p, soLuong, choDuyet } = t;
                  const rSo = Math.abs(t.lit) / thangDo;
                  const rCho = (choDuyet * litMoiDonVi(t)) / thangDo;
                  const sSo = rSo > 0 ? Math.min(1, Math.max(0.015, rSo)) : 0;
                  const sCho = rCho > 0 ? Math.min(1 - sSo, Math.max(0.015, rCho)) : 0;
                  return (
                    <li key={p.id} className="px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors">
                      <span
                        aria-hidden
                        title={soLuong < 0 ? "Âm kho" : choDuyet > 0 ? "Có hàng chờ ký nhận" : soLuong > 0 ? "Còn hàng" : "Đã hết"}
                        className={cn(
                          "w-2.5 h-2.5 shrink-0 rounded-full",
                          soLuong < 0
                            ? "skb-pulse-ring bg-rose-500 ring-4 ring-rose-500/15"
                            : choDuyet > 0
                              ? "skb-pulse-ring bg-amber-500 ring-4 ring-amber-500/15"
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
                        {/* Thanh mật độ (so theo lít với mặt hàng lớn nhất): đỏ = âm kho, xanh = còn, hổ phách = chờ ký. */}
                        {(sSo > 0 || sCho > 0) && (
                          <div aria-hidden className="relative mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            {sSo > 0 && (
                              <span
                                className={cn(
                                  "skb-bar-fill absolute inset-0",
                                  soLuong < 0
                                    ? "bg-linear-to-r from-rose-500 to-rose-400"
                                    : "bg-linear-to-r from-emerald-500 to-emerald-400",
                                )}
                                style={{ "--skb-s": sSo } as CSSProperties}
                              />
                            )}
                            {sCho > 0 && (
                              <span
                                className="skb-bar-fill absolute inset-0 bg-linear-to-r from-amber-400 to-amber-300"
                                style={{ "--skb-x": `${sSo * 100}%`, "--skb-s": sCho } as CSSProperties}
                              />
                            )}
                          </div>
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
                  );
                })}
                {!dsTon.length && (
                  <li className="p-6 text-center text-sm text-slate-500">
                    {khoa
                      ? "Không có loại bia nào khớp."
                      : loc !== "tat"
                        ? "Không có loại bia nào trong nhóm này."
                        : du
                          ? "Kho chưa có hàng."
                          : "Chưa có đủ dữ liệu tồn kho."}
                  </li>
                )}
              </ul>
              {!khoa && soHet > 0 && loc !== "am" && loc !== "cho" && (
                <button
                  type="button"
                  onClick={() => setHetHang((v) => !v)}
                  className="w-full min-h-11 border-t border-slate-200 text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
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

/** Màu của một ô số: vạch sáng trên đầu, nền biểu tượng. */
const MAU_O = {
  do: {
    vach: "bg-[linear-gradient(90deg,transparent,#fb7185,transparent)]",
    icon: "bg-rose-500/15 text-rose-300 ring-rose-400/30",
  },
  xanh: {
    vach: "bg-[linear-gradient(90deg,transparent,#34d399,transparent)]",
    icon: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30",
  },
  hophach: {
    vach: "bg-[linear-gradient(90deg,transparent,#fbbf24,transparent)]",
    icon: "bg-amber-400/15 text-amber-300 ring-amber-400/30",
  },
};

/** Ô số trong dải điều hành. Điện thoại chỉ còn nhãn ngắn và số (dòng phụ, biểu tượng ẩn). */
function OKpi({
  icon: Icon,
  nhan,
  ngan,
  so,
  donVi,
  phu,
  mau,
}: {
  icon: LucideIcon;
  nhan: string;
  ngan: string;
  /** null = chưa đủ dữ liệu để nói con số. */
  so: number | null;
  donVi?: string;
  phu: ReactNode;
  mau: keyof typeof MAU_O;
}) {
  const hien = useCountUp(so ?? 0);
  return (
    <div className="group relative min-w-0 overflow-hidden rounded-xl sm:rounded-2xl border border-[#fff]/10 bg-[#fff]/[0.04] p-2.5 sm:p-4 transition-[border-color,background-color,translate] duration-300 hover:border-amber-400/35 hover:bg-[#fff]/[0.07] hover:-translate-y-0.5">
      <span aria-hidden className={cn("absolute inset-x-4 top-0 h-px", MAU_O[mau].vach)} />
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] sm:text-sm font-semibold text-stone-300">
          <span className="sm:hidden">{ngan}</span>
          <span className="hidden sm:inline">{nhan}</span>
        </p>
        <span
          className={cn(
            "hidden sm:flex w-9 h-9 rounded-xl items-center justify-center ring-1 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:-rotate-3",
            MAU_O[mau].icon,
          )}
        >
          <Icon className="w-[18px] h-[18px]" />
        </span>
      </div>
      <p
        className={cn(
          "sm:mt-1 text-lg sm:text-3xl font-bold font-mono tabular-nums leading-tight whitespace-nowrap",
          mau === "do" ? "text-rose-300 sm:text-[#fff7e6]" : "text-[#fff7e6]",
        )}
      >
        {so === null ? "…" : formatNumber(Math.round(hien))}
        {so !== null && donVi && (
          <span className="ml-1 sm:ml-1.5 font-sans text-[13px] sm:text-lg font-semibold text-stone-400">{donVi}</span>
        )}
      </p>
      <div className="hidden sm:block mt-1.5 text-[13px] text-stone-400">{phu}</div>
    </div>
  );
}
