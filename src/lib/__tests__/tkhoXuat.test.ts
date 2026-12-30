/**
 * Chay thu viec doc phan Xuat kho trong sheet "T Kho".
 *
 * Phep tinh de sai nhat o day: NGAY LAN SANG PHAI. Ngay chi ghi o cot dau moi
 * nhom, bo buoc lan thi ca tram giao dich roi vao mot ngay duy nhat ma khong
 * bao loi gi - tong van dung, chi ngay la sai.
 */
import type { Product } from "../../types";
import {
  docCotHaoHut,
  parseTkhoDate,
  parseTkhoXuat,
  toTkhoNumber,
} from "../tkhoXuat";
import { buildDiemBanLookup, lookupDiemBan } from "../diemBan";
import { parseTkhoNhap, xetTonDau } from "../tkhoXuat";

let pass = 0;
let fail = 0;
const eq = (name: string, a: any, b: any) => {
  if (JSON.stringify(a) === JSON.stringify(b)) {
    pass++;
    console.log(`  OK   ${name}`);
  } else {
    fail++;
    console.log(
      `  FAIL ${name}: duoc ${JSON.stringify(a)}, mong ${JSON.stringify(b)}`,
    );
  }
};

const products: Product[] = [
  {
    id: "p1",
    name: "Bia hoi",
    materialCode: "10168107",
    category: "Lít",
    unit: "Lít",
    price: 45000,
    conversionFactor: 1,
    capacityPerUnit: 1000,
  },
  {
    id: "p4",
    name: "Bia lon",
    materialCode: "10168110",
    category: "Lon",
    unit: "Lon",
    price: 15833,
    conversionFactor: 1,
    capacityPerUnit: 330,
  },
];

console.log("\n1. Doc ngay o hang tieu de");
eq("dang chuan dd.MM.yy", parseTkhoDate("01.08.26"), "2026-08-01");
eq("thua dau cham (co that trong file T8)", parseTkhoDate("17..08.26"), "2026-08-17");
eq("dang gach cheo", parseTkhoDate("5/8/2026"), "2026-08-05");
eq("nam du 4 chu so", parseTkhoDate("31.12.2026"), "2026-12-31");
eq("o rong -> null", parseTkhoDate(""), null);
eq("chu -> null", parseTkhoDate("Tổng Xuất"), null);
eq("ngay 32 -> null", parseTkhoDate("32.08.26"), null);
eq("thang 13 -> null", parseTkhoDate("01.13.26"), null);

console.log("\n2. Doc so");
eq("so that", toTkhoNumber(432.6), 432.6);
eq("rac dau phay dong bi cat", toTkhoNumber(2719.2000000000003), 2719.2);
eq("chuoi kieu Viet", toTkhoNumber("1.234,5"), 1234.5);
eq("so am trong ngoac", toTkhoNumber("(1.500)"), -1500);
eq("o rong -> 0", toTkhoNumber(""), 0);
eq("null -> 0", toTkhoNumber(null), 0);
eq("chu -> 0 chu khong NaN", toTkhoNumber("khong co"), 0);

/*
 * Sheet gia, dung dung hinh dang that:
 *   dong 0: tieu de thang
 *   dong 1: moc "Nhập Kho" va "Xuất kho"
 *   dong 2: "MÃ HÀNG" + hang NGAY
 *   dong 3: hang DIEM BAN + "Tổng Xuất"
 *   dong 4+: du lieu
 *
 * Cot 0..4 la phan Nhap kho (co so that, de kiem rang parser KHONG lay).
 * Cot 5.. la phan Xuat kho.
 */
const sheet: any[][] = [
  ["XUẤT HÀNG THÁNG 08 /2026"],
  [null, null, null, "Nhập Kho", null, "Xuất kho"],
  ["STT", "MÃ HÀNG", "TÊN HÀNG", "1", "2", "01.08.26", null, "02.08.26", null, "Cộng"],
  [null, null, null, null, "Tổng Xuất", "NH 1901", "Điểm lạ", "NH 1901", "MFV", null],
  [1, "10168107", "Bia hoi", 999, 300, 100, 50, 200, 25, 12345],
  [2, "10168110", "Bia lon", 888, 60, 60, null, null, null, 999],
  [3, "99999999", "Bia khong co trong danh muc", 0, 0, 70, null, null, null, 0],
];

