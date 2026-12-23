/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * BẢNG DỮ LIỆU LỌC, XẾP, GOM VÀ XUẤT ĐƯỢC (23/12/2026)
 *
 * Trên xuống dưới luôn cùng thứ tự: phạm vi lọc → dải số theo trạng thái (bấm là
 * lọc) → thẻ bảng có tên và nút xuất → dòng cộng. Mỗi dòng: chữ chính đậm, chữ
 * phụ xám bên dưới. Mọi con số và tệp Excel tính từ đúng phần đang lọc.
 */

import { createContext, Fragment, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Download, X } from "lucide-react";
import {
  bangXuat,
  gomTheo,
  khoangKy,
  locDong,
  luaChon,
  sapDong,
  tongCot,
  type Cot,
  type Gom,
  type Ky,
  type NguonLoc,
  type SapXep,
  type TieuChi,
} from "../lib/bangDuLieu";
import { taoSheetDep, XLSXDep } from "../lib/excelDep";
import { vnNorm } from "../lib/danhBa";
import { isoSangVn } from "../lib/oNgay";
import { cn, formatNumber, homNayDiaPhuong } from "../lib/utils";
import { nut, OTim } from "./GiaoDien";
import ONgay from "./ONgay";
import type { TinhTrangTai } from "./ViecCuaToi";

/** Dữ liệu đã về đủ chưa. Chưa đủ thì bảng không được kết luận "0 L" hay "chưa có". */
export const NguonTinhTrang = createContext<TinhTrangTai>("du");

export type Tong = "cho" | "dang" | "xong" | "loi" | "nhat";

const CHAM: Record<Tong, string> = {
  cho: "bg-amber-500",
  dang: "bg-sky-500",
  xong: "bg-emerald-500",
  loi: "bg-rose-500",
  nhat: "bg-slate-400",
};
const NHAN: Record<Tong, string> = {
  cho: "bg-amber-100 text-amber-800 dark:text-amber-300",
  dang: "bg-sky-100 text-sky-800 dark:text-sky-300",
  xong: "bg-emerald-100 text-emerald-800 dark:text-emerald-300",
  loi: "bg-rose-100 text-rose-800 dark:text-rose-300",
  nhat: "bg-slate-100 text-slate-600",
};

export function NhanTrangThai({ chu, tong }: { chu: string; tong: Tong }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full whitespace-nowrap text-[13px] font-bold", NHAN[tong])}>
      <span aria-hidden className={cn("w-1.5 h-1.5 rounded-full shrink-0", CHAM[tong])} />
      {chu}
    </span>
  );
}

export interface CotHien<T> extends Cot<T> {
  /** Vẽ ô khác với giá trị thô. */
  hien?: (r: T) => ReactNode;
  /** Chữ phụ xám dưới chữ chính, gom hai cột ít dùng vào một ô. */
  phu?: (r: T) => ReactNode;
  /** Chỉ có trong tệp Excel, không chiếm chỗ trên màn. */
  chiXuat?: boolean;
  /** Lớp thêm cho ô, vd giới hạn bề rộng. */
  lop?: string;
}

export interface CachGom<T> {
  id: string;
  nhan: string;
  lay: (r: T) => string;
  hien?: (khoa: string) => string;
  /** Xếp giảm dần theo khoá lúc mới mở (ngày, số phiếu mới nhất lên đầu). */
  giam?: boolean;
  /** Bấm vào nhóm thì lọc xuống các dòng của nhóm đó. */
  khoan: (khoa: string, tc: TieuChi) => TieuChi;
}

export interface KieuGom<T> {
  cach: CachGom<T>[];
  cot: { id: string; nhan: string; tinh: (ds: T[]) => number | null; cong?: boolean }[];
  /** Cột vẽ thanh so sánh dưới tên nhóm. */
  thanh: string;
}

