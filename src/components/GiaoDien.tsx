/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * KHỐI GIAO DIỆN DÙNG CHUNG (23/12/2026)
 *
 * Trước đây mỗi phân hệ tự vẽ thanh thẻ, đầu khối, hộp hỏi lý do của mình, mỗi
 * nơi một cỡ chữ. Màn mới hoặc màn sửa lại thì lấy ở đây.
 */

import { useCallback, useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ExternalLink, Search, X } from "lucide-react";
import OAnhLuoi from "../anh/OAnhLuoi";
import LienKetAnhGoc from "../anh/LienKetAnhGoc";
import { cn, docSoGo, formatNumber } from "../lib/utils";

/* ------------------------------ Nút ------------------------------ */

const NEN_NUT =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 min-h-11 text-sm font-bold whitespace-nowrap transition-all " +
  "active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * Mỗi khung chỉ MỘT nút `chinh`: việc phải làm. Còn lại là `phu` / `nguy`.
 * Nút chính dùng amber-700→800 chứ không 600→700: chữ trắng trên amber-600 chỉ ~3,2:1.
 * Ở chế độ tối hai bậc này được đảo sáng, `text-white` đảo tối — vẫn đọc rõ.
 */
export const nut = {
  chinh: `${NEN_NUT} bg-linear-to-b from-amber-700 to-amber-800 text-white shadow-[0_1px_2px_rgba(120,53,15,0.3),inset_0_1px_0_rgba(255,255,255,0.15)] hover:brightness-110 hover:shadow-md`,
  phu: `${NEN_NUT} border border-slate-300 bg-white text-slate-700 shadow-sm hover:border-amber-500 hover:bg-amber-50 hover:text-slate-900`,
  nguy: `${NEN_NUT} border border-rose-300 bg-white text-rose-700 shadow-sm hover:border-rose-500 hover:bg-rose-50`,
};

/* ------------------------------ Thanh thẻ ------------------------------ */