console.log("\n3. Dung giao dich tu bang cheo");
const r = parseTkhoXuat(sheet, "T Kho T8", products);
eq("so giao dich", r.drafts.length, 4);
eq(
  "khong lay cot ben phan Nhap kho",
  r.drafts.every((d) => d.quantity !== 999 && d.quantity !== 888),
  true,
);
eq("khoang ngay", r.dateRange, { from: "2026-08-01", to: "2026-08-02" });

console.log("\n4. Ngay lan sang phai");
const ngay1 = r.drafts.filter((d) => d.dateKey === "2026-08-01");
const ngay2 = r.drafts.filter((d) => d.dateKey === "2026-08-02");
eq("ngay 01/08 co 2 dong", ngay1.length, 2);
eq(
  "cot khong ghi ngay van thuoc 02/08",
  ngay2.map((d) => d.outlet).sort(),
  ["MFV", "NH 1901"],
);

console.log("\n5. Gan diem ban -> doi tac va ghi chu");
const nh1901 = r.drafts.find((d) => d.outlet === "NH 1901")!;
eq("NH 1901 -> bo phan 1901 cua BNC", nh1901.partnerId, "AD0103-1901");
eq("ghi chu di theo bo phan", nh1901.note, "1901");
const mfv = r.drafts.find((d) => d.outlet === "MFV")!;
eq("MFV -> FV", mfv.partnerId, "AC0107");
eq("giu nguyen ten diem ban de tra nguoc", mfv.outlet, "MFV");
eq("so luong giu nguyen", mfv.quantity, 25);

console.log("\n6. Diem ban chua gan thi KHONG tao giao dich");
eq("co bao ra", r.unknownOutlets.length, 1);
eq("dung ten", r.unknownOutlets[0].ten, "Điểm lạ");
eq("kem so luong de biet anh huong bao nhieu", r.unknownOutlets[0].soLuong, 50);
eq(
  "khong lot vao danh sach giao dich",
  r.drafts.some((d) => d.outlet === "Điểm lạ"),
  false,
);

console.log("\n7. Ma vat tu la");
eq("co bao ra", r.unknownCodes.length, 1);
eq("dung ma", r.unknownCodes[0].code, "99999999");
eq("kem so luong", r.unknownCodes[0].soLuong, 70);
eq(
  "khong tao giao dich cho ma la",
  r.drafts.some((d) => d.productId === ""),
  false,
);

console.log("\n8. Doi chieu voi cot Tong Xuat cua chinh sheet");
const check = r.totalChecks.find((t) => t.code === "10168107");
eq("bat duoc cho lech", !!check, true);
eq("cong dung tu bang cheo", check!.tuBangCheo, 375);
eq("doc dung cot tong", check!.tuCotTong, 300);
eq("bao dung so lech", check!.lech, 75);
eq(
  "ma khop thi khong bao",
  r.totalChecks.some((t) => t.code === "10168110"),
  false,
);

console.log("\n9. Truong hop bien");
eq(
  "sheet rong -> khong no",
  parseTkhoXuat([], "rong", products).drafts.length,
  0,
);
eq(
  "sheet khong co o MA HANG -> tra ve rong",
  parseTkhoXuat([["linh tinh"]], "la", products).drafts.length,
  0,
);
const khongCoXuat = parseTkhoXuat(
  [[], [null, null, null, "Nhập Kho"], ["STT", "MÃ HÀNG", "TÊN HÀNG", "1"], [], [1, "10168107", "Bia hoi", 500]],
  "chi co nhap",
  products,
);
eq("sheet khong co phan Xuat kho -> khong tao gi", khongCoXuat.drafts.length, 0);

console.log("\n10. Gan them diem ban ngoai bang goc");
const bangThem = buildDiemBanLookup([
  { ten: "Điểm lạ", partnerId: "AC0107", note: "Ngoại giao" },
]);
const r2 = parseTkhoXuat(sheet, "T Kho T8", products, bangThem);
eq("khong con diem ban nao chua gan", r2.unknownOutlets.length, 0);
eq("co them giao dich cho diem vua gan", r2.drafts.length, 5);
const la = r2.drafts.find((d) => d.outlet === "Điểm lạ")!;
eq("gan dung doi tac", la.partnerId, "AC0107");
eq("ghi chu di theo", la.note, "Ngoại giao");
eq("so luong dung", la.quantity, 50);

