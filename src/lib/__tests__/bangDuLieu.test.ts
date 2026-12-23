/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Bảng dữ liệu: màn hình hiện bao nhiêu thì tệp Excel đúng bấy nhiêu. */

import { bangXuat, gomTheo, khoangKy, locDong, locThang, luaChon, sapDong, tongCot, type Cot, type NguonLoc, type TieuChi } from "../bangDuLieu";
import { taoSheetDep, XLSXDep } from "../excelDep";
import { dongGiaoBia, nguoiDuyet, trangThaiKiemKe, trangThaiPhieu, TT_KIEM_KE, TT_PHIEU } from "../soLieuXuong";
import type { Product, Transaction } from "../../types";

let sai = 0;
let so = 0;
const eq = (ten: string, duoc: unknown, mong: unknown) => {
  so++;
  if (JSON.stringify(duoc) !== JSON.stringify(mong)) {
    sai++;
    console.error(`✗ ${ten}\n   được: ${JSON.stringify(duoc)}\n   mong: ${JSON.stringify(mong)}`);
  }
};

interface D {
  ngay: string;
  bia: string;
  tt: string;
  lit: number | null;
}
const ds: D[] = [
  { ngay: "2026-11-30", bia: "Bia Wings Dark Lager", tt: "xong", lit: 0.1 },
  { ngay: "2026-12-01", bia: "Bia Đặc Biệt", tt: "cho", lit: 0.2 },
  { ngay: "2026-12-31T08:00:00", bia: "Bia Wings Dark Lager", tt: "cho", lit: 412 },
  { ngay: "2027-01-01", bia: "Bia 10", tt: "xong", lit: null },
  { ngay: "2026-12-05", bia: "Bia 2", tt: "xong", lit: 20.6 },
];
const nguon: NguonLoc<D> = {
  ngay: (r) => r.ngay,
  nhom: [
    { id: "bia", nhan: "Loại bia", lay: (r) => r.bia },
    { id: "tt", nhan: "Trạng thái", lay: (r) => r.tt },
  ],
  chuTim: (r) => r.bia,
};
const cot: Cot<D>[] = [
  { id: "ngay", nhan: "Ngày", kieu: "ngay", lay: (r) => r.ngay },
  { id: "bia", nhan: "Loại bia", lay: (r) => r.bia },
  { id: "lit", nhan: "Lít", kieu: "so", cong: true, lay: (r) => r.lit },
];
const tc = (x: Partial<TieuChi> = {}): TieuChi => ({ tu: "", den: "", tim: "", chon: {}, ...x });

// Lọc
eq("không lọc thì đủ dòng", locDong(ds, tc(), nguon).length, 5);
eq("ngày cuối kỳ có giờ vẫn tính", locDong(ds, tc({ tu: "2026-12-01", den: "2026-12-31" }), nguon).length, 3);
eq("tìm không dấu, có chữ đ", locDong(ds, tc({ tim: "dac biet" }), nguon).length, 1);
eq("nhiều từ rời nhau", locDong(ds, tc({ tim: "lager wings" }), nguon).length, 2);
eq("hai nhóm lọc cùng lúc", locDong(ds, tc({ chon: { bia: ["Bia Wings Dark Lager"], tt: ["cho"] } }), nguon).length, 1);
eq("nhóm để rỗng là lấy hết", locDong(ds, tc({ chon: { bia: [] } }), nguon).length, 5);

// Đếm lựa chọn: theo bộ lọc khác, không theo chính nó
eq(
  "đếm theo bộ lọc khác",
  luaChon(ds, tc({ chon: { bia: ["Bia 2"], tt: ["xong"] } }), nguon, "bia"),
  [
    { gt: "Bia 2", so: 1 },
    { gt: "Bia 10", so: 1 },
    { gt: "Bia Wings Dark Lager", so: 1 },
  ],
);
eq("lựa chọn đang bật mà hết dòng vẫn còn để bỏ", luaChon(ds, tc({ tim: "wings", chon: { bia: ["Bia 2"] } }), nguon, "bia").find((x) => x.gt === "Bia 2")?.so, 0);

// Xếp: ô trống luôn cuối
eq("tăng dần, trống cuối", sapDong(ds, cot, { cot: "lit", giam: false }).map((r) => r.lit), [0.1, 0.2, 20.6, 412, null]);
eq("giảm dần, trống vẫn cuối", sapDong(ds, cot, { cot: "lit", giam: true }).map((r) => r.lit), [412, 20.6, 0.2, 0.1, null]);
eq("cột lạ thì giữ thứ tự", sapDong(ds, cot, { cot: "xxx", giam: true }).length, 5);

// Cộng, gom
eq("cộng không lệch dấu phẩy động", tongCot(ds.slice(0, 2), (r) => r.lit), 0.3);
const nhom = gomTheo(ds, (r) => r.bia);
eq("tổng các nhóm = tổng cả bảng", tongCot(nhom, (g) => tongCot(g.ds, (r) => r.lit)), tongCot(ds, (r) => r.lit));

