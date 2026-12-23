/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Keg thiếu theo lô: chỉ đúng lô, đúng số lít, không nhận nhầm đơn giao. */

import { loBiaKeg, tachKeg, tongKeg, TT_LO } from "../kegLo";
import { LIT_KEG_CHUAN, soKegLamTronLen } from "../loBia";
import type { Partner, Product, Transaction } from "../../types";

let sai = 0;
let so = 0;
const eq = (ten: string, duoc: unknown, mong: unknown) => {
  so++;
  if (JSON.stringify(duoc) !== JSON.stringify(mong)) {
    sai++;
    console.error(`✗ ${ten}\n   được: ${JSON.stringify(duoc)}\n   mong: ${JSON.stringify(mong)}`);
  }
};

eq("chẵn keg", tachKeg(1236), { day: 60, litThieu: 0 });
eq("keg cuối thiếu", tachKeg(2057.2), { day: 99, litThieu: 17.8 });
eq("dưới một keg", tachKeg(9.5), { day: 0, litThieu: 9.5 });
eq("không có bia", tachKeg(0), { day: 0, litThieu: 0 });
eq(
  "đầy + thiếu luôn bằng tổng keg làm tròn lên",
  Array.from({ length: 30000 }, (_, i) => i / 10).filter((l) => tongKeg(tachKeg(l)) !== soKegLamTronLen(l, LIT_KEG_CHUAN)),
  [],
);

const sp = [
  { id: "k", name: "Bia A", category: "Lít", unit: "Lít" },
  { id: "k2", name: "Bia B", category: "Lít", unit: "Lít" },
  { id: "l", name: "Bia lon", category: "Lon", unit: "Lon" },
] as unknown as Product[];
let n = 0;
const gd = (o: Partial<Transaction>) =>
  ({ id: `t${n++}`, productId: "k", type: "IN", date: "2026-12-10T08:00:00", partnerId: "SKB-BNC", partnerName: "SKB-BNC", quantity: 0, ...o }) as Transaction;
const xuat = (o: Partial<Transaction>) => gd({ type: "OUT", partnerId: "FV", partnerName: "FV", date: "2026-12-12T08:00:00", ...o });
const chay = (ds: Transaction[]) => loBiaKeg(ds, sp, [] as Partner[], "2026-12-24");
const nhap = gd({ batchNumber: "L1", quantity: 59.0, slipCode: "PN-1" }); // 2 keg đầy + 17,8 L

const [a] = chay([nhap]);
eq("lô ra đủ lít, keg, keg thiếu", [a.lit, a.keg, a.kegThieu, a.litThieu, a.soNgay, a.trangThai], [59, 3, 1, 17.8, 14, TT_LO.thieu]);
eq("đơn trùng đúng số lít lẻ", chay([nhap, xuat({ quantity: 162.0 })])[0].trangThai, TT_LO.daGiao);
eq("lít lẻ khác thì chưa giao", chay([nhap, xuat({ quantity: 161.0 })])[0].trangThai, TT_LO.thieu);
eq("loại bia khác không tính", chay([nhap, xuat({ quantity: 162.0, productId: "k2" })])[0].trangThai, TT_LO.thieu);
eq("giao trước khi nhập không tính", chay([nhap, xuat({ quantity: 162.0, date: "2026-12-09T08:00:00" })])[0].trangThai, TT_LO.thieu);
eq("quá xa ngày nhập không tính", chay([nhap, xuat({ quantity: 162.0, date: "2027-01-20T08:00:00" })])[0].trangThai, TT_LO.thieu);
eq("nơi ghi 20 L một keg không tính", chay([nhap, xuat({ quantity: 162.0, partnerId: "AC0999", partnerName: "Nhà hàng X" })])[0].trangThai, TT_LO.thieu);
eq(
  "một đơn chỉ nhận cho một keg thiếu",
  chay([nhap, gd({ batchNumber: "L2", quantity: 59.0, date: "2026-12-11T08:00:00" }), xuat({ quantity: 162.0 })]).map((r) => r.trangThai),
  [TT_LO.daGiao, TT_LO.thieu],
);
const hai = chay([nhap, gd({ batchNumber: "L1", quantity: 30, date: "2026-12-11T08:00:00" })]);
eq("cùng lô nhập hai lần: hai keg thiếu, không gộp", [hai.length, hai[0].keg, hai[0].kegThieu, hai[0].litThieu], [1, 5, 2, 27.2]);
eq("lô chẵn keg", chay([gd({ batchNumber: "L3", quantity: 206 })])[0].trangThai, TT_LO.du);
eq("bia lon không vào bảng keg", chay([gd({ productId: "l", quantity: 25 })]).length, 0);
eq("trùng mã lô khác loại bia là hai lô", chay([nhap, gd({ productId: "k2", batchNumber: "L1", quantity: 20.6 })]).length, 2);

console.log(sai ? `✗ kegLo: ${sai}/${so} sai` : `✓ kegLo: ${so} ca đúng`);
if (sai) process.exit(1);
