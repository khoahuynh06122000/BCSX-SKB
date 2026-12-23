/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * KHUNG APP: cột menu, thanh tiêu đề, thanh nút dưới đáy điện thoại (23/12/2026)
 *
 * Tên màn chỉ ghi MỘT lần, ở thanh tiêu đề — các phân hệ không tự vẽ thêm thẻ
 * tiêu đề của mình nữa, để dữ liệu nằm ngay dưới thanh.
 *
 * Cột menu luôn tối (than ấm) ở cả nền sáng lẫn nền tối. Chế độ tối của app đảo
 * thang slate, `white`, và bậc 50/100/600–900 của amber/rose… (`index.css`) —
 * nên trong cột menu CHỈ dùng mã hex, thang `stone` và amber/rose bậc 200–500
 * (không bị đảo). Đừng thêm `text-white`, `slate-*`, `amber-100` vào đây.
 */

import type { ReactNode } from "react";
import { Beer, LogOut, Menu, Moon, Sun, X, type LucideIcon } from "lucide-react";
import { cn } from "../lib/utils";

export interface MucMenu {
  id: string;
  label: string;
  /** Nhãn ngắn cho thanh nút dưới đáy điện thoại. */
  ngan?: string;
  icon: LucideIcon;
  badge: number;
}
export interface NhomMenu {
  id: string;
  title: string;
  items: MucMenu[];
}

const VIEN_FOCUS = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";
/** Viền focus trong cột menu tối: màu cố định, không theo `primary`. */
const VIEN_FOCUS_TOI = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-400";

