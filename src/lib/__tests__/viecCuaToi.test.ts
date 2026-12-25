/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** VIỆC CỦA TÔI: đúng việc cho đúng vai trò, đếm khớp màn duyệt, việc để lâu lên đầu; ô gõ số kiểu Việt Nam. */

import { doKhoeTon, hoaDonChoSo, phieuKyDuoc, phieuODang, soNgayCho, tabChinhCua, viecChoLam, type NguonViec } from "../viecCuaToi";
import { quyenCua } from "../quyen";
import { docSoGo, formatNumber } from "../utils";

let pass = 0;
let fail = 0;
const eq = (ten: string, a: unknown, b: unknown) => {
  const s = (x: unknown) => JSON.stringify(x);
  if (s(a) === s(b)) pass++;
  else {
    fail++;
    console.log(`SAI  ${ten}\n     thuc te: ${s(a)}\n     mong doi: ${s(b)}`);
  }
};

eq("so ngay cho", soNgayCho("2026-12-20T23:00:00", "2026-12-23"), 3);
eq("so ngay cho: tuong lai -> 0", soNgayCho("2026-12-25", "2026-12-23"), 0);
eq("so ngay cho: ngay la -> 0", soNgayCho("abc", "2026-12-23"), 0);
eq("so ngay cho: thieu ngay -> 0", soNgayCho(undefined, "2026-12-23"), 0);

const phieu = (code: string, status: string, date = "2026-12-20") => ({ id: code, code, date, status }) as any;
const nhap = (slipCode: string) => ({ id: "t" + slipCode, type: "IN", slipCode }) as any;
const slips = [phieu("A", "cho_ql_xuong"), phieu("B", "cho_ql_xuong"), phieu("C", "cho_kho_tong", "2026-12-23"), phieu("D", "tra_lai")];
const tx = [nhap("A"), nhap("C"), nhap("D")];
eq("phieu khong co dong hang thi khong dem", phieuODang(slips, tx, "cho_ql_xuong").map((s) => s.code), ["A"]);

const nguon = (vaiTro: string, them: Partial<NguonViec> = {}): NguonViec => ({
  homNay: "2026-12-23",
  vaiTro,
  uid: "toi",
  quyen: quyenCua(vaiTro as any),
  slips,
  transactions: tx,
  danhGia: [],
  kiemKeBon: [],
  kiemKeKeg: [],
  hoaDon: [],
  donDiDuong: [{ ngay: "2026-12-18" }, { ngay: "2026-12-22" }],
  chuyenChuaXuat: [{ ngay: "2026-12-21" }],
  soTaiKhoanChoDuyet: 1,
  ...them,
});
const ma = (v: string, them?: Partial<NguonViec>) => viecChoLam(nguon(v, them)).map((x) => x.ma);

eq("giam sat xuong thay phieu cho duyet", ma("QUAN_LY_XUONG").includes("duyet-xuong"), true);
eq("giam sat xuong khong thay viec hoa don", ma("QUAN_LY_XUONG").includes("chua-xuat-hd"), false);
eq("ke toan thay chuyen chua xuat", ma("KE_TOAN").includes("chua-xuat-hd"), true);
eq("ke toan khong duyet tai khoan", ma("KE_TOAN").includes("tai-khoan"), false);
eq("cho duyet: khong co viec nao", ma("PENDING"), []);
eq("DNC: khong bi giao viec ky", ma("DNC").some((x) => ["duyet-xuong", "nhan-kho", "di-duong"].includes(x)), false);
eq("admin: viec de lau dung truoc", (() => {
  const g = viecChoLam(nguon("OWNER")).map((x) => x.gap);
  return g.lastIndexOf(true) < g.indexOf(false);
})(), true);
eq("viec bang 0 thi khong hien", ma("OWNER", { soTaiKhoanChoDuyet: 0 }).includes("tai-khoan"), false);
eq("don di duong qua 3 ngay", viecChoLam(nguon("XUAT_KHO")).find((x) => x.ma === "di-duong")?.moTa.startsWith("1 đơn đã quá 3 ngày"), true);