console.log("\n11. Gan them DE LEN bang goc khi trung ten");
const de = buildDiemBanLookup([
  { ten: "NH 1901", partnerId: "AC0107", note: "doi roi" },
]);
eq("lay ban gan them", lookupDiemBan("NH 1901", de)?.partnerId, "AC0107");
eq("bang goc van nguyen", lookupDiemBan("NH 1901")?.partnerId, "AD0103-1901");
eq(
  "khop khong phan biet hoa thuong / dau thua",
  lookupDiemBan("nh   1901", de)?.partnerId,
  "AC0107",
);

/*
 * Sheet gia cho phan NHAP, dung dung bo tri that:
 *   moc "Nhập Kho" o cot 7, "Xuất kho" o cot 11
 *   cot 4/5/6 = Tổng Nhập / Tổng Xuất / Tồn Đầu
 *   cot 7..9  = ngay 1,2,3 (chi ghi SO NGAY, khong ghi ngay day du)
 */
const sheetNhap: any[][] = [
  ["XUẤT HÀNG THÁNG 08 /2026"],
  [null, null, null, null, null, null, null, "Nhập Kho", null, null, null, "Xuất kho"],
  ["STT", "MÃ HÀNG", "TÊN HÀNG", "Ngày", null, null, null, "1", "2", "3", null, "01.08.26", null, "Cộng"],
  [null, null, null, "Điểm bán", "Tổng Nhập", "Tổng Xuất", "Tồn Đầu", null, null, null, null, "NH 1901", "MFV", null],
  [1, "10168107", "Bia hoi", null, 500, 0, 100, 200, 300, null, null, 50, 25, null],
  [2, "10168110", "Bia lon", null, 999, 0, 0, 60, null, null, null, null, null, null],
];

console.log("\n12. Doc ton dau ky va hang nhap");
const n = parseTkhoNhap(sheetNhap, "T Kho T8", products);
eq("suy ra dung thang tu hang ngay ben Xuat kho", n.thang, {
  nam: 2026,
  thang: 8,
});
eq("mot dong ton dau", n.tonDauCount, 1);
eq("hai dong nhap", n.nhapCount, 3);

const td = n.drafts.find((d) => d.type === "OPENING")!;
eq("ton dau dung so luong", td.quantity, 100);
eq("ton dau ghi vao ngay dau thang", td.dateKey, "2026-08-01");

const nk = n.drafts.filter((d) => d.type === "IN" && d.productId === "p1");
eq("so ngay doi thanh ngay day du", nk.map((d) => d.dateKey), [
  "2026-08-01",
  "2026-08-02",
]);
eq("so luong dung", nk.map((d) => d.quantity), [200, 300]);
/*
 * KHONG CON SO LO. Kho da bo theo doi theo lo, nen bo doc bang nhap khong sinh
 * ra ma lo nao nua — moi dong chi con ngay, mat hang va so luong.
 */
eq(
  "khong dong nao con mang so lo",
  n.drafts.every((d) => !("batchNumber" in (d as object))),
  true,
);
eq("ton dau bang 0 thi khong tao dong", n.drafts.filter((d) => d.type === "OPENING").length, 1);

console.log("\n13. Doi chieu cot Tong Nhap");
eq("ma khop thi khong bao", n.totalChecks.some((t) => t.code === "10168107"), false);
const lechNhap = n.totalChecks.find((t) => t.code === "10168110");
eq("ma lech thi bao ra", !!lechNhap, true);
eq("cong dung tu cac cot ngay", lechNhap!.tuBangCheo, 60);
eq("doc dung cot tong", lechNhap!.tuCotTong, 999);