export function ThanhBen({
  mo,
  onDong,
  nhom,
  dang,
  onMo,
  ten,
  vaiTro,
  onHoSo,
  onDangXuat,
  maBuild,
}: {
  mo: boolean;
  onDong: () => void;
  nhom: NhomMenu[];
  dang: string;
  onMo: (id: string) => void;
  ten: string;
  vaiTro: string;
  onHoSo: () => void;
  onDangXuat: () => void;
  maBuild: string;
}) {
  return (
    <>
      {mo && <div onClick={onDong} className="fixed inset-0 bg-slate-950/50 dark:bg-black/60 z-40 lg:hidden" />}
      <aside
        className={cn(
          "sidebar-vao fixed inset-y-0 left-0 z-50 w-72 lg:w-60 shrink-0 flex flex-col",
          "bg-[#161311] bg-[linear-gradient(180deg,#1c1714_0%,#141110_100%)] text-stone-200 border-r border-[#2a221c]",
          "transition-transform duration-200 lg:relative lg:translate-x-0",
          !mo && "-translate-x-full lg:hidden",
        )}
      >
        <div className="flex items-center gap-3 px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-4 border-b border-[#2a221c]">
          {/* Huy hiệu: vệt sáng đồng tự lướt qua mỗi ~6,5 giây. */}
          <div className="skb-shine skb-shine-loop w-10 h-10 shrink-0 rounded-xl flex items-center justify-center bg-linear-to-br from-amber-300 to-amber-500 text-[#1c1206] shadow-lg shadow-amber-500/25 ring-1 ring-amber-300/40">
            <Beer className="relative w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold font-serif italic leading-tight truncate bg-[linear-gradient(90deg,#fef3c7_0%,#fde68a_45%,#fbbf24_100%)] bg-clip-text text-transparent">
              Sun KraftBeer
            </p>
            {/* Mã commit của bản đang chạy — đối chiếu là biết app đã lên bản mới chưa. */}
            <p className="text-[13px] text-stone-400 truncate" title="Mã commit của bản đang chạy">
              Bà Nà · build <span className="font-mono">{maBuild}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onDong}
            aria-label="Đóng menu"
            className={cn("lg:hidden w-11 h-11 -mr-2 flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-100", VIEN_FOCUS_TOI)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto custom-scrollbar px-2 py-3" aria-label="Menu chính">
          {nhom.map((g, k) => (
            <div key={g.id} className={k ? "mt-5" : ""}>
              {g.title && <p className="px-3 mb-1.5 text-[13px] font-semibold text-stone-400">{g.title}</p>}
              {g.items.map((m) => {
                const chon = m.id === dang;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-current={chon ? "page" : undefined}
                    onClick={() => onMo(m.id)}
                    className={cn(
                      "group relative w-full flex items-center gap-3 px-3 min-h-11 lg:min-h-10 rounded-lg text-left text-sm transition-colors duration-200",
                      VIEN_FOCUS_TOI,
                      chon
                        ? "skb-nav-active bg-[linear-gradient(90deg,rgba(245,158,11,0.2),rgba(245,158,11,0.06))] text-amber-300 font-bold shadow-[inset_0_0_0_1px_rgba(251,191,36,0.14)]"
                        : "text-stone-300 font-medium hover:bg-[#fff]/[0.06] hover:text-stone-50",
                    )}
                  >
                    {/* Rê chuột: icon và chữ dịch nhẹ 2px sang phải. */}
                    <m.icon
                      className={cn(
                        "w-[18px] h-[18px] shrink-0 transition-[translate,color] duration-200 group-hover:translate-x-0.5",
                        chon ? "text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]" : "text-stone-400 group-hover:text-amber-300",
                      )}
                    />
                    <span className="flex-1 min-w-0 truncate transition-[translate] duration-200 group-hover:translate-x-0.5">{m.label}</span>
                    {m.badge > 0 && (
                      <span
                        className={cn(
                          "min-w-6 h-6 px-1.5 rounded-full text-[13px] leading-6 font-bold tabular-nums text-center",
                          chon ? "bg-amber-400 text-stone-950" : "bg-amber-500 text-stone-950",
                        )}
                      >
                        {m.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-[#2a221c] p-2 pb-[calc(8px+env(safe-area-inset-bottom))] flex items-center gap-1">
          <button
            type="button"
            onClick={onHoSo}
            title="Hồ sơ và chữ ký của tôi"
            className={cn("flex-1 min-w-0 flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#fff]/[0.06] text-left", VIEN_FOCUS_TOI)}
          >
            <span className="w-9 h-9 shrink-0 rounded-full bg-linear-to-br from-amber-300 to-amber-500 text-[#1c1206] flex items-center justify-center font-bold">
              {ten.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-stone-100 truncate">{ten}</span>
              <span className="block text-[13px] text-stone-400 truncate">{vaiTro}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onDangXuat}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className={cn(
              "w-11 h-11 shrink-0 flex items-center justify-center rounded-lg text-stone-400 hover:text-rose-300 hover:bg-rose-500/10",
              VIEN_FOCUS_TOI,
            )}
          >
            <LogOut className="w-[18px] h-[18px]" />
          </button>
        </div>
      </aside>
    </>
  );
}

export function ThanhTren({
  tieuDe,
  onMenu,
  soViec,
  onViec,
  toi,
  onDoiNen,
  children,
}: {
  tieuDe: string;
  onMenu: () => void;
  /** Số việc đang chờ; 0 hoặc đang đứng ở màn Việc thì không hiện. */
  soViec: number;
  onViec: () => void;
  toi: boolean;
  onDoiNen: () => void;
  /** Ô "Xem như" của admin. */
  children?: ReactNode;
}) {
  const nutVuong = cn(
    "w-11 h-11 shrink-0 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors",
    VIEN_FOCUS,
  );
  return (
    <header className="topbar-vao sticky top-0 z-30 flex items-center gap-1 sm:gap-2 px-2 sm:px-4 pt-[env(safe-area-inset-top)] bg-white/95 backdrop-blur-md border-b border-[#e7dfd2] dark:border-slate-200 text-slate-900">
      <button type="button" onClick={onMenu} aria-label="Đóng / mở menu" className={nutVuong}>
        <Menu className="w-5 h-5" />
      </button>
      <h1 className="flex-1 min-w-0 truncate text-base sm:text-lg font-bold py-3">{tieuDe}</h1>
      {soViec > 0 && (
        <button
          type="button"
          onClick={onViec}
          className={cn(
            "hidden sm:inline-flex items-center gap-2 min-h-9 px-3 rounded-full bg-amber-100 text-amber-800 ring-1 ring-amber-500/30 text-sm font-semibold hover:ring-amber-500/60 transition-shadow",
            VIEN_FOCUS,
          )}
        >
          <span className="skb-pulse-ring w-2 h-2 rounded-full bg-amber-500" aria-hidden />
          <span className="tabular-nums">{soViec}</span> việc đang chờ
        </button>
      )}
      {children && (
        /* Ô "Xem như" trong App.tsx vẽ sẵn chữ trắng cho thanh tối cũ — ép lại màu theo thanh sáng. */
        <div className="contents [&_select]:bg-slate-100 [&_select]:text-slate-900 [&_select]:border [&_select]:border-slate-200 [&_option]:bg-white [&_option]:text-slate-900">
          {children}
        </div>
      )}
      <button type="button" onClick={onDoiNen} aria-label={toi ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"} className={nutVuong}>
        {/* Cùng một khung xoay 180° mỗi lần đổi nền — icon đổi giữa vòng xoay. */}
        <span
          className={cn(
            "flex transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
            toi ? "rotate-180" : "rotate-0",
          )}
        >
          {toi ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
        </span>
      </button>
    </header>
  );
}

/** Thanh nút dưới đáy, chỉ điện thoại / máy bảng đứng. Nằm TRONG dòng chảy nên không đè nội dung. */
export function ThanhDuoi({
  muc,
  dang,
  onMo,
  onMenu,
}: {
  muc: MucMenu[];
  dang: string;
  onMo: (id: string) => void;
  onMenu: () => void;
}) {
  const o =
    "relative flex-1 min-w-0 min-h-14 flex flex-col items-center justify-center gap-0.5 px-1 text-xs leading-tight transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";
  return (
    <nav
      aria-label="Màn hay dùng"
      className="lg:hidden shrink-0 flex bg-white/95 backdrop-blur-md border-t border-[#e7dfd2] dark:border-slate-200 pb-[env(safe-area-inset-bottom)] relative z-30"
    >
      {muc.map((m) => {
        const chon = m.id === dang;
        return (
          <button
            key={m.id}
            type="button"
            aria-current={chon ? "page" : undefined}
            onClick={() => onMo(m.id)}
            className={cn(o, chon ? "text-amber-800 font-bold" : "text-slate-500 font-medium")}
          >
            {chon && <span className="absolute top-0 inset-x-4 h-[3px] rounded-b-full bg-amber-500" aria-hidden />}
            <span className={cn("relative px-3 py-0.5 rounded-full", chon && "skb-pop bg-amber-100")}>
              <m.icon className="w-5 h-5" />
              {m.badge > 0 && (
                <span className="absolute -top-1.5 left-6 min-w-4 px-1 rounded-full bg-[#e11d48] text-[#fff] text-[13px] leading-4 font-bold tabular-nums text-center">
                  {m.badge}
                </span>
              )}
            </span>
            <span className="truncate max-w-full">{m.ngan || m.label}</span>
          </button>
        );
      })}
      <button type="button" onClick={onMenu} className={cn(o, "text-slate-500 font-medium")}>
        <span className="px-3 py-0.5">
          <Menu className="w-5 h-5" />
        </span>
        Menu
      </button>
    </nav>
  );
}