// Kỳ
eq("tháng này", khoangKy("thang-nay", "2026-12-23"), { tu: "2026-12-01", den: "2026-12-31" });
eq("tháng trước qua năm", khoangKy("thang-truoc", "2027-01-05"), { tu: "2026-12-01", den: "2026-12-31" });
eq("tháng hai năm nhuận", khoangKy("thang-nay", "2028-02-10").den, "2028-02-29");

// Tệp Excel thật: ghi ra, đọc lại
const loc = locDong(ds, tc({ tu: "2026-12-01", den: "2026-12-31" }), nguon);
const wb = XLSXDep.utils.book_new();
XLSXDep.utils.book_append_sheet(wb, taoSheetDep(bangXuat(loc, cot, ["TIÊU ĐỀ", "kỳ"])), "SoLieu");
const doc = XLSXDep.read(XLSXDep.write(wb, { type: "buffer", bookType: "xlsx" }), { type: "buffer" });
const hang = XLSXDep.utils.sheet_to_json<unknown[]>(doc.Sheets.SoLieu, { header: 1, blankrows: false });
eq("tiêu đề + đầu cột + dòng + tổng", hang.length, 2 + 1 + loc.length + 1);
eq("ngày dạng Việt Nam", hang[3][0], "01/12/2026");
eq("dòng tổng trong tệp = tổng trên màn", hang[hang.length - 1][2], tongCot(loc, (r) => r.lit));
eq("không có dòng thì không có tổng", bangXuat([], cot, []).dongTong, undefined);

// Dòng giao bia
const sp = [
  { id: "k", name: "Bia keg", category: "Lít", unit: "Lít", capacityPerUnit: 1000, materialCode: "1" },
  { id: "l", name: "Bia lon", category: "Lon", unit: "Lon", capacityPerUnit: 330, materialCode: "2" },
] as unknown as Product[];
const gd = (id: string, productId: string, quantity: number) => ({ id, productId, quantity, date: "2026-12-05T08:00:00", productName: "x" }) as unknown as Transaction;
const g = dongGiaoBia([{ code: "PN-1", txs: [gd("a", "k", 41.2), gd("b", "k", 41.3), gd("c", "l", 25)] }], sp, new Set(["PN-1"]), () => 2);
eq("keg chẵn không làm tròn dư", g[0].keg, 2);
eq("keg lẻ làm tròn lên", g[1].keg, 3);
eq("bia lon tính thùng, không tính keg", [g[2].keg, g[2].thung, g[2].lit], [null, 2, 8.25]);
eq("mặt hàng keg không có thùng", g[0].thung, null);

const haiLo = dongGiaoBia([{ code: "PN-2", txs: [gd("a", "k", 30), gd("b", "k", 30)] }], sp, new Set(), () => 0);
eq("cùng bia hai lô: mỗi lô có keg riêng", haiLo.map((r) => [r.keg, r.litThieu]), [[2, 9.4], [2, 9.4]]);

// Mở nhóm tháng không được nới khoảng ngày đang chọn
eq("tháng nằm trong khoảng đang chọn", locThang(tc({ tu: "2026-12-10", den: "2026-12-20" }), "2026-12"), tc({ tu: "2026-12-10", den: "2026-12-20" }));
eq("chưa chọn ngày thì lấy cả tháng", locThang(tc({}), "2026-11"), tc({ tu: "2026-11-01", den: "2026-11-30" }));

// Người trả lại không phải người duyệt
eq("trả lại không có người duyệt", nguoiDuyet({ approvalStatus: "returned", approvedBy: "A" }), "");
eq("đã duyệt", nguoiDuyet({ approvalStatus: "approved", approvedBy: "A" }), "A");

// Trạng thái
const slip = (status: string) => ({ code: "P", slip: { status } as never, txs: [] });
eq("đã vào tồn thắng mọi trạng thái phiếu", trangThaiPhieu(slip("cho_kho_tong"), new Set(["P"])), TT_PHIEU.vaoKho);
eq("chờ xưởng", trangThaiPhieu(slip("cho_ql_xuong"), new Set()), TT_PHIEU.choXuong);
eq("phiếu cũ", trangThaiPhieu(slip("printed"), new Set()), TT_PHIEU.choKy);
eq("duyệt nhưng bị thay", trangThaiKiemKe({ id: "1", approvalStatus: "approved" }, false), TT_KIEM_KE.thay);
eq("bản chốt", trangThaiKiemKe({ id: "1", approvalStatus: "approved" }, true), TT_KIEM_KE.chot);
eq("chưa duyệt", trangThaiKiemKe({ id: "1" }, false), TT_KIEM_KE.cho);

console.log(sai ? `✗ bangDuLieu: ${sai}/${so} sai` : `✓ bangDuLieu: ${so} ca đúng`);
if (sai) process.exit(1);
