/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * CHỌN MẶT HÀNG CHO PHIẾU XUẤT (23/12/2026)
 *
 * Bấm vào loại bia là thêm vào phiếu, bấm lần nữa là bỏ ra. Thay ô "Chọn nhanh"
 * cũ bắt gõ tên từng loại, ngăn cách bằng dấu phẩy. Tồn kho ghi ngay trên nút để
 * khỏi chọn nhầm loại đã hết.
 */

import { useState } from "react";
import { Check } from "lucide-react";
import type { Product } from "../types";
import { vnNorm } from "../lib/danhBa";
import { cn, formatNumber } from "../lib/utils";
import { OTim } from "./GiaoDien";

export default function ChonMatHang({
  products,
  ton,
  daChon,
  onDoi,
}: {
  products: Product[];
  /** Mã mặt hàng → tồn được phép xuất. */
  ton: ReadonlyMap<string, number>;
  daChon: string[];
  onDoi: (productId: string) => void;
}) {
  const [tim, setTim] = useState("");
  const [caHet, setCaHet] = useState(false);
  const khoa = vnNorm(tim);
  const conHang = (p: Product) => (ton.get(p.id) || 0) > 0;
  const hien = products.filter((p) =>
    khoa
      ? vnNorm(`${p.name} ${p.materialCode || ""}`).includes(khoa)
      : caHet || conHang(p) || daChon.includes(p.id),
  );
  const soAn = products.filter((p) => !conHang(p) && !daChon.includes(p.id)).length;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h4 className="text-base font-bold text-slate-900">
          Chọn loại bia{daChon.length ? `, đã chọn ${daChon.length}` : ""}
        </h4>
        <OTim value={tim} onChange={setTim} goiY="Tìm loại bia" className="w-full sm:w-64" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {hien.map((p) => {
          const chon = daChon.includes(p.id);
          const t = ton.get(p.id) || 0;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={chon}
              onClick={() => onDoi(p.id)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 min-h-14 rounded-xl border text-left focus-visible:outline-2 focus-visible:outline-primary",
                chon ? "border-primary bg-amber-50" : "border-slate-300 bg-white hover:border-slate-500",
              )}
            >
              <span
                className={cn(
                  "w-5 h-5 shrink-0 rounded border flex items-center justify-center",
                  chon ? "bg-primary border-primary text-white" : "border-slate-400",
                )}
              >
                {chon && <Check className="w-4 h-4" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900 leading-snug">{p.name}</span>
                <span className={cn("block text-[13px] tabular-nums", t > 0 ? "text-slate-500" : "text-rose-700 dark:text-rose-400")}>
                  {t > 0 ? `còn ${formatNumber(t)} ${p.unit}` : "hết hàng"}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {!hien.length && <p className="py-4 text-sm text-slate-500">Không có loại bia nào khớp.</p>}
      {!khoa && soAn > 0 && (
        <button
          type="button"
          onClick={() => setCaHet((v) => !v)}
          className="mt-2 min-h-11 text-sm font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          {caHet ? "Ẩn loại đã hết" : `Hiện ${soAn} loại đã hết`}
        </button>
      )}
    </div>
  );
}
