/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * KHỚP MẶT HÀNG — mang sang từ phép kiểm của bộ đối soát doanh thu cũ.
 *
 * Phép kiểm đắt nhất: KHÔNG khớp mờ — tên bia hơi không được ăn vào tên bia
 * lon có cùng phần đầu.
 */

import type { Product } from "../../types";
import { chuanTen } from "../ghiChu";
import { normalizeDiemBan } from "../diemBan";
import { khopMatHang, normalizeKey } from "../khopMatHang";
import { parseTkhoXuat } from "../tkhoXuat";
import { INITIAL_PRODUCTS } from "../../constants";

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

const P = (o: Partial<Product>): Product =>
  ({
    id: "x",
    name: "",
    materialCode: "",
    category: "Lít",
    unit: "Lít",
    price: 0,
    conversionFactor: 1,
    capacityPerUnit: 1000,
    ...o,
  }) as Product;

const products: Product[] = [
  P({ id: "hoi", name: "Bia Golden Bridge Helles Lager", materialCode: "10168107" }),
  P({ id: "lon", name: "Bia Wings Dark Lager 330ml", materialCode: "10168111", category: "Lon", unit: "Lon", capacityPerUnit: 330 }),
  P({ id: "dac", name: "Bia Đặc Biệt" }),
];

eq("bo dau + hoa thuong", normalizeKey(" Bia HƠI Đặc Biệt "), "biahoidacbiet");
eq("chu Đ hoa cung thanh d", normalizeKey("ĐÔNG DU"), "dongdu");
eq("rong", normalizeKey(undefined), "");

eq(
  "khop bang ma vat tu du ten khac",
  khopMatHang(products, { materialCode: "10168111", productName: "TEN GHI SAI HOAN TOAN" })?.id,
  "lon",
);
eq("khop bang ten khi khong co ma", khopMatHang(products, { productName: "bia   golden bridge helles lager" })?.id, "hoi");
eq("khop ten co chu đ", khopMatHang(products, { productName: "bia dac biet" })?.id, "dac");
eq(
  "KHONG khop mo: ten bia hoi khong an vao ten bia lon",
  khopMatHang(products, { productName: "Bia Wings Dark Lager" }),
  undefined,
);
eq("ma la va ten rong thi khong khop", khopMatHang(products, { materialCode: "99999999" }), undefined);

/*
 * MOT HAM CHUAN HOA CHO CA APP. `chuanTen` va `normalizeDiemBan` (khoa tai
 * lieu bang diem_ban tren Firestore!) phai ra Y HET normalizeKey — lech mot ky
 * tu la diem ban da gan tu truoc khong con tim thay.
 */
for (const mau of ["BNC · 1901", "Cầu Vàng", "ĐẶC BIỆT  Bia", "Nhà hàng Ẩm Thực Á–Âu", "  ", "KAVKAZ (Ga 3)"]) {
  eq(`chuanTen trung normalizeKey: ${mau}`, chuanTen(mau), normalizeKey(mau));
  eq(`normalizeDiemBan trung normalizeKey: ${mau}`, normalizeDiemBan(mau), normalizeKey(mau));
}

/* Mặt hàng đổi từ mã tạm sang mã SAP: tệp ghi mã nào cũng ra đúng một mặt hàng (29/12/2026) */
{
  const marzen = INITIAL_PRODUCTS.find((p) => p.id === "p19")!;
  eq("Marzen mang ma SAP", marzen.materialCode, "10280940");
  eq("ma SAP", khopMatHang(INITIAL_PRODUCTS, { materialCode: "10280940" })?.id, "p19");
  eq("ma tam cu", khopMatHang(INITIAL_PRODUCTS, { materialCode: "101" })?.id, "p19");
  eq("tep chi co ten cu", khopMatHang(INITIAL_PRODUCTS, { productName: "Bia Light Marzen Lager 20lit/bom" })?.id, "p19");
  eq("ten moi", khopMatHang(INITIAL_PRODUCTS, { productName: marzen.name })?.id, "p19");
  eq("moi mat hang tu khop ten minh", INITIAL_PRODUCTS.map((p) => khopMatHang(INITIAL_PRODUCTS, { productName: p.name })?.id), INITIAL_PRODUCTS.map((p) => p.id));
  eq("ma dang dung thang ma cu", khopMatHang([P({ id: "a", materialCode: "1", maCu: ["2"] }), P({ id: "b", materialCode: "2" })], { materialCode: "2" })?.id, "b");
  const tep = (ma: unknown) => parseTkhoXuat(
    [["MÃ HÀNG", "TÊN HÀNG", "Ngày", "26.12.26", "27.12.26"], [null, null, "Điểm bán", "NH 1901", "NH 1901"], [ma, "Marzen", "lít", 41.2, 20.6]],
    "Sheet1", INITIAL_PRODUCTS,
  ).drafts;
  eq("tep xuat kho ma cu va ma moi doc ra y het", tep(101), tep("10280940"));
  eq("doc du hai dong", tep(10280940).map((d) => [d.productId, d.quantity]), [["p19", 41.2], ["p19", 20.6]]);
}

console.log(`\n${pass} DUNG / ${fail} SAI`);
process.exit(fail > 0 ? 1 : 0);