console.log("\n14. Khong co phan nhap thi khong tao gi");
const chiCoXuat: any[][] = [
  ["XUẤT HÀNG THÁNG 08 /2026"],
  [null, null, null, null, null, "Xuất kho"],
  ["STT", "MÃ HÀNG", "TÊN HÀNG", "Ngày", null, "01.08.26"],
  [null, null, null, "Điểm bán", "Tổng Xuất", "NH 1901"],
  [1, "10168107", "Bia hoi", null, 50, 50],
];
eq(
  "sheet khong co moc Nhap Kho",
  parseTkhoNhap(chiCoXuat, "T Kho T8", products).drafts.length,
  0,
);
eq("sheet rong", parseTkhoNhap([], "rong", products).drafts.length, 0);
eq(
  "sheet khong doc duoc thang thi khong doan bua",
  parseTkhoNhap(
    [
      [],
      [null, null, null, "Nhập Kho"],
      ["STT", "MÃ HÀNG", "TÊN HÀNG", "1"],
      [null, null, null, "Tồn Đầu"],
      [1, "10168107", "Bia hoi", 500],
    ],
    "khong co ngay",
    products,
  ).drafts.length,
  0,
);

/*
 * BANG XUAT KHO RUT GON - dung hinh dang tep "nhap file a Dan":
 *   khong co moc "Nhập Kho" / "Xuất kho"
 *   khong co cot Tổng Nhập / Tổng Xuất / Tồn Đầu
 *   hang tieu de nam ngay DONG DAU TIEN, "MÃ HÀNG" o cot 0
 */
const bangRutGon: any[][] = [
  ["MÃ HÀNG", "TÊN HÀNG", "Ngày", "10.08.26", null, "11.08.26"],
  [null, null, "Điểm bán", "NH 1901", "MFV", "NH 1901"],
  ["10168107", "Bia Golden Bridge helles Lager 20lít/bom", "lít", 206, 120, 140.6],
  ["10168110", "Bia Golden Bridge Helles Lager 330ml", "lon", null, 72, null],
];

console.log("\n15. Bang xuat kho rut gon (khong co moc Xuat kho)");
const rg = parseTkhoXuat(bangRutGon, "Sheet1", products);
eq("van doc duoc du dong", rg.drafts.length, 4);
eq("tieu de o dong dau tien van nhan ra", rg.dateRange, {
  from: "2026-08-10",
  to: "2026-08-11",
});
eq(
  "tong so luong dung",
  Math.round(rg.drafts.reduce((s, d) => s + d.quantity, 0) * 10) / 10,
  538.6,
);
eq("khong con diem ban la", rg.unknownOutlets.length, 0);
eq("khong co ma la", rg.unknownCodes.length, 0);
eq(
  "ngay van lan sang phai",
  rg.drafts.filter((d) => d.outlet === "MFV").map((d) => d.dateKey),
  ["2026-08-10", "2026-08-10"],
);
eq(
  "khong co phan nhap thi khong tao gi",
  parseTkhoNhap(bangRutGon, "Sheet1", products).drafts.length,
  0,
);

console.log("\n16. Do chỗ bắt đầu KHONG duoc lan sang vung Nhap kho");
eq(
  "sheet day du van bat dau dung cho co moc",
  parseTkhoXuat(sheet, "T Kho T8", products).drafts.every(
    (d) => d.quantity !== 999 && d.quantity !== 888 && d.quantity !== 300,
  ),
  true,
);


console.log("\n17. Mot diem ban nhan HAI CHUYEN trong cung mot ngay");
{
  /*
   * Tep that "BBGN Bia T8" co "NH 1901" o hai cot khac nhau cung ngay 21.08 —
   * hai chuyen giao rieng, hai bien ban rieng. Neu draft khong mang so cot thi
   * hai chuyen do khong phan biet duoc, va app buoc phai gom thanh mot don.
   */
  const haiChuyen: any[][] = [
    ["XUAT HANG THANG 08 /2026"],
    [null, null, null, null, "Xuat kho"],
    ["STT", "MÃ HÀNG", "TÊN HÀNG", "Ngày", "21.08.26", null, null, "Cộng"],
    [null, null, null, "Điểm bán", "NH 1901", "Kavkaz", "NH 1901", null],
    [1, "10168107", "Bia hoi", null, 103, 206, 309, 618],
  ];
  const k = parseTkhoXuat(haiChuyen, "T Kho T8", products);
  eq("doc du ba o", k.drafts.length, 3);

  const cua1901 = k.drafts.filter((d) => d.outlet === "NH 1901");
  eq("1901 co hai dong", cua1901.length, 2);
  eq("hai dong mang hai so cot khac nhau", cua1901[0].cot !== cua1901[1].cot, true);
  eq("so cot dung thu tu trai sang phai", cua1901[0].cot < cua1901[1].cot, true);
  eq("giu nguyen ca hai so luong", cua1901.map((d) => d.quantity), [103, 309]);

  const don = new Set(
    k.drafts.map((d) => `${d.dateKey}|${d.partnerId}|${d.cot}`),
  );
  eq("ba o thanh ba don rieng", don.size, 3);

  // Bo cot di thi hai chuyen cua 1901 dinh lam mot — day dung la loi cu.
  const gomNham = new Set(k.drafts.map((d) => `${d.dateKey}|${d.partnerId}`));
  eq("khong co cot thi bi gom con hai", gomNham.size, 2);

  eq(
    "tong so luong giu nguyen",
    k.drafts.reduce((a, d) => a + d.quantity, 0),
    618,
  );
}