const kyBoi = (o: any) => [{ ...phieu("C", "cho_kho_tong"), ...o }];
eq("phieu minh trinh: khong bao minh nhan hang", ma("SAN_XUAT", { slips: kyBoi({ creatorSig: { uid: "toi" } }) }).includes("nhan-kho"), false);
eq("phieu nguoi khac trinh: van bao nhan hang", ma("SAN_XUAT", { slips: kyBoi({ creatorSig: { uid: "khac" } }) }).includes("nhan-kho"), true);
eq("da duyet Rao 1 thi khong bao ky Rao 2", ma("OWNER", { slips: kyBoi({ managerSig: { uid: "toi" } }) }).includes("nhan-kho"), false);
eq("phieu minh trinh: khong bao minh duyet Rao 1", ma("OWNER", { slips: [{ ...phieu("A", "cho_ql_xuong"), creatorSig: { uid: "toi" } }] }).includes("duyet-xuong"), false);
eq("phieu cu khong co chu ky: van dem", phieuKyDuoc(kyBoi({}), "toi").length, 1);

const kk = (o: any) => ({ id: "k", location: "KHO_TONG", approvalStatus: "pending", shiftOrPeriod: "CHỐT THÁNG · 12", items: [], ...o });
eq("kiem ke chot thang cho ke toan ky", ma("KE_TOAN", { kiemKeKeg: [kk({})] }).includes("kk-kho"), true);
eq("kiem ke dot xuat khong co buoc ky", ma("KE_TOAN", { kiemKeKeg: [kk({ shiftOrPeriod: "ĐỘT XUẤT · 1" })] }).includes("kk-kho"), false);
eq("bien ban chinh minh dem thi khong giao cho minh ky", ma("KE_TOAN", { uid: "toi", kiemKeKeg: [kk({ nguoiLapSig: { uid: "toi" } })] }).includes("kk-kho"), false);

const hd = (id: string, ngayKetXuat: string, soHoaDon = "") => ({ id, ngayKetXuat, soHoaDon }) as any;
eq("hoa don cho so: bo to truoc khi app ghi so", hoaDonChoSo([hd("cu", "2026-09-01"), hd("co", "2026-10-01", "#1"), hd("moi", "2026-12-01")]).map((h) => h.id), ["moi"]);
eq("hoa don cho so: chua to nao co so", hoaDonChoSo([hd("cu", "2026-09-01")]), []);
eq("tab chinh chi lay tab duoc mo", tabChinhCua("OWNER", ["debt", "ql-xuong"]), ["ql-xuong", "debt"]);

const tonThu = (duong: number, am: number) => [...Array(duong).fill({ soLuong: 1 }), ...Array(am).fill({ soLuong: -1 })];
eq("do khoe: 1/200 ma am thi khong len 100%", doKhoeTon(tonThu(199, 1), 16), { tongMa: 200, maKhoe: 199, tyLe: 99, vachSang: 15 });
eq("do khoe: khong ma am", doKhoeTon(tonThu(2, 0), 16), { tongMa: 2, maKhoe: 2, tyLe: 100, vachSang: 16 });
eq("do khoe: chua co ma nao", doKhoeTon([], 16), { tongMa: 0, maKhoe: 0, tyLe: 0, vachSang: 0 });

eq("go 12,5", docSoGo("12,5"), 12.5);
eq("go 12.5", docSoGo("12.5"), 12.5);
eq("go do 12,", docSoGo("12,"), 12);
eq("o trong", docSoGo(" "), 0);
eq("chu -> khong nhan", docSoGo("12a"), null);
eq("so am -> khong nhan", docSoGo("-5"), null);
eq("hai dau -> khong nhan", docSoGo("1.234,5"), null);
eq("khong hien -0", formatNumber(-0), "0");
eq("am rat nho khong hien -0", formatNumber(-0.00000001), "0");

console.log(`\n${pass} DUNG / ${fail} SAI`);
process.exit(fail > 0 ? 1 : 0);
