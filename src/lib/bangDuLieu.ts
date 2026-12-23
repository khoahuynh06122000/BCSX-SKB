/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * PHÉP TÍNH CỦA BẢNG DỮ LIỆU LỌC ĐƯỢC (23/12/2026) — hàm thuần, không React.
 *
 * Một luật xuyên suốt: số trên ô tổng, dòng cộng cuối bảng và tệp Excel đều tính
 * từ CÙNG một danh sách đã lọc. Màn hình nói bao nhiêu thì tệp tải về đúng bấy nhiêu.
 */

import { vnNorm } from "./danhBa";
import type { BangDep } from "./excelDep";
import { isoSangVn } from "./oNgay";

export type GiaTri = string | number | null | undefined;

export interface Cot<T> {
  id: string;
  nhan: string;
  lay: (r: T) => GiaTri;
  /** `ngay`: chuỗi yyyy-MM-dd, hiện và xuất dạng dd/MM/yyyy. */
  kieu?: "chu" | "so" | "ngay";
  /** Cộng được qua mọi dòng (lít, keg). Số lượng khác đơn vị thì KHÔNG đặt. */
  cong?: boolean;
  /** Bề rộng cột trong tệp Excel. */
  rong?: number;
  /** Giá trị ghi vào Excel khi khác giá trị dùng để xếp (vd tháng "2026-12" → "12/2026"). */
  xuat?: (r: T) => GiaTri;
}

export interface NhomLoc<T> {
  id: string;
  nhan: string;
  lay: (r: T) => string;
}

export interface TieuChi {
  /** yyyy-MM-dd; rỗng = không chặn đầu đó. */
  tu: string;
  den: string;
  tim: string;
  /** Nhóm lọc → các giá trị đang chọn. Rỗng = lấy hết. */
  chon: Record<string, string[]>;
}

export interface NguonLoc<T> {
  ngay: (r: T) => string;
  nhom: NhomLoc<T>[];
  /** Mọi chữ tìm được của một dòng. */
  chuTim: (r: T) => string;
}

/** Lọc theo ngày, từ khoá và các nhóm. `boNhom`: bỏ qua một nhóm (để đếm lựa chọn của chính nó). */
export function locDong<T>(ds: readonly T[], tc: TieuChi, n: NguonLoc<T>, boNhom?: string): T[] {
  // Gõ nhiều từ rời nhau vẫn ra: "wings 2612" khớp dòng có cả hai.
  const tu = tc.tim.split(/\s+/).map(vnNorm).filter(Boolean);
  const nhom = n.nhom.filter((g) => g.id !== boNhom && tc.chon[g.id]?.length);
  return ds.filter((r) => {
    const ngay = n.ngay(r).slice(0, 10);
    if (tc.tu && ngay < tc.tu) return false;
    if (tc.den && ngay > tc.den) return false;
    if (nhom.some((g) => !tc.chon[g.id].includes(g.lay(r)))) return false;
    if (!tu.length) return true;
    const chu = vnNorm(n.chuTim(r));
    return tu.every((t) => chu.includes(t));
  });
}

/** Các lựa chọn của một nhóm kèm số dòng, đã tính theo những bộ lọc KHÁC đang bật. */
export function luaChon<T>(ds: readonly T[], tc: TieuChi, n: NguonLoc<T>, idNhom: string): { gt: string; so: number }[] {
  const g = n.nhom.find((x) => x.id === idNhom);
  if (!g) return [];
  const dem = new Map<string, number>();
  locDong(ds, tc, n, idNhom).forEach((r) => dem.set(g.lay(r), (dem.get(g.lay(r)) || 0) + 1));
  // Lựa chọn đang bật mà hết dòng vẫn phải hiện, không thì không bấm bỏ được.
  (tc.chon[idNhom] || []).forEach((gt) => dem.has(gt) || dem.set(gt, 0));
  return [...dem].map(([gt, so]) => ({ gt, so })).sort((a, b) => a.gt.localeCompare(b.gt, "vi", { numeric: true }));
}

export interface SapXep {
  cot: string;
  giam: boolean;
}