// ==================================================== cot hao hut

const bangHH = buildDiemBanLookup([
  { ten: "SW Ha Long", partnerId: "AC0301", note: "" },
  { ten: "Draff Bia", partnerId: "AC0302", note: "" },
]);

/*
 * DAU HIEU HAO HUT PHAI DO NGUOI GHI TEP DAT, KHONG DOAN.
 *
 * Trong tep that, hai cot lien nhau trung ten diem ban thuong la HAI CHUYEN
 * GIAO trong cung mot ngay chu khong phai hao hut: NH 1901 ngay 12.09 co 61,8
 * roi 123,6 — cot sau con lon gap doi cot truoc. Doan "trung ten la hao hut"
 * thi 123,6 lit giao that bien thanh hao hut va cong no hut dung cho do.
 */
eq("doc dau hao hut co gach", docCotHaoHut("SW Ha Long - HH"), {
  laHao: true,
  tenGoc: "SW Ha Long",
});
eq("doc dau hao hut viet chu", docCotHaoHut("San Gon hao hut"), {
  laHao: true,
  tenGoc: "San Gon",
});
eq("doc dau hao hut trong ngoac", docCotHaoHut("Draff Bia (HH)"), {
  laHao: true,
  tenGoc: "Draff Bia",
});
eq("ten thuong thi khong phai hao hut", docCotHaoHut("NH 1901"), {
  laHao: false,
  tenGoc: "NH 1901",
});
// "HH" dinh lien trong ten thi khong tinh - neu khong mot diem ban ten co hai
// chu h lien nhau se bi hieu nham la cot hao hut.
eq("hh dinh lien khong tinh", docCotHaoHut("HHT Mart"), {
  laHao: false,
  tenGoc: "HHT Mart",
});
eq("o trong", docCotHaoHut(""), { laHao: false, tenGoc: "" });

/*
 * BANG RUT GON KHONG CO O "MA HANG".
 *
 * Bo phan con gui bang xuat kho rut gon: hang dau la ngay, hang thu hai la
 * diem ban, roi toi thang du lieu. Doi cho duoc o moc thi tep ay doc ra 0 dong
 * va app bao "khong sheet nao doc duoc", trong khi du lieu hoan toan binh
 * thuong.
 */
{
  const rows: any[][] = [
    [null, null, null, "07.09.26", null, null],
    [null, null, null, "NH 1901", "SW Ha Long", "SW Ha Long - HH"],
    ["10168107", "Bia hoi", "lit", 100, 300, 9],
  ];
  const kq = parseTkhoXuat(rows, "Sheet1", products, bangHH);
  eq("bang rut gon doc duoc", kq.drafts.length, 2);
  eq("khong bao hao hut lac", kq.haoHutLac.length, 0);

  const hl = kq.drafts.find((d) => d.outlet.includes("Ha Long"))!;
  eq("so giao nhan giu nguyen", hl.quantity, 300);
  eq("hao hut gan dung vao chuyen", hl.haoHut, 9);

  // Cot hao hut KHONG thanh mot chuyen giao rieng.
  eq("hao hut khong thanh dong xuat", kq.drafts.filter((d) => d.quantity === 9).length, 0);

  const nh = kq.drafts.find((d) => d.outlet === "NH 1901")!;
  eq("chuyen khac khong dinh hao hut", nh.haoHut, undefined);
}

