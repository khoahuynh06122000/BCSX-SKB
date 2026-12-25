/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * BỘ ĐO LƯỢT GỌI FIREBASE.
 *
 * Phép kiểm đắt nhất là cách tính một lần đồng bộ bảng: tính thừa thì
 * bộ đo báo động giả, tính thiếu thì đúng ngày sập nó vẫn xanh.
 */

import {
  BoDem,
  cacNgayGanNhat,
  duBaoCuoiNgay,
  khoaNguoi,
  mucDo,
  ngayHanMuc,
  phutDaQua,
  donViDoc,
  NGAT_LAU_MS,
  SoNghe,
  tenBang,
  xepBang,
  xepNguoi,
} from "../doLuong";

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

// ================================================ don vi doc, so nghe bang

eq("bang rong van tinh 1", donViDoc(0), 1);
eq("danh ba 202 khoi JSON ~ 228-233 don vi Google", donViDoc(202.4 * 4096), 233);

const PHUT = 60_000;
/** Mot may: `may` la localStorage, song qua ca lan tat app. */
const moMay = (may: { m: Record<string, number> }) => {
  const ra: number[] = [];
  const so = new SoNghe((n) => void ra.push(n), { doc: () => may.m, ghi: (m) => void (may.m = m) });
  return { so, ra };
};
const KB400 = { soByte: () => 400_000 }; // = 113 don vi
const dem0 = { tuDem: true, dangGhi: false, soDoi: 1900, ...KB400 };
const chu = (soDoi: number, dangGhi = false) => ({ tuDem: false, dangGhi, soDoi, ...KB400 });

{
  const may = { m: {} };
  const a = moMay(may);
  const n = a.so.mo("transactions");
  n.nhan(chu(1900), 0);
  eq("may chua co dem: tinh ca bang theo dung luong, khong theo dong", a.ra, [113]);
  n.nhan(chu(2), PHUT);
  n.nhan(chu(1, true), PHUT);
  n.nhan(chu(0), PHUT);
  eq("dang mo: chi tinh dong doi, bo tieng vong cua lenh ghi", a.ra, [113, 2]);
  a.so.nhip(PHUT);
  n.dong(10 * PHUT);

  // Tat app, mo lai sau 5 phut: dem truoc, roi may chu bao du, KHONG dong nao doi.
  const b = moMay(may);
  const n2 = b.so.mo("transactions");
  n2.nhan(dem0, 15 * PHUT);
  eq("lay tu dem: chua tinh", b.ra, []);
  n2.nhan(chu(0), 15 * PHUT);
  eq("mo lai trong 30 phut: it nhat 1", b.ra, [1]);
  n2.dong(16 * PHUT);

  // Loi cu: mo lai sau 2 gio, khong dong nao doi thi app dem 0 trong khi Google tinh ca bang.
  const c = moMay(may);
  const n3 = c.so.mo("transactions");
  n3.nhan(dem0, 136 * PHUT);
  n3.nhan(chu(0), 136 * PHUT);
  eq("mo lai sau 2 gio, khong gi doi: van tinh ca bang", c.ra, [113]);
}
{
  const a = moMay({ m: {} });
  const n = a.so.mo("slips");
  n.nhan(chu(5), 0);
  n.nhan({ ...dem0, soDoi: 0 }, PHUT); // rot mang
  n.nhan({ ...dem0, soDoi: 3 }, 2 * PHUT); // noi lai: dong ve truoc
  n.nhan(chu(0), 2 * PHUT); // roi moi bao du
  eq("rot mang ngan: chi tinh dong doi luc noi lai", a.ra, [113, 3]);
}
{
  const a = moMay({ m: {} });
  const n = a.so.mo("slips");
  n.nhan(chu(5), 0);
  for (let i = 0; i <= 60; i++) a.so.nhip(i * PHUT);
  eq("mo app ca gio: khong tinh them", a.ra, [113]);
  a.so.nhip(60 * PHUT + NGAT_LAU_MS + 1);
  eq("may ngu qua 30 phut roi day: tinh lai ca bang", a.ra, [113, 113]);
  n.nhan({ ...dem0, soDoi: 0 }, 91 * PHUT);
  n.nhan(chu(0), 91 * PHUT);
  eq("ngu day xong dong bo lai: khong tinh trung ca bang", a.ra, [113, 113, 1]);
  n.dong(92 * PHUT);
  a.so.nhip(200 * PHUT);
  eq("da thoi nghe thi khong tinh nua", a.ra.length, 3);
}

