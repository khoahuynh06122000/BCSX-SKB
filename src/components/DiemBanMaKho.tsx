/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * ĐIỂM BÁN NỘI BỘ BNC & MÃ KHO NHẬN HÀNG (Plant – SLoc).
 *
 * Mở quán mới hay bộ phận đổi mã kho thì trước đây phải sửa code
 * (`KHO_DIEM_BAN`). Nay admin / kế toán thêm điểm bán, gắn Plant – SLoc ngay
 * trên app; mã khai trên đơn vị thắng bảng gốc (`khoCuaDiem`).
 *
 * Người khác chỉ xem. Luật Firestore cũng chặn: chỉ admin / kế toán được tạo
 * đơn vị `AD0103-*` hay đổi `plant`, `slog`, `vietDC`.
 */

import { useMemo, useState } from "react";
import { Plus, Pencil, Warehouse } from "lucide-react";
import type { Partner } from "../types";
import { KHO_DIEM_BAN, khoTuDoiTac } from "../lib/dieuChuyen";
import { nhomCuaBoPhan, TIEN_TO_BNC } from "../lib/nhomBNC";
import { cn } from "../lib/utils";

interface Props {
  /** Danh mục đơn vị đã gộp (code + Firestore). */
  partners: Partner[];
  coQuyen: boolean;
  onLuu: (p: Partner, moi: boolean) => Promise<void>;
}

interface Form {
  /** Có = đang sửa điểm này; trống = thêm mới. */
  id: string;
  ma: string;
  ten: string;
  plant: string;
  slog: string;
  viet: string;
}

const RONG: Form = { id: "", ma: "", ten: "", plant: "", slog: "", viet: "" };
const tenGon = (ten: string) => ten.replace(/^BNC\s*·\s*/i, "").trim();
const boDau = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");

/** Kiểm form; trả câu lỗi hoặc "" nếu hợp lệ. Tách riêng để test được. */
export function kiemDiemBan(f: Form, ds: Partner[]): string {
  const id = f.id || TIEN_TO_BNC + f.ma.trim().toUpperCase();
  if (!f.ten.trim()) return "Nhập tên điểm bán.";
  if (!f.id && !/^[A-Z0-9]{2,12}$/.test(f.ma.trim().toUpperCase()))
    return "Mã điểm: 2–12 chữ cái không dấu hoặc số, ví dụ SKYBAR.";
  if (!f.id && ds.some((p) => p.id === id)) return `Đã có điểm mã ${id}.`;
  const ten = boDau(tenGon(f.ten)).toLowerCase();
  const trungTen = ds.find((p) => p.id !== id && boDau(tenGon(p.name)).toLowerCase() === ten);
  if (trungTen) return `Trùng tên với "${trungTen.name}".`;
  if (!/^\d{4}$/.test(f.plant.trim()) || !/^\d{4}$/.test(f.slog.trim()))
    return "Plant và SLoc đều là 4 chữ số (ví dụ 1048 – 2025).";
  const trungKho = ds.find((p) => {
    if (p.id === id) return false;
    const k = khoTuDoiTac(p) ?? KHO_DIEM_BAN[p.id];
    return k && k.plant === f.plant.trim() && k.slog === f.slog.trim();
  });
  if (trungKho)
    return `Plant ${f.plant} – SLoc ${f.slog} đang là kho của "${trungKho.name}". Mỗi điểm một kho — gắn trùng là chuyển bia vào kho quán khác.`;
  return "";
}