/*
 * HAI CHUYEN CUNG MOT DIEM BAN TRONG MOT NGAY VAN LA HAI DONG.
 *
 * Day la cho de hong nhat: khong duoc gop chung lai chi vi trung ten.
 */
{
  const rows: any[][] = [
    [null, null, null, "12.09.26", null],
    [null, null, null, "NH 1901", "NH 1901"],
    ["10168107", "Bia hoi", "lit", 61.8, 123.6],
  ];
  const kq = parseTkhoXuat(rows, "Sheet1", products, bangHH);
  eq("hai chuyen van la hai dong", kq.drafts.length, 2);
  eq("khong cai nao thanh hao hut", kq.drafts.filter((d) => d.haoHut).length, 0);
  // Lam tron khi so: 61.8 + 123.6 trong so thuc ra 185.39999999999998.
  eq(
    "tong van du",
    Math.round(kq.drafts.reduce((t, d) => t + d.quantity, 0) * 10) / 10,
    185.4,
  );
  // Hai chuyen phan biet nhau bang so cot.
  eq("hai chuyen khac cot", new Set(kq.drafts.map((d) => d.cot)).size, 2);
}

/*
 * HAO HUT KHONG TIM DUOC CHUYEN GIAO THI BAO RA, khong lang le bo.
 *
 * Nguoi dung danh dau mot cot la hao hut nghia la ho dang noi co phan mat
 * that; im lang bo di la ton kho cao hon thuc te.
 */
{
  const rows: any[][] = [
    [null, null, null, "07.09.26", null],
    [null, null, null, "Diem La Chua Gan", "Diem La Chua Gan - HH"],
    ["10168107", "Bia hoi", "lit", 100, 3],
  ];
  const kq = parseTkhoXuat(rows, "Sheet1", products, bangHH);
  eq("khong dung duoc dong nao", kq.drafts.length, 0);
  eq("bao mot hao hut lac", kq.haoHutLac.length, 1);
  eq("hao hut lac giu so luong", kq.haoHutLac[0].soLuong, 3);
}

// Hao hut cua mat hang KHAC trong cung cot thi gan dung mat hang do.
{
  const rows: any[][] = [
    [null, null, null, "07.09.26", null],
    [null, null, null, "SW Ha Long", "SW Ha Long - HH"],
    ["10168107", "Bia hoi", "lit", 300, 9],
    ["10168110", "Bia lon", "lon", 200, 6],
  ];
  const kq = parseTkhoXuat(rows, "Sheet1", products, bangHH);
  eq("hai mat hang hai dong", kq.drafts.length, 2);
  eq("hao hut mat hang 1", kq.drafts.find((d) => d.productId === "p1")!.haoHut, 9);
  eq("hao hut mat hang 2", kq.drafts.find((d) => d.productId === "p4")!.haoHut, 6);
}

/*
 * O TIEU DE CHI GHI "hao hut", KHONG KEM TEN DIEM BAN.
 *
 * Day dung la cach tep that duoc ghi:
 *
 *     ... | DRAFF BIA | hao hut | SAN GON | hao hut | ...
 *              100    |    3    |   140   |   4.2   |
 *
 * Ban dau app do theo TEN: "hao hut" bo phan danh dau ra con lai chuoi rong,
 * khong khop duoc diem ban nao, va ca ba cot hao hut cua tep roi het vao danh
 * sach "lac" — tuc la im lang mat 16,2 lit. Nay gan theo VI TRI COT.
 */
{
  const rows: any[][] = [
    [null, null, null, "04.09.26", null, null, null],
    [null, null, null, "Draff Bia", "hao hụt", "SW Ha Long", "hao hụt"],
    ["10168107", "Bia hoi", "lit", 100, 3, 140, 4.2],
  ];
  const kq = parseTkhoXuat(rows, "Sheet1", products, bangHH);
  eq("hai chuyen, khong dong hao hut rieng", kq.drafts.length, 2);
  eq("khong co hao hut lac", kq.haoHutLac.length, 0);

  const draff = kq.drafts.find((d) => d.outlet.toLowerCase().includes("draff"))!;
  eq("draff giu so giao", draff.quantity, 100);
  eq("draff dinh dung hao hut", draff.haoHut, 3);

  const hl = kq.drafts.find((d) => d.outlet.includes("Ha Long"))!;
  eq("ha long giu so giao", hl.quantity, 140);
  eq("ha long dinh dung hao hut", hl.haoHut, 4.2);
}