export function ThanhThe<T extends string>({
  the,
  dang,
  onChon,
}: {
  the: { id: NoInfer<T>; nhan: string; so?: number }[];
  dang: T;
  onChon: (id: NoInfer<T>) => void;
}) {
  return (
    <div
      className="flex w-fit max-w-full gap-1 p-1 rounded-2xl bg-slate-100 ring-1 ring-slate-200 overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
      role="tablist"
    >
      {the.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={dang === t.id}
          onClick={() => onChon(t.id)}
          className={cn(
            "relative shrink-0 px-3 sm:px-4 min-h-10 rounded-xl text-sm whitespace-nowrap transition-all flex items-center gap-2",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
            dang === t.id
              ? "font-bold text-slate-900 bg-white shadow-sm ring-1 ring-slate-200"
              : "font-semibold text-slate-500 hover:text-slate-900 hover:bg-white/60",
          )}
        >
          {t.nhan}
          {!!t.so && (
            <span className="min-w-5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:text-amber-300 text-xs font-bold tabular-nums text-center">
              {t.so}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------ Ô tìm ------------------------------ */

export function OTim({
  value,
  onChange,
  goiY,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  goiY: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={goiY}
        aria-label={goiY}
        className="w-full h-11 pl-9 pr-9 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 shadow-sm outline-none transition-shadow placeholder:text-slate-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/15"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Xoá chữ đang tìm"
          className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-700"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

/* ------------------------------ Ô số ------------------------------ */

/** "1.236" có thể là một nghìn hai trăm hoặc một phẩy hai. Nói ra app hiểu thế nào. */
export function NhacHangNghin({ chu }: { chu: string }) {
  if (!/^\d{1,3}\.\d{3}$/.test(chu.trim())) return null;
  return (
    <span className="block mt-1 text-[13px] font-semibold text-rose-700 dark:text-rose-400">
      App đang hiểu là {formatNumber(docSoGo(chu) ?? 0)}. Nếu là hàng nghìn thì gõ liền: {chu.trim().replace(".", "")}
    </span>
  );
}

/**
 * Ô số nhỏ dùng trong bảng, không nhãn. Cùng cách đọc số với `OSo`: nhận cả
 * "12,5" và "12.5". `chuoi` rỗng khi ô để trống (khác với gõ số 0).
 */
export function OSoGon({
  value,
  onChange,
  ...con
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: number | string;
  onChange: (n: number, chuoi: string) => void;
}) {
  const thanhChu = (v: number | string) => (v || v === "0" ? String(v).replace(".", ",") : "");
  const [chu, setChu] = useState(() => thanhChu(value));
  useEffect(() => {
    setChu((cu) =>
      docSoGo(cu) === Number(value || 0) && !(value === "" && !docSoGo(cu)) ? cu : thanhChu(value),
    );
  }, [value]);
  return (
    <>
      <input
        {...con}
        type="text"
        inputMode="decimal"
        value={chu}
        onChange={(e) => {
          const n = docSoGo(e.target.value);
          if (n === null) return; // chữ, dấu thừa: không nhận, ô giữ số đang có
          setChu(e.target.value);
          onChange(n, e.target.value.trim() === "" ? "" : String(n));
        }}
      />
      <NhacHangNghin chu={chu} />
    </>
  );
}

/**
 * Ô nhập số lượng. KHÔNG dùng `type="number"`: ô đó nuốt dấu phẩy, gõ "12,5"
 * ra 125 mà không báo gì.
 */
export function OSo({
  value,
  onChange,
  nhan,
  className,
}: {
  value: number;
  onChange: (n: number) => void;
  nhan: string;
  className?: string;
}) {
  return (
    <label className="block w-full">
      <span className="block mb-1.5 text-sm font-semibold text-slate-600">{nhan}</span>
      <OSoGon
        value={value}
        placeholder="0"
        onFocus={(e) => e.target.select()}
        onChange={onChange}
        className={cn(
          "w-full h-13 px-4 rounded-xl border border-slate-300 bg-white text-xl font-bold text-slate-900 tabular-nums shadow-sm outline-none transition-shadow focus:border-amber-500 focus:ring-4 focus:ring-amber-500/15",
          className,
        )}
      />
    </label>
  );
}

/* ------------------------------ Hộp hỏi lý do ------------------------------ */

/** Luật Firestore chặn lý do dài hơn 500 ký tự — chặn luôn ở ô gõ. */
const LY_DO_TOI_DA = 500;

export interface CauHoiLyDo {
  tieuDe: string;
  /** Các lý do hay gặp: bấm là điền sẵn, sửa tiếp được. */
  goiY: string[];
  nut?: string;
}

function HopLyDo({ hoi, onXong }: { hoi: CauHoiLyDo; onXong: (lyDo: string | null) => void }) {
  const [chu, setChu] = useState("");
  const o = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    o.current?.focus();
    const phim = (e: KeyboardEvent) => e.key === "Escape" && onXong(null);
    window.addEventListener("keydown", phim);
    return () => window.removeEventListener("keydown", phim);
  }, [onXong]);
  return createPortal(
    <div
      className="fixed inset-0 z-[300] bg-slate-950/60 dark:bg-black/70 flex items-end sm:items-center justify-center sm:p-4 font-sans"
      onClick={(e) => e.target === e.currentTarget && onXong(null)}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label={hoi.tieuDe}
        onSubmit={(e) => {
          e.preventDefault();
          if (chu.trim()) onXong(chu.trim());
        }}
        className="w-full sm:max-w-lg bg-white text-slate-900 rounded-t-2xl sm:rounded-2xl p-5 space-y-4 anim-modal-enter"
      >
        <h2 className="text-lg font-bold">{hoi.tieuDe}</h2>
        <div className="flex flex-wrap gap-2">
          {hoi.goiY.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setChu(g);
                o.current?.focus();
              }}
              className={cn(
                "px-3 py-2 rounded-lg border text-sm text-left",
                chu === g
                  ? "border-primary bg-amber-50 text-slate-900 font-semibold"
                  : "border-slate-300 text-slate-600 hover:border-slate-500",
              )}
            >
              {g}
            </button>
          ))}
        </div>
        <textarea
          ref={o}
          rows={3}
          value={chu}
          maxLength={LY_DO_TOI_DA}
          onChange={(e) => setChu(e.target.value)}
          placeholder="Ghi rõ chỗ lệch để người lập biết mà sửa"
          aria-label="Lý do"
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-base sm:text-sm outline-none focus:border-primary"
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => onXong(null)} className={nut.phu}>
            Để sau
          </button>
          <button type="submit" disabled={!chu.trim()} className={nut.nguy}>
            {hoi.nut || "Trả lại"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

/**
 * Hỏi lý do bằng hộp của app, thay `window.prompt`. Trả `null` khi bỏ qua.
 *
 *   const [hoiLyDo, hopLyDo] = useHoiLyDo();
 *   const lyDo = await hoiLyDo({ tieuDe: "Trả lại phiếu …", goiY: [...] });
 *   …  {hopLyDo}
 */
export function useHoiLyDo(): [(h: CauHoiLyDo) => Promise<string | null>, ReactNode] {
  const [dang, setDang] = useState<{ hoi: CauHoiLyDo; tra: (v: string | null) => void } | null>(null);
  const hoi = useCallback(
    (h: CauHoiLyDo) => new Promise<string | null>((tra) => setDang({ hoi: h, tra })),
    [],
  );
  const xong = useCallback(
    (v: string | null) => {
      dang?.tra(v);
      setDang(null);
    },
    [dang],
  );
  return [hoi, dang ? <HopLyDo hoi={dang.hoi} onXong={xong} /> : null];
}

/* ------------------------------ Xem ảnh phóng to ------------------------------ */

export function XemAnh({
  anh,
  dau,
  tieuDe,
  onDong,
}: {
  anh: { id: string; url: string }[];
  dau: number;
  tieuDe: string;
  onDong: () => void;
}) {
  const [i, setI] = useState(dau);
  const [to, setTo] = useState(false);
  const doi = useCallback(
    (b: number) => {
      setI((x) => (x + b + anh.length) % anh.length);
      setTo(false);
    },
    [anh.length],
  );
  useEffect(() => {
    const phim = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDong();
      if (e.key === "ArrowRight") doi(1);
      if (e.key === "ArrowLeft") doi(-1);
    };
    window.addEventListener("keydown", phim);
    return () => window.removeEventListener("keydown", phim);
  }, [doi, onDong]);
  const a = anh[i];
  if (!a) return null;
  const nutTron =
    "w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-[#fff] flex items-center justify-center shrink-0";
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ảnh ${tieuDe}`}
      className="fixed inset-0 z-[350] bg-black/90 text-[#fff] flex flex-col font-sans"
    >
      <div className="flex items-center gap-3 p-3 pt-[calc(12px+env(safe-area-inset-top))]">
        <p className="flex-1 min-w-0 truncate text-sm font-semibold">
          {tieuDe} <span className="opacity-70">ảnh {i + 1}/{anh.length}</span>
        </p>
        <LienKetAnhGoc url={a.url} className={nutTron} aria-label="Mở ảnh gốc ở thẻ mới">
          <ExternalLink className="w-5 h-5" />
        </LienKetAnhGoc>
        <button type="button" onClick={onDong} className={nutTron} aria-label="Đóng ảnh">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="relative flex-1 min-h-0">
        <div
          className={cn("absolute inset-0", to ? "overflow-auto cursor-zoom-out" : "overflow-hidden cursor-zoom-in")}
          onClick={() => setTo((x) => !x)}
        >
          <OAnhLuoi
            key={a.id}
            url={a.url}
            alt={`${tieuDe}, ảnh ${i + 1}`}
            rong={2000}
            className={to ? "w-[220%] sm:w-[180%] max-w-none" : "w-full h-full object-contain"}
          />
        </div>
        {anh.length > 1 && (
          <>
            <button type="button" onClick={() => doi(-1)} aria-label="Ảnh trước" className={cn(nutTron, "absolute left-3 top-1/2 -translate-y-1/2")}>
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button type="button" onClick={() => doi(1)} aria-label="Ảnh sau" className={cn(nutTron, "absolute right-3 top-1/2 -translate-y-1/2")}>
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
