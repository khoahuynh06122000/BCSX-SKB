/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * LÔ BIA KEG VÀ KEG THIẾU (24/12/2026) — hàm thuần.
 *
 * 1 keg chuẩn 20,6 L và chỉ chứa bia của MỘT lô. Số lít của một dòng nhập không
 * chia hết thì keg cuối của lô đó thiếu bia: phải chỉ ra đúng lô nào, còn bao
 * nhiêu lít, để giao đi trước. Tổng lít và tổng keg vẫn cộng bình thường.
 */

import type { Partner, Product, Transaction } from "../types";
import { chuanLitMoiKegCuaDoiTac, LIT_KEG_CHUAN } from "./loBia";
import { soNgayCho } from "./viecCuaToi";

export interface PhanKeg {
  /** Keg đủ 20,6 L. */
  day: number;
  /** Số lít nằm trong keg thiếu; 0 = lô chẵn keg. */
  litThieu: number;
}

const tron = (n: number) => Math.round(n * 100) / 100;

export function tachKeg(lit: number): PhanKeg {
  const tiLe = (Number(lit) || 0) / LIT_KEG_CHUAN;
  if (tiLe <= 0) return { day: 0, litThieu: 0 };
  // Cùng sai số cho phép với `soKegLamTronLen`: đầy + thiếu luôn bằng tổng keg.
  const day = Math.floor(tiLe + 1e-4);
  return { day, litThieu: tiLe - day > 1e-4 ? Math.max(0.01, tron(lit - day * LIT_KEG_CHUAN)) : 0 };
}

export const tongKeg = (p: PhanKeg) => p.day + (p.litThieu ? 1 : 0);

/** Keg thiếu được giao trong chừng này ngày thì mới coi trùng số lít là cùng một keg. */
export const NGAY_DOI_KEG = 14;

export const TT_LO = {
  thieu: "Chưa thấy giao",
  daGiao: "Có vẻ đã giao",
  du: "Đủ quy cách",
} as const;

export interface LuotNhapLo extends PhanKeg {
  id: string;
  ngay: string;
  slipCode: string;
  lit: number;
  /** Lần giao có đúng số lít lẻ này — SUY RA, vì dòng xuất chưa ghi mã lô. */
  giao?: { ngay: string; noi: string; lit: number };
}

export interface DongLo {
  id: string;
  lo: string;
  productId: string;
  tenBia: string;
  /** Ngày nhập đầu tiên của lô. */
  ngay: string;
  soNgay: number;
  lit: number;
  keg: number;
  kegThieu: number;
  litThieu: number;
  trangThai: string;
  luot: LuotNhapLo[];
}

export function loBiaKeg(
  giaoDich: readonly Transaction[],
  products: readonly Product[],
  partners: readonly Partner[],
  homNay: string,
): DongLo[] {
  const sp = new Map(products.map((p) => [p.id, p]));
  const tenDv = new Map(partners.map((p) => [p.id, p.name]));
  const laKeg = (t: Transaction) => (sp.get(t.productId)?.category || t.category) === "Lít";

  // Lượt giao có phần lẻ. Chỉ xét nơi nhận theo chuẩn 20,6 L: nơi ghi 20 L/keg thì phần lẻ không nói lên gì.
  const giao = new Map<string, { productId: string; ngay: string; noi: string; lit: number }>();
  giaoDich.forEach((t) => {
    if (t.type !== "OUT" || !laKeg(t)) return;
    const noi = t.partnerName || tenDv.get(t.partnerId) || t.partnerId;
    if (chuanLitMoiKegCuaDoiTac(t.partnerId, noi) !== LIT_KEG_CHUAN) return;
    const k = `${t.referenceGroupId || t.id}|${t.productId}`;
    const cu = giao.get(k);
    if (cu) cu.lit += Number(t.quantity) || 0;
    else giao.set(k, { productId: t.productId, ngay: String(t.date).slice(0, 10), noi, lit: Number(t.quantity) || 0 });
  });
  const giaoLe = [...giao.values()]
    .map((g) => ({ ...g, lit: tron(g.lit), le: tachKeg(g.lit).litThieu, dung: false }))
    .filter((g) => g.le > 0)
    .sort((a, b) => a.ngay.localeCompare(b.ngay));

  const lo = new Map<string, DongLo>();
  giaoDich
    .filter((t) => t.type === "IN" && laKeg(t) && Number(t.quantity) > 0)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .forEach((t) => {
      const ngay = String(t.date).slice(0, 10);
      const luot: LuotNhapLo = { id: t.id, ngay, slipCode: t.slipCode || "", lit: Number(t.quantity), ...tachKeg(Number(t.quantity)) };
      const g =
        luot.litThieu > 0 &&
        giaoLe.find(
          (x) =>
            !x.dung &&
            x.productId === t.productId &&
            x.ngay >= ngay &&
            soNgayCho(ngay, x.ngay) <= NGAY_DOI_KEG &&
            Math.abs(x.le - luot.litThieu) < 0.05,
        );
      if (g) {
        g.dung = true;
        luot.giao = { ngay: g.ngay, noi: g.noi, lit: g.lit };
      }
      const ma = (t.batchNumber || "").trim();
      const id = `${t.productId}|${ma}`;
      const d = lo.get(id) || {
        id,
        lo: ma,
        productId: t.productId,
        tenBia: sp.get(t.productId)?.name || t.productName,
        ngay,
        soNgay: soNgayCho(ngay, homNay),
        lit: 0,
        keg: 0,
        kegThieu: 0,
        litThieu: 0,
        trangThai: "",
        luot: [],
      };
      d.luot.push(luot);
      lo.set(id, d);
    });

  return [...lo.values()].map((d) => {
    const thieu = d.luot.filter((l) => l.litThieu > 0);
    return {
      ...d,
      lit: tron(d.luot.reduce((s, l) => s + l.lit, 0)),
      keg: d.luot.reduce((s, l) => s + tongKeg(l), 0),
      kegThieu: thieu.length,
      litThieu: tron(thieu.reduce((s, l) => s + l.litThieu, 0)),
      trangThai: !thieu.length ? TT_LO.du : thieu.every((l) => l.giao) ? TT_LO.daGiao : TT_LO.thieu,
    };
  });
}