/*
 * COT HAO HUT TRONG TEN GAN THEO COT LIEN TRUOC, KHONG PHAI THEO TEN TRUNG.
 *
 * Cung mot diem ban nhan hai chuyen trong mot ngay: hao hut phai thuoc ve dung
 * chuyen ngay ben trai no. Do theo ten thi khong phan biet duoc hai chuyen.
 */
{
  const rows: any[][] = [
    [null, null, null, "12.09.26", null, null, null],
    [null, null, null, "SW Ha Long", "hao hụt", "SW Ha Long", "hao hụt"],
    ["10168107", "Bia hoi", "lit", 61.8, 1, 123.6, 2],
  ];
  const kq = parseTkhoXuat(rows, "Sheet1", products, bangHH);
  eq("van la hai chuyen", kq.drafts.length, 2);
  const c1 = kq.drafts.find((d) => d.quantity === 61.8)!;
  const c2 = kq.drafts.find((d) => d.quantity === 123.6)!;
  eq("hao hut chuyen dau", c1.haoHut, 1);
  eq("hao hut chuyen sau", c2.haoHut, 2);
}

/*
 * COT HAO HUT DUNG DAU BANG, KHONG CO CHUYEN NAO BEN TRAI.
 *
 * Phai bao ra chu khong duoc gan bua vao chuyen nao do.
 */
{
  const rows: any[][] = [
    [null, null, null, "04.09.26", null],
    [null, null, null, "hao hụt", "Draff Bia"],
    ["10168107", "Bia hoi", "lit", 5, 100],
  ];
  const kq = parseTkhoXuat(rows, "Sheet1", products, bangHH);
  eq("chi mot chuyen", kq.drafts.length, 1);
  eq("chuyen khong dinh hao hut", kq.drafts[0].haoHut, undefined);
  eq("bao hao hut lac", kq.haoHutLac.length, 1);
  eq("hao hut lac giu so", kq.haoHutLac[0].soLuong, 5);
}

/*
 * COT CHA KHONG DOC DUOC (diem ban la) thi hao hut phai BAO LAC.
 *
 * Im lang bo di la ton kho cao hon thuc te.
 */
{
  const rows: any[][] = [
    [null, null, null, "04.09.26", null],
    [null, null, null, "Diem La Chua Gan", "hao hụt"],
    ["10168107", "Bia hoi", "lit", 100, 3],
  ];
  const kq = parseTkhoXuat(rows, "Sheet1", products, bangHH);
  eq("khong dung duoc chuyen nao", kq.drafts.length, 0);
  eq("van bao hao hut lac", kq.haoHutLac.length, 1);
}

