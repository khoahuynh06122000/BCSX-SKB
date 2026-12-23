/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * MÀN MỞ ĐẦU: VIỆC ĐANG CHỜ + LỐI TẮT + TRA NHANH TỒN KHO (23/12/2026)
 *
 * Mọi vai trò mở app là vào đây. Phép tính việc nằm ở `lib/viecCuaToi.ts`.
 */

import { useMemo, useState } from "react";
import { ArrowRight, Check, type LucideIcon } from "lucide-react";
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

export default function ViecCuaToi({ viec, loiTat, onMo, ton }: Props) {
  const [tim, setTim] = useState("");
  const [hetHang, setHetHang] = useState(false);
  const khoa = vnNorm(tim);
  const dsTon = useMemo(
    () =>
      (ton || [])
        .filter((t) =>
          khoa
            ? vnNorm(`${t.product.name} ${t.product.materialCode || ""}`).includes(khoa)
            : hetHang || t.soLuong !== 0 || t.choDuyet > 0,
        )
        .sort((a, b) => b.lit - a.lit),
    [ton, khoa, hetHang],
  );
  const soHet = (ton || []).filter((t) => t.soLuong === 0 && t.choDuyet <= 0).length;
  const tongLit = (ton || []).reduce((s, t) => s + t.lit, 0);

  return (
    <div className={cn("grid gap-6 items-start", ton && "xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]")}>
      <div className="space-y-6 min-w-0">
        <section aria-labelledby="viec-cho">
          <h2 id="viec-cho" className="text-lg font-bold text-slate-900 mb-3">
            {viec.length ? `${viec.length} việc đang chờ` : "Việc đang chờ"}
          </h2>
          {viec.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center gap-4">
              <Check className="w-8 h-8 text-emerald-600 shrink-0" />
              <p className="text-sm text-slate-600">
                Không có việc nào chờ xử lý. Phiếu cần duyệt, đơn cần xác nhận sẽ hiện ở đây.
              </p>
            </div>
          ) : (
            <ul className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
              {viec.map((v) => (
                <li key={v.ma}>
                  <button
                    type="button"
                    onClick={() => onMo(v.tab, v.muc)}
                    className="group w-full text-left flex items-center gap-4 p-4 sm:px-5 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="w-16 shrink-0 text-center">
                      <span
                        className={cn(
                          "block text-3xl font-bold tabular-nums leading-none",
                          v.gap ? "text-rose-700 dark:text-rose-400" : "text-slate-900",
                        )}
                      >
                        {v.so}
                      </span>
                      <span className="block mt-1 text-[13px] text-slate-500">{v.donVi}</span>
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-bold text-slate-900">{v.tieuDe}</span>
                      <span className="block text-sm text-slate-600">{v.moTa}</span>
                    </span>
                    <span className={cn(nut.phu, "hidden sm:inline-flex shrink-0 group-hover:border-primary group-hover:text-primary")}>
                      {v.nut} <ArrowRight className="w-4 h-4" />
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {loiTat.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => onMo(l.id)}
                  className="flex items-center gap-3 px-4 min-h-14 rounded-xl border border-slate-200 bg-white text-left text-sm font-semibold text-slate-800 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <l.icon className="w-5 h-5 shrink-0 text-primary" />
                  {l.nhan}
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
              Tổng <strong className="text-slate-900 tabular-nums">{formatNumber(Math.round(tongLit))} L</strong>
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200">
            <div className="p-3 border-b border-slate-200">
              <OTim value={tim} onChange={setTim} goiY="Gõ tên bia, không cần dấu" />
            </div>
            <ul className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto custom-scrollbar">
              {dsTon.map(({ product: p, soLuong, choDuyet }) => (
                <li key={p.id} className="px-4 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                    {choDuyet > 0 && (
                      <p className="text-[13px] text-slate-500 tabular-nums">
                        thêm {formatNumber(choDuyet)} {p.unit} đang chờ ký nhận
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={cn(
                        "text-base font-bold tabular-nums",
                        soLuong < 0 ? "text-rose-700 dark:text-rose-400" : soLuong === 0 ? "text-slate-400" : "text-slate-900",
                      )}
                    >
                      {formatNumber(soLuong)} {p.unit}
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
                  {khoa ? "Không có loại bia nào khớp." : "Kho chưa có hàng."}
                </li>
              )}
            </ul>
            {!khoa && soHet > 0 && (
              <button
                type="button"
                onClick={() => setHetHang((v) => !v)}
                className="w-full min-h-11 border-t border-slate-200 text-sm font-semibold text-slate-600 hover:text-slate-900"
              >
                {hetHang ? "Ẩn loại đã hết" : `Hiện thêm ${soHet} loại đã hết`}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