interface Props<T> {
  /** Tên bảng: tiêu đề trong tệp Excel. */
  ten: string;
  /** Đầu tên tệp Excel, không dấu. */
  tep: string;
  ds: T[];
  khoa: (r: T) => string;
  cot: CotHien<T>[];
  nguon: NguonLoc<T>;
  goiYTim: string;
  kyDau: Ky;
  sapDau: SapXep;
  /** Ô tổng: một nhóm lọc trong `nguon.nhom`, mỗi giá trị một ô. */
  oTong: {
    nhom: string;
    ds: { gt: string; tong: Tong }[];
    so: (ds: T[]) => { chinh: string; phu: string };
  };
  /** Dòng chưa xong: nằm ngoài kỳ đang xem thì phải nhắc, không để bị giấu. */
  treo?: { nhan: string; dung: (r: T) => boolean };
  /** Lỗi hay gặp cần soát nhanh. */
  soat: { id: string; nhan: string; dung: (r: T) => boolean }[];
  gom?: KieuGom<T>;
  chiTiet: (r: T) => ReactNode;
  /** Một dòng trên điện thoại. */
  the: (r: T) => { tren: ReactNode; phai: ReactNode; duoi: ReactNode };
  /** Tệp Excel có cấp chi tiết khác bảng (vd kiểm kê: mỗi mặt hàng một dòng). */
  xuatRieng?: (ds: T[], tieuDeTren: string[]) => ReturnType<typeof bangXuat>;
  chuRong: string;
}

const KY: { id: Ky; nhan: string }[] = [
  { id: "thang-nay", nhan: "Tháng này" },
  { id: "thang-truoc", nhan: "Tháng trước" },
  { id: "nam-nay", nhan: "Năm nay" },
  { id: "toan-bo", nhan: "Toàn bộ" },
];
const MOI_LAN = 150;
const THE = "bg-white rounded-2xl border border-slate-200 shadow-sm";
const NHAN_O = "mb-1.5 text-[13px] font-bold text-slate-500";
const O_NGAY =
  "w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 outline-none focus:border-amber-500";

function NutChon({ dang, onClick, children }: { dang: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={dang}
      onClick={onClick}
      className={cn(
        "shrink-0 min-h-9 px-3 rounded-lg text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
        dang ? "bg-white shadow-sm ring-1 ring-slate-200 font-bold text-slate-900" : "font-semibold text-slate-500 hover:text-slate-900",
      )}
    >
      {children}
    </button>
  );
}