/*
 * MA TAM NGAN (chua co ma SAP): "101" cho mat hang moi.
 * Ban cu chi nhan ma tu 6 chu so -> dong nay bi bo qua lang le.
 */
{
  console.log("\n20. Ma tam ngan cua mat hang moi");
  const coMaTam: Product[] = [
    ...products,
    {
      id: "p19",
      name: "Bia Mau Chua Co Ma SAP",
      materialCode: "101",
      category: "Lít",
      unit: "Lít",
      price: 45000,
      conversionFactor: 1,
      capacityPerUnit: 1000,
    },
  ];
  const rows: any[][] = [
    ["MÃ HÀNG", "TÊN HÀNG", "Ngày", "10.12.26", "11.12.26"],
    [null, null, "Điểm bán", "NH 1901", "NH 1901"],
    ["10168107", "Bia hoi", "lít", 100, null],
    [101, "Bia Mau Chua Co Ma SAP", "lít", 41.2, 20.6],
    [102, "Ma ngan khong co trong danh muc", "lít", 5, null],
  ];
  const kq = parseTkhoXuat(rows, "Sheet1", coMaTam);
  const marzen = kq.drafts.filter((d) => d.productId === "p19");
  eq("ma 101 (o so) duoc doc", marzen.length, 2);
  eq("dung so luong", marzen.map((d) => d.quantity), [41.2, 20.6]);
  eq("ma ngan la: khong ghi, phai bao ra", kq.unknownCodes, [{ code: "102", ten: "Ma ngan khong co trong danh muc", soLuong: 5 }]);
  eq("so thu tu khong co ten hang thi bo", parseTkhoXuat([...rows, [103, null, null, 9, null]], "Sheet1", coMaTam).unknownCodes.length, 1);
  eq("van doc dong ma SAP", kq.drafts.filter((d) => d.productId === "p1").length, 1);
  eq(
    "khong co mat hang ma tam thi khong doc",
    parseTkhoXuat(rows, "Sheet1", products).drafts.length,
    1,
  );

  const nhap: any[][] = [
    ["XUẤT HÀNG THÁNG 12 /2026"],
    [null, null, null, null, null, null, null, "Nhập Kho", null, null, null, "Xuất kho"],
    ["STT", "MÃ HÀNG", "TÊN HÀNG", "Ngày", null, null, null, "1", "2", "3", null, "01.12.26", null, "Cộng"],
    [null, null, null, "Điểm bán", "Tổng Nhập", "Tổng Xuất", "Tồn Đầu", null, null, null, null, "NH 1901", "MFV", null],
    [1, "101", "Bia Mau", null, 206, 0, 20.6, 206, null, null, null, null, null, null],
  ];
  const kn = parseTkhoNhap(nhap, "T Kho T12", coMaTam);
  eq("phan nhap doc ma 101", kn.drafts.filter((d) => d.productId === "p19").length, 2);
  const la = parseTkhoNhap(nhap, "T Kho T12", products);
  eq("phan nhap ma la: khong ghi, bao ra", [la.drafts.length, la.unknownCodes], [0, [{ code: "101", ten: "Bia Mau", soLuong: 226.6 }]]);
}

/* Ngày thật của Excel, tồn đầu kỳ hai tháng liền (25/12/2026) */
{
  eq("so thu tu ngay Excel", parseTkhoDate(46235), "2026-08-01");
  eq("chuoi ngay van doc", parseTkhoDate("01.08.26"), "2026-08-01");
  eq("so luong khong phai ngay", [parseTkhoDate(1236), parseTkhoDate(46235.5), parseTkhoDate(12)], [null, null, null]);
  const d = (dateKey: string, type: "OPENING" | "IN" = "OPENING") => ({ dateKey, type, productId: "p1", productName: "", quantity: 1 });
  const k = (x: { dateKey: string; type: string }) => x.dateKey + x.type;
  const t = (id: string, type: string, date: string) => ({ id, type, productId: "p1", date: date + "T07:00:00.000Z" });
  const xet = (co: ReturnType<typeof t>[]) => { const r = xetTonDau([d("2026-09-01"), d("2026-09-02", "IN")], co, k); return [r.thua.length, r.nguoc.length]; };
  eq("kho trong: nap ton dau", xet([]), [0, 0]);
  eq("da co so thang truoc: ton dau thua", xet([t("a", "OPENING", "2026-08-01"), t("b", "OUT", "2026-08-05")]), [1, 0]);
  eq("truoc do chi co dong xuat le: van phai nap ton dau", xet([t("x", "OUT", "2026-08-31")]), [0, 0]);
  eq("da nap roi, sau moi them dong nhap lui ngay: khong bo dong da nap", xet([t("2026-09-01OPENING", "OPENING", "2026-09-01"), t("n", "IN", "2026-08-20")]), [0, 0]);
  eq("da khai tay ton dau dung ngay do: bo dong trong tep", xet([t("tay", "OPENING", "2026-09-01")]), [1, 0]);
  eq("nap lai cung tep: khong thua", xet([t("2026-09-01OPENING", "OPENING", "2026-09-01"), t("c", "OUT", "2026-09-05")]), [0, 0]);
  eq("ton dau thang sau da co: nguoc", xet([t("z", "OPENING", "2026-10-01")]), [0, 1]);
}

console.log(`\n=========== ${pass} DUNG / ${fail} SAI ===========\n`);
process.exit(fail > 0 ? 1 : 0);