// ================================================================ bo dem

{
  const b = new BoDem();
  b.them("doc", 3000);
  b.them("ghi", 5);
  b.them("doc", 2);
  b.them("xoa", -4); // so am bi bo
  b.them("ghi", Number.NaN);
  eq("lay phan cho gui", b.layVaXoa(), { doc: 3002, ghi: 5, xoa: 0 });
  eq("lay xong thi ve 0", b.layVaXoa(), { doc: 0, ghi: 0, xoa: 0 });
  eq("tong phien van giu de bay man hinh", b.tongPhien, { doc: 3002, ghi: 5, xoa: 0 });
  // Gui hong thi tra lai, lan sau gui tiep — khong mat so.
  b.them("doc", 10);
  const lay = b.layVaXoa();
  b.traLai(lay);
  eq("xem phan chua gui khong lam mat no", b.chuaGui.doc, 10);
  eq("gui hong tra lai khong mat so", b.layVaXoa(), { doc: 10, ghi: 0, xoa: 0 });
}

// ========================================================= ngay han muc

/*
 * Han muc Firestore dat lai luc nua dem gio Los Angeles. 14/10/2026 la gio
 * mua he (PDT, UTC-7): 06:59 UTC van la ngay 13 o LA, 07:00 UTC sang ngay 14.
 */
eq("06:59 UTC van la ngay hom truoc o LA", ngayHanMuc(new Date("2026-10-14T06:59:00Z")), "2026-10-13");
eq("07:00 UTC sang ngay moi o LA", ngayHanMuc(new Date("2026-10-14T07:00:00Z")), "2026-10-14");
// Gio mua dong (PST, UTC-8) — thang 12.
eq("mua dong: 07:59 UTC van ngay cu", ngayHanMuc(new Date("2026-12-10T07:59:00Z")), "2026-12-09");
eq("mua dong: 08:00 UTC sang ngay moi", ngayHanMuc(new Date("2026-12-10T08:00:00Z")), "2026-12-10");
eq("phut da qua trong ngay", phutDaQua(new Date("2026-10-14T09:30:00Z")), 150);
eq(
  "bay ngay gan nhat, moi nhat truoc, khong trung",
  cacNgayGanNhat(3, new Date("2026-10-14T12:00:00Z")),
  ["2026-10-14", "2026-10-13", "2026-10-12"],
);

// ============================================================ muc do, du bao

eq("duoi 50% an toan", mucDo(24_999, 50_000), "an-toan");
eq("50% la chu y", mucDo(25_000, 50_000), "chu-y");
eq("80% la nguy", mucDo(40_000, 50_000), "nguy");
eq("moc 0 khong vo", mucDo(10, 0), "an-toan");
eq("du bao theo nhip: nua ngay 20k -> ca ngay 40k", duBaoCuoiNgay(20_000, 720), 40_000);
eq("2 tieng dau ngay han muc: chua du bao", duBaoCuoiNgay(5178, 120), null);
eq("du 6 tieng thi du bao", duBaoCuoiNgay(5000, 360), 20_000);

// ============================================================== nguoi goi

eq("khoa nguoi bo dau cham", khoaNguoi("Khoa.Huynh.06.12.2000@gmail.com"), "khoa_huynh_06_12_2000_gmail_com");
eq("email rong", khoaNguoi(""), "khong_ro");
eq(
  "xep nguoi theo luot doc",
  xepNguoi({ a: { doc: 10, ghi: 1 }, b: { doc: 900 }, c: {} }).map((x) => x.khoa),
  ["b", "a", "c"],
);
eq("truong thieu thanh 0", xepNguoi({ c: {} })[0].so, { doc: 0, ghi: 0, xoa: 0 });

/* ---- Lượt đọc tách theo bảng ---- */
eq("bang: ca bang", tenBang({ path: "transactions" }), "transactions");
eq("bang: mot tai lieu", tenBang({ path: "users/abc" }), "users");
eq("bang: truy van", tenBang({ _query: { path: { canonicalString: () => "nhan_su" } } }), "nhan_su");
eq("bang: khong ro", tenBang(undefined), "khac");
eq("bang: xep nhieu truoc", xepBang({ a: 1, c: 5, b: 5 }).map((x) => x.bang), ["b", "c", "a"]);

console.log(`\n${pass} DUNG / ${fail} SAI`);
process.exit(fail > 0 ? 1 : 0);