/** Ô lọc chọn nhiều giá trị, mỗi giá trị kèm số dòng. */
function LocNhieu({
  nhan,
  ds,
  chon,
  onDoi,
}: {
  nhan: string;
  ds: { gt: string; so: number }[];
  chon: string[];
  onDoi: (v: string[]) => void;
}) {
  const [mo, setMo] = useState(false);
  const [tim, setTim] = useState("");
  const khung = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mo) return;
    const ngoai = (e: PointerEvent) => !khung.current?.contains(e.target as Node) && setMo(false);
    const phim = (e: KeyboardEvent) => e.key === "Escape" && setMo(false);
    document.addEventListener("pointerdown", ngoai);
    document.addEventListener("keydown", phim);
    return () => {
      document.removeEventListener("pointerdown", ngoai);
      document.removeEventListener("keydown", phim);
    };
  }, [mo]);
  const hien = ds.filter((x) => vnNorm(x.gt).includes(vnNorm(tim)));
  return (
    <div ref={khung} className="relative min-w-0">
      <p className={NHAN_O}>{nhan}</p>
      <button
        type="button"
        aria-expanded={mo}
        aria-label={`Lọc ${nhan.toLowerCase()}`}
        onClick={() => {
          setMo(!mo);
          setTim("");
        }}
        className={cn(
          "w-full h-11 px-3 rounded-xl border text-sm flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-primary",
          chon.length
            ? "border-amber-500 bg-amber-50 font-bold text-slate-900"
            : "border-slate-300 bg-white font-semibold text-slate-600 hover:border-slate-400",
        )}
      >
        <span className="truncate">
          {chon.length === 1 ? chon[0] || "(trống)" : chon.length ? `Đang chọn ${chon.length}` : "Tất cả"}
        </span>
        <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />
      </button>
      {mo && (
        <div className="absolute left-0 top-full mt-1 z-40 w-72 max-w-[calc(100vw-48px)] rounded-xl border border-slate-200 bg-white shadow-xl p-2 max-sm:fixed max-sm:inset-x-4 max-sm:top-1/4 max-sm:w-auto max-sm:max-w-none">
          {ds.length > 8 && <OTim value={tim} onChange={setTim} goiY={`Tìm ${nhan.toLowerCase()}`} className="mb-2" />}
          <ul className="max-h-72 overflow-y-auto custom-scrollbar">
            {hien.map((x) => (
              <li key={x.gt}>
                <label className="flex items-center gap-2.5 min-h-10 px-2 py-1.5 rounded-lg text-sm leading-snug text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chon.includes(x.gt)}
                    onChange={() => onDoi(chon.includes(x.gt) ? chon.filter((c) => c !== x.gt) : [...chon, x.gt])}
                    className="w-4 h-4 shrink-0 accent-amber-600"
                  />
                  <span className="flex-1 min-w-0">{x.gt || "(trống)"}</span>
                  <span className="text-slate-400 tabular-nums">{x.so}</span>
                </label>
              </li>
            ))}
            {!hien.length && <li className="p-3 text-sm text-slate-500">Không có lựa chọn nào.</li>}
          </ul>
          {chon.length > 0 && (
            <button
              type="button"
              onClick={() => onDoi([])}
              className="mt-1 w-full min-h-10 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-50"
            >
              Bỏ chọn
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function BangDuLieu<T>({
  ten,
  tep,
  ds,
  khoa,
  cot,
  nguon,
  goiYTim,
  kyDau,
  sapDau,
  oTong,
  treo,
  soat,
  gom,
  chiTiet,
  the,
  xuatRieng,
  chuRong,
}: Props<T>) {
  const homNay = homNayDiaPhuong();
  const tinhTrang = useContext(NguonTinhTrang);
  const dangTai = tinhTrang === "dang-tai";
  const [tc, setTc] = useState<TieuChi>(() => ({ ...khoangKy(kyDau, homNay), tim: "", chon: {} }));
  const [soatDang, setSoatDang] = useState("");
  const [xem, setXem] = useState("");
  const [sx, setSx] = useState<SapXep>(sapDau);
  const [mo, setMo] = useState("");
  /** Điện thoại: các ô lọc gập lại để bảng số hiện sớm. */
  const [moLoc, setMoLoc] = useState(false);
  const nhomLoc = nguon.nhom.filter((g) => g.id !== oTong.nhom);
  const soNhomDang = nhomLoc.filter((g) => tc.chon[g.id]?.length).length;
  const [hanMuc, setHanMuc] = useState(MOI_LAN);

  const doiTc = (moi: Partial<TieuChi>) => {
    setTc((cu) => ({ ...cu, ...moi }));
    setHanMuc(MOI_LAN);
  };
  const doiChon = (nhom: string, v: string[]) => doiTc({ chon: { ...tc.chon, [nhom]: v } });
  const doiXem = (id: string) => {
    setXem(id);
    setMo("");
    setHanMuc(MOI_LAN);
    setSx(id ? { cot: "khoa", giam: !!gom?.cach.find((c) => c.id === id)?.giam } : sapDau);
  };

  const luatSoat = soat.find((s) => s.id === soatDang);
  const nen = useMemo(() => (luatSoat ? ds.filter(luatSoat.dung) : ds), [ds, luatSoat]);
  const loc = useMemo(() => locDong(nen, tc, nguon), [nen, tc, nguon]);
  /** Phần đang lọc nhưng chưa tính ô tổng — để mỗi ô luôn hiện số của chính nó. */
  const choOTong = useMemo(() => locDong(nen, tc, nguon, oTong.nhom), [nen, tc, nguon, oTong.nhom]);
  const layTong = nguon.nhom.find((g) => g.id === oTong.nhom)!.lay;
  const demSoat = useMemo(() => {
    const l = locDong(ds, tc, nguon);
    return new Map(soat.map((s) => [s.id, l.filter(s.dung).length]));
  }, [ds, tc, nguon, soat]);

  const cachGom = gom?.cach.find((c) => c.id === xem);
  const doDai = useMemo(() => {
    const tinh = gom?.cot.find((c) => c.id === gom.thanh)?.tinh;
    if (!cachGom || !tinh) return () => 0;
    const max = Math.max(...gomTheo(loc, cachGom.lay).map((g) => tinh(g.ds) ?? 0), 0);
    return (d: T[]) => (max > 0 ? ((tinh(d) ?? 0) / max) * 100 : 0);
  }, [cachGom, gom, loc]);
  const cotGom = useMemo<CotHien<Gom<T>>[]>(
    () =>
      cachGom && gom
        ? [
            {
              id: "khoa",
              nhan: cachGom.nhan,
              lay: (g) => g.khoa,
              xuat: (g) => cachGom.hien?.(g.khoa) ?? g.khoa,
              hien: (g) => <strong className="text-slate-900">{cachGom.hien?.(g.khoa) ?? (g.khoa || "(trống)")}</strong>,
              phu: (g) => (
                <span className="block h-1.5 w-56 max-w-full rounded-full bg-slate-100 overflow-hidden">
                  <span className="block h-full rounded-full bg-amber-500" style={{ width: `${doDai(g.ds)}%` }} />
                </span>
              ),
              rong: 38,
            },
            ...gom.cot.map((c) => ({ id: c.id, nhan: c.nhan, kieu: "so" as const, cong: c.cong ?? true, lay: (g: Gom<T>) => c.tinh(g.ds) })),
          ]
        : [],
    [cachGom, gom, doDai],
  );
  const nhomDong = useMemo(() => (cachGom ? sapDong(gomTheo(loc, cachGom.lay), cotGom, sx) : []), [cachGom, loc, cotGom, sx]);
  const xep = useMemo(() => (cachGom ? [] : sapDong(loc, cot, sx)), [cachGom, loc, cot, sx]);

  const treoNgoaiKy = useMemo(() => {
    if (!treo) return [];
    const trongKy = new Set(locDong(ds, { tu: tc.tu, den: tc.den, tim: "", chon: {} }, nguon));
    return ds.filter((r) => treo.dung(r) && !trongKy.has(r));
  }, [ds, treo, tc.tu, tc.den, nguon]);

  const dangLoc = !!tc.tim || !!soatDang || Object.values(tc.chon).some((v) => v.length);
  const boLoc = () => {
    setTc({ ...tc, tim: "", chon: {} });
    setSoatDang("");
  };

  const ky = tc.tu || tc.den ? `Từ ${isoSangVn(tc.tu) || "đầu"} đến ${isoSangVn(tc.den) || "nay"}` : "Toàn bộ thời gian";
  const taiExcel = () => {
    const dieuKien = [
      ...nguon.nhom.filter((g) => tc.chon[g.id]?.length).map((g) => `${g.nhan}: ${tc.chon[g.id].join(", ")}`),
      ...(luatSoat ? [luatSoat.nhan] : []),
      ...(tc.tim ? [`Tìm "${tc.tim}"`] : []),
    ].join(" · ");
    const tren = [
      ten.toUpperCase() + (cachGom ? ` THEO ${cachGom.nhan.toUpperCase()}` : ""),
      ky + (dieuKien ? ` · ${dieuKien}` : "") + (tinhTrang === "thieu" ? " · CHƯA TẢI ĐỦ DỮ LIỆU, SỐ CÓ THỂ THIẾU" : ""),
    ];
    const bang = cachGom
      ? bangXuat(nhomDong, cotGom, tren)
      : xuatRieng
        ? xuatRieng(xep, tren)
        : bangXuat(xep, cot, tren);
    const wb = XLSXDep.utils.book_new();
    XLSXDep.utils.book_append_sheet(wb, taoSheetDep(bang), "SoLieu");
    XLSXDep.writeFile(wb, `${tep}-${tc.tu || "dau"}-${tc.den || homNay}.xlsx`);
  };

  const coSoat = dangLoc || [...demSoat.values()].some(Boolean);
  const nutSoat = coSoat && (
    <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
      {soat.map((x) => {
        const dang = soatDang === x.id;
        const so = demSoat.get(x.id) || 0;
        if (!so && !dang) return null;
        return (
          <button
            key={x.id}
            type="button"
            aria-pressed={dang}
            onClick={() => setSoatDang(dang ? "" : x.id)}
            className={cn(
              "h-10 px-3 rounded-full border text-sm font-semibold text-rose-700 dark:text-rose-400",
              dang ? "border-rose-500 bg-rose-50" : "border-slate-300 bg-white hover:border-rose-400",
            )}
          >
            {x.nhan} <strong className="tabular-nums">{so}</strong>
          </button>
        );
      })}
      {dangLoc && (
        <button type="button" onClick={boLoc} className="h-10 px-3 rounded-full text-sm font-bold text-slate-600 hover:bg-slate-100 flex items-center gap-1.5">
          <X className="w-4 h-4" /> Bỏ lọc
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* ---------- Phạm vi lọc ---------- */}
      <section aria-label="Phạm vi lọc" className={cn(THE, "p-4 sm:p-5 space-y-4")}>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <div className="max-w-full">
            <p className={NHAN_O}>Kỳ</p>
            <div className="flex h-11 items-center gap-1 px-1 rounded-xl bg-slate-100 overflow-x-auto [scrollbar-width:none]">
              {KY.map((k) => {
                const kh = khoangKy(k.id, homNay);
                return (
                  <NutChon key={k.id} dang={tc.tu === kh.tu && tc.den === kh.den} onClick={() => doiTc(kh)}>
                    {k.nhan}
                  </NutChon>
                );
              })}
            </div>
          </div>
          <div className="flex gap-3 max-sm:w-full">
            <div className="w-40 max-sm:flex-1">
              <p className={NHAN_O}>Từ ngày</p>
              <ONgay aria-label="Từ ngày" value={tc.tu} onChange={(v) => doiTc({ tu: v })} className={O_NGAY} />
            </div>
            <div className="w-40 max-sm:flex-1">
              <p className={NHAN_O}>Đến ngày</p>
              <ONgay aria-label="Đến ngày" value={tc.den} onChange={(v) => doiTc({ den: v })} className={O_NGAY} />
            </div>
          </div>
        </div>
        <div className="grid gap-x-3 gap-y-4 grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <div className="max-lg:col-span-2 min-w-0">
            <p className={NHAN_O}>Tìm</p>
            <OTim value={tc.tim} onChange={(v) => doiTc({ tim: v })} goiY={goiYTim} />
          </div>
          <button type="button" aria-expanded={moLoc} onClick={() => setMoLoc(!moLoc)} className={cn(nut.phu, "sm:hidden col-span-2")}>
            {moLoc ? "Thu gọn bộ lọc" : `Lọc theo ${nhomLoc.map((g) => g.nhan.toLowerCase()).join(", ")}`}
            {soNhomDang > 0 && ` (${soNhomDang})`}
          </button>
          <div className={cn("contents", !moLoc && "max-sm:hidden")}>
            {nhomLoc.map((g) => (
              <LocNhieu key={g.id} nhan={g.nhan} ds={luaChon(nen, tc, nguon, g.id)} chon={tc.chon[g.id] || []} onDoi={(v) => doiChon(g.id, v)} />
            ))}
          </div>
        </div>
      </section>

      {tinhTrang === "thieu" && (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          Chưa tải đủ dữ liệu, số dưới đây có thể thiếu. Kiểm tra mạng rồi tải lại trang.
        </p>
      )}
      {treo && treoNgoaiKy.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 sm:px-5">
          <p className="text-sm font-semibold text-slate-900">
            Ngoài kỳ đang xem còn {oTong.so(treoNgoaiKy).phu} {treo.nhan}.
          </p>
          <button
            type="button"
            onClick={() => {
              boLoc();
              doiTc({ ...khoangKy("toan-bo", homNay), tim: "", chon: { [oTong.nhom]: [...new Set(ds.filter(treo.dung).map(layTong))] } });
            }}
            className={nut.phu}
          >
            Xem các phiếu này
          </button>
        </div>
      )}

      {/* ---------- Dải số theo trạng thái ---------- */}
      <div className={cn(THE, "grid grid-cols-2 sm:flex overflow-hidden max-sm:gap-px max-sm:bg-slate-200 sm:divide-x divide-slate-200")}>
        {[{ gt: "", tong: "nhat" as Tong }, ...oTong.ds].map((o) => {
          const dong = o.gt ? choOTong.filter((r) => layTong(r) === o.gt) : choOTong;
          const chonNay = tc.chon[oTong.nhom] || [];
          const dang = o.gt ? chonNay.includes(o.gt) : !chonNay.length;
          if (o.gt && !dong.length && !dang) return null;
          const so = oTong.so(dong);
          return (
            <button
              key={o.gt || "tat-ca"}
              type="button"
              aria-pressed={dang}
              onClick={() => doiChon(oTong.nhom, !o.gt || dang ? [] : [o.gt])}
              className={cn(
                "flex-1 min-w-0 max-sm:last:odd:col-span-2 text-left px-4 sm:px-5 pt-4 pb-3.5 border-b-3 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                dang ? "border-primary bg-amber-50" : "border-transparent bg-white hover:bg-slate-50",
              )}
            >
              <span className="block text-2xl leading-none font-extrabold tracking-tight text-slate-900 tabular-nums whitespace-nowrap">{dangTai ? "…" : so.chinh}</span>
              <span className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                {o.gt && <span aria-hidden className={cn("w-2 h-2 rounded-full shrink-0", CHAM[o.tong])} />}
                {o.gt || "Tất cả"}
              </span>
              <span className="mt-0.5 block text-[13px] text-slate-500 tabular-nums">{dangTai ? "đang tải" : so.phu}</span>
            </button>
          );
        })}
      </div>

      {/* ---------- Bảng ---------- */}
      <section className={cn(THE, "overflow-hidden")}>
        <header className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 sm:px-5 py-4 border-b border-slate-200">
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="text-base font-extrabold text-slate-900">{ten}</h2>
            <p className="text-[13px] text-slate-500 tabular-nums">
              {ky}, {cachGom ? `${formatNumber(nhomDong.length)} nhóm từ ` : ""}
              {formatNumber(loc.length)} dòng
            </p>
          </div>
          {!gom && nutSoat}
          <button type="button" onClick={taiExcel} disabled={dangTai || !loc.length} className={cn(nut.phu, "max-sm:w-full")}>
            <Download className="w-4 h-4" /> Tải Excel
          </button>
        </header>
        {gom && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 sm:px-5 py-3 border-b border-slate-200">
            <div className="flex max-w-full items-center gap-3">
              <span className="shrink-0 text-[13px] font-bold text-slate-500">Xem theo</span>
              <div className="flex gap-1 p-1 rounded-xl bg-slate-100 overflow-x-auto [scrollbar-width:none]">
                <NutChon dang={!xem} onClick={() => doiXem("")}>
                  Từng dòng
                </NutChon>
                {gom.cach.map((c) => (
                  <NutChon key={c.id} dang={xem === c.id} onClick={() => doiXem(c.id)}>
                    {c.nhan}
                  </NutChon>
                ))}
              </div>
            </div>
            {nutSoat}
          </div>
        )}
        {!loc.length ? (
          <div className="py-14 px-6 text-center">
            <p className="text-base font-bold text-slate-900">
              {dangTai ? "Đang tải dữ liệu…" : ds.length ? "Không có dòng nào khớp" : tinhTrang === "thieu" ? "Chưa đọc được dữ liệu" : chuRong}
            </p>
            {ds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  boLoc();
                  doiTc({ ...khoangKy("toan-bo", homNay), tim: "", chon: {} });
                }}
                className={cn(nut.phu, "mt-4")}
              >
                Xem toàn bộ {formatNumber(ds.length)} dòng
              </button>
            )}
          </div>
        ) : cachGom ? (
          <Luoi
            key={cachGom.id}
            ds={nhomDong}
            cot={cotGom}
            khoa={(g) => g.khoa}
            sx={sx}
            onSap={setSx}
            hanMuc={hanMuc}
            onThem={() => setHanMuc((x) => x + MOI_LAN)}
            onBam={(g) => {
              setTc(cachGom.khoan(g.khoa, tc));
              doiXem("");
            }}
            the={(g) => ({
              tren: cachGom.hien?.(g.khoa) ?? (g.khoa || "(trống)"),
              phai: null,
              duoi: (gom?.cot || [])
                .map((c) => ({ nhan: c.nhan, so: c.tinh(g.ds) }))
                .map((c) => `${c.nhan} ${c.so === null ? "–" : formatNumber(c.so)}`)
                .join(" · "),
            })}
          />
        ) : (
          <Luoi
            ds={xep}
            cot={cot}
            khoa={khoa}
            sx={sx}
            onSap={setSx}
            hanMuc={hanMuc}
            onThem={() => setHanMuc((x) => x + MOI_LAN)}
            onBam={(r) => setMo(mo === khoa(r) ? "" : khoa(r))}
            mo={mo}
            chiTiet={chiTiet}
            the={the}
          />
        )}
      </section>
    </div>
  );
}

function Luoi<T>({
  ds,
  cot,
  khoa,
  sx,
  onSap,
  hanMuc,
  onThem,
  onBam,
  mo,
  chiTiet,
  the,
}: {
  ds: T[];
  cot: CotHien<T>[];
  khoa: (r: T) => string;
  sx: SapXep;
  onSap: (s: SapXep) => void;
  hanMuc: number;
  onThem: () => void;
  onBam?: (r: T) => void;
  mo?: string;
  chiTiet?: (r: T) => ReactNode;
  the: Props<T>["the"];
}) {
  const hien = cot.filter((c) => !c.chiXuat);
  const cat = ds.slice(0, hanMuc);
  const o = (c: CotHien<T>, r: T): ReactNode => {
    if (c.hien) return c.hien(r);
    const v = c.lay(r);
    if (v === null || v === undefined || v === "") return <span className="text-slate-300">–</span>;
    if (c.kieu === "so") return formatNumber(v);
    if (c.kieu === "ngay") return isoSangVn(String(v).slice(0, 10));
    return v;
  };
  const phu = (c: CotHien<T>, r: T) => {
    const v = c.phu?.(r);
    return v ? <span className="mt-0.5 block text-[13px] font-normal text-slate-500">{v}</span> : null;
  };
  const coCong = hien.some((c) => c.cong);
  return (
    <>
      <ul className="md:hidden divide-y divide-slate-200">
        {cat.map((r) => {
          const t = the(r);
          const dangMo = !!mo && mo === khoa(r);
          return (
            <li key={khoa(r)}>
              <button type="button" onClick={() => onBam?.(r)} aria-expanded={chiTiet ? dangMo : undefined} className="w-full text-left px-4 py-3 active:bg-slate-50">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-[15px] font-bold text-slate-900">{t.tren}</span>
                  <span className="shrink-0 text-[15px] font-bold text-slate-900 tabular-nums">{t.phai}</span>
                </span>
                <span className="mt-0.5 block text-[13px] text-slate-500">{t.duoi}</span>
              </button>
              {dangMo && chiTiet && <div className="px-4 pb-4">{chiTiet(r)}</div>}
            </li>
          );
        })}
      </ul>
      <div className="hidden md:block max-h-[68dvh] overflow-auto custom-scrollbar">
        <table className="w-full [&_tr>*:first-child]:pl-2 [&_tr>*:last-child]:pr-3 border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              {hien.map((c) => {
                const dang = sx.cot === c.id;
                return (
                  <th
                    key={c.id}
                    aria-sort={dang ? (sx.giam ? "descending" : "ascending") : undefined}
                    className="sticky top-0 z-10 p-0 bg-slate-50 border-b border-slate-200"
                  >
                    <button
                      type="button"
                      onClick={() => onSap({ cot: c.id, giam: dang ? !sx.giam : c.kieu === "so" || c.kieu === "ngay" })}
                      title={`Xếp theo ${c.nhan.toLowerCase()}`}
                      className={cn(
                        "w-full px-3 h-11 flex items-center gap-1 whitespace-nowrap text-[13px] font-bold hover:text-slate-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                        c.kieu === "so" && "justify-end",
                        dang ? "text-slate-900" : "text-slate-500",
                      )}
                    >
                      {c.nhan}
                      {dang && (sx.giam ? <ArrowDown className="w-3.5 h-3.5" /> : <ArrowUp className="w-3.5 h-3.5" />)}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {cat.map((r) => {
              const dangMo = !!mo && mo === khoa(r);
              return (
                <Fragment key={khoa(r)}>
                  <tr
                    onClick={() => onBam?.(r)}
                    className={cn("group", onBam && "cursor-pointer", dangMo ? "bg-amber-50" : "hover:bg-slate-50")}
                  >
                    {hien.map((c, i) => (
                      <td
                        key={c.id}
                        className={cn(
                          "px-3 py-2.5 h-14 align-middle border-b border-slate-200 text-slate-700",
                          c.kieu === "so" && "text-right tabular-nums",
                          c.kieu === "ngay" && "whitespace-nowrap tabular-nums",
                          c.lop,
                        )}
                      >
                        {i === 0 && onBam ? (
                          <button
                            type="button"
                            aria-expanded={chiTiet ? dangMo : undefined}
                            className="flex items-center gap-1.5 text-left focus-visible:outline-2 focus-visible:outline-primary"
                          >
                            <ChevronRight className={cn("w-4 h-4 shrink-0 text-slate-400 transition-transform", dangMo && "rotate-90")} />
                            <span>
                              {o(c, r)}
                              {phu(c, r)}
                            </span>
                          </button>
                        ) : (
                          <>
                            {o(c, r)}
                            {phu(c, r)}
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                  {dangMo && chiTiet && (
                    <tr>
                      <td colSpan={hien.length} className="p-4 bg-slate-50 border-b border-slate-200">
                        {chiTiet(r)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
          {coCong && (
            <tfoot>
              <tr>
                {hien.map((c, i) => (
                  <td
                    key={c.id}
                    className={cn(
                      "sticky bottom-0 px-3 h-12 bg-amber-50 border-t-2 border-amber-300 font-bold text-slate-900 whitespace-nowrap",
                      c.kieu === "so" && "text-right tabular-nums",
                    )}
                  >
                    {c.cong ? formatNumber(tongCot(ds, c.lay)) : i === 0 ? "Tổng cộng" : null}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {coCong && (
        <p className="md:hidden px-4 py-3 border-t-2 border-amber-300 bg-amber-50 text-sm font-bold text-slate-900 tabular-nums">
          Tổng cộng: {hien.filter((c) => c.cong).map((c) => `${c.nhan} ${formatNumber(tongCot(ds, c.lay))}`).join(" · ")}
        </p>
      )}
      {ds.length > hanMuc && (
        <button type="button" onClick={onThem} className="w-full min-h-12 border-t border-slate-200 text-sm font-bold text-primary hover:bg-slate-50">
          Đang hiện {formatNumber(hanMuc)} / {formatNumber(ds.length)} dòng. Hiện thêm
        </button>
      )}
    </>
  );
}