/** Ô trống luôn nằm cuối, dù xếp tăng hay giảm. */
export function sapDong<T>(ds: readonly T[], cot: readonly Cot<T>[], sx: SapXep): T[] {
  const c = cot.find((x) => x.id === sx.cot);
  if (!c) return [...ds];
  const trong = (v: GiaTri) => v === null || v === undefined || v === "";
  return [...ds].sort((a, b) => {
    const x = c.lay(a);
    const y = c.lay(b);
    if (trong(x) || trong(y)) return Number(trong(x)) - Number(trong(y));
    const s =
      typeof x === "number" && typeof y === "number"
        ? x - y
        : String(x).localeCompare(String(y), "vi", { numeric: true });
    return sx.giam ? -s : s;
  });
}

/** Tổng một cột số, bỏ sai số dấu phẩy động. */
export function tongCot<T>(ds: readonly T[], lay: (r: T) => GiaTri): number {
  return Math.round(ds.reduce((s, r) => s + (Number(lay(r)) || 0), 0) * 100) / 100;
}

export interface Gom<T> {
  khoa: string;
  ds: T[];
}

/** Gom dòng theo một khoá, giữ thứ tự gặp lần đầu. */
export function gomTheo<T>(ds: readonly T[], lay: (r: T) => string): Gom<T>[] {
  const m = new Map<string, T[]>();
  ds.forEach((r) => {
    const k = lay(r);
    const cu = m.get(k);
    if (cu) cu.push(r);
    else m.set(k, [r]);
  });
  return [...m].map(([khoa, d]) => ({ khoa, ds: d }));
}

/** Bảng Excel từ đúng các dòng đang lọc: số để dạng số, cuối bảng có dòng cộng. */
export function bangXuat<T>(ds: readonly T[], cot: readonly Cot<T>[], tieuDeTren: string[]): BangDep {
  const coCong = cot.some((c) => c.cong);
  return {
    tieuDeTren,
    tieuDe: cot.map((c) => c.nhan),
    cot: cot.map((c) => ({ rong: c.rong ?? 14, kieu: c.kieu === "so" ? "so" : c.kieu === "ngay" ? "giua" : "chu" })),
    hang: ds.map((r) =>
      cot.map((c) => {
        const v = (c.xuat ?? c.lay)(r);
        if (v === undefined || v === null || v === "") return null;
        return c.kieu === "ngay" ? isoSangVn(String(v).slice(0, 10)) : v;
      }),
    ),
    ...(coCong && ds.length
      ? { dongTong: cot.map((c, i) => (c.cong ? tongCot(ds, c.lay) : i === 0 ? "Tổng cộng" : null)) }
      : {}),
  };
}

export type Ky = "thang-nay" | "thang-truoc" | "nam-nay" | "toan-bo";

/** Khoảng ngày của một kỳ chọn nhanh, theo ngày hôm nay (yyyy-MM-dd). */
export function khoangKy(ky: Ky, homNay: string): { tu: string; den: string } {
  if (ky === "toan-bo") return { tu: "", den: "" };
  let [n, t] = homNay.split("-").map(Number);
  if (ky === "nam-nay") return { tu: `${n}-01-01`, den: `${n}-12-31` };
  if (ky === "thang-truoc") {
    t -= 1;
    if (t === 0) {
      t = 12;
      n -= 1;
    }
  }
  const thang = `${n}-${String(t).padStart(2, "0")}`;
  return { tu: `${thang}-01`, den: `${thang}-${String(new Date(Date.UTC(n, t, 0)).getUTCDate()).padStart(2, "0")}` };
}

/** Thu bộ lọc về một tháng (yyyy-MM) nhưng KHÔNG vượt khoảng ngày đang chọn: số sau khi mở nhóm phải bằng số của nhóm. */
export function locThang(tc: TieuChi, thang: string): TieuChi {
  const k = khoangKy("thang-nay", `${thang}-01`);
  return { ...tc, tu: tc.tu > k.tu ? tc.tu : k.tu, den: tc.den && tc.den < k.den ? tc.den : k.den };
}