export default function DiemBanMaKho({ partners, coQuyen, onLuu }: Props) {
  const [mo, setMo] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [dangLuu, setDangLuu] = useState(false);

  const ds = useMemo(
    () =>
      partners
        .filter((p) => nhomCuaBoPhan(p.id) === "NB")
        .map((p) => {
          const khai = khoTuDoiTac(p);
          const goc = KHO_DIEM_BAN[p.id];
          return { p, kho: khai ?? goc ?? null, nguon: khai ? "khai" : goc ? "goc" : "" };
        })
        .sort((a, b) => Number(!!a.kho) - Number(!!b.kho) || a.p.name.localeCompare(b.p.name, "vi")),
    [partners],
  );
  const soThieu = ds.filter((d) => !d.kho).length;
  const loi = form ? kiemDiemBan(form, partners.filter((p) => p.id.startsWith(TIEN_TO_BNC))) : "";

  const luu = async () => {
    if (!form || loi) return;
    const moi = !form.id;
    const id = form.id || TIEN_TO_BNC + form.ma.trim().toUpperCase();
    const cu = partners.find((p) => p.id === id);
    const p: Partner = {
      ...(cu ?? { id, sapCode: "AD0103", type: "AGENT" as const }),
      id,
      // Sửa điểm có sẵn: chỉ đổi mã kho, giữ tên theo danh mục.
      name: cu && form.id ? cu.name : `BNC · ${tenGon(form.ten)}`,
      plant: form.plant.trim(),
      slog: form.slog.trim(),
      vietDC: form.viet.trim() || tenGon(form.ten).toUpperCase(),
    };
    setDangLuu(true);
    try {
      await onLuu(p, moi);
      setForm(null);
    } catch (e) {
      alert(`Không lưu được: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setDangLuu(false);
    }
  };

  const o = (truong: keyof Form, nhan: string, goiY: string, rong = "w-28") =>
    form && (
      <label className="flex flex-col gap-1">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{nhan}</span>
        <input
          value={form[truong]}
          onChange={(e) => setForm({ ...form, [truong]: e.target.value })}
          placeholder={goiY}
          className={cn(rong, "px-2.5 py-2 rounded-lg border border-slate-200 text-[13px] font-bold outline-none focus:border-primary")}
        />
      </label>
    );

  return (
    <div className="rounded-2xl border border-slate-200">
      <button
        onClick={() => setMo(!mo)}
        className="w-full px-4 py-3 flex items-center gap-2 text-left"
      >
        <Warehouse className="w-4 h-4 text-slate-500" />
        <span className="text-[13px] font-black text-slate-800">
          Điểm bán Nội bộ & mã kho (Plant – SLoc)
        </span>
        <span className="text-[12px] font-bold text-slate-400">
          · {ds.length} điểm{soThieu ? ` · ${soThieu} chưa có mã kho` : ""}
        </span>
        <span className="ml-auto text-[11px] font-black text-primary">{mo ? "Thu gọn" : "Xem"}</span>
      </button>

      {mo && (
        <div className="border-t border-slate-200 p-3 space-y-3">
          {coQuyen && !form && (
            <button
              onClick={() => setForm({ ...RONG })}
              className="px-3.5 py-2.5 rounded-lg bg-slate-900 text-white text-[11px] font-black uppercase tracking-widest flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm điểm bán mới
            </button>
          )}

          {form && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <p className="text-[12px] font-black text-slate-700">
                {form.id ? `Gắn / sửa mã kho · ${form.id}` : "Thêm điểm bán Nội bộ mới (mã SAP AD0103)"}
              </p>
              <div className="flex flex-wrap gap-2 items-end">
                {!form.id && o("ma", "Mã điểm", "SKYBAR")}
                {!form.id && o("ten", "Tên điểm bán", "Sky Bar", "w-48")}
                {o("plant", "Plant", "1048", "w-20")}
                {o("slog", "SLoc", "2025", "w-20")}
                {o("viet", "Chữ trên tiêu đề ĐC", "SKY BAR", "w-36")}
              </div>
              {loi && <p className="text-[12px] font-bold text-rose-600">{loi}</p>}
              <div className="flex gap-2">
                <button
                  onClick={luu}
                  disabled={!!loi || dangLuu}
                  className="px-3.5 py-2 rounded-lg bg-primary text-white text-[11px] font-black uppercase tracking-widest disabled:opacity-40"
                >
                  {dangLuu ? "Đang lưu..." : "Lưu"}
                </button>
                <button
                  onClick={() => setForm(null)}
                  className="px-3.5 py-2 rounded-lg text-[11px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-100"
                >
                  Huỷ
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <th className="px-2 py-1.5">Điểm bán</th>
                  <th className="px-2 py-1.5">Mã</th>
                  <th className="px-2 py-1.5">Plant</th>
                  <th className="px-2 py-1.5">SLoc</th>
                  <th className="px-2 py-1.5">Tiêu đề ĐC</th>
                  <th className="px-2 py-1.5">Nguồn</th>
                  {coQuyen && <th />}
                </tr>
              </thead>
              <tbody>
                {ds.map(({ p, kho, nguon }) => (
                  <tr key={p.id} className={cn("border-t border-slate-100", !kho && "bg-amber-50")}>
                    <td className="px-2 py-1.5 font-bold text-slate-800">{tenGon(p.name)}</td>
                    <td className="px-2 py-1.5 font-mono text-slate-500">{p.id}</td>
                    <td className="px-2 py-1.5 font-mono font-bold">{kho?.plant || "—"}</td>
                    <td className="px-2 py-1.5 font-mono font-bold">{kho?.slog || "—"}</td>
                    <td className="px-2 py-1.5 text-slate-600">{kho?.viet || ""}</td>
                    <td className="px-2 py-1.5 text-slate-400">
                      {nguon === "khai" ? "Khai trên app" : nguon === "goc" ? "Bảng gốc" : (
                        <span className="text-amber-700 font-bold">Chưa có mã kho</span>
                      )}
                    </td>
                    {coQuyen && (
                      <td className="px-2 py-1.5 text-right">
                        <button
                          onClick={() =>
                            setForm({
                              id: p.id,
                              ma: "",
                              ten: tenGon(p.name),
                              plant: kho?.plant || "",
                              slog: kho?.slog || "",
                              viet: kho?.viet || "",
                            })
                          }
                          className="px-2 py-1 rounded-md text-[11px] font-black text-primary hover:bg-primary/10 inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3 h-3" /> {kho ? "Sửa" : "Gắn mã kho"}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
