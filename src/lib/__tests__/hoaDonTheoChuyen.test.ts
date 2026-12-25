/**
 * Hóa đơn theo chuyến (08/12/2026): chuyến nhập lùi ngày sau khi tờ đã phát
 * hành KHÔNG bị tính vào tờ cũ, mà nằm ở "Chưa xuất" để lập hóa đơn bổ sung.
 * Chạy: npx tsx src/lib/__tests__/hoaDonTheoChuyen.test.ts
 */

import type { Partner, Product, Transaction } from "../../types";
import { stableHash } from "../hash";
import { khoaHoaDon, type HoaDonGhiNhan } from "../hoaDon";
import { soHoaDonTrung, tienToHoaDon, khoaConTrong, chuyenConDiDuong,
  chuyenBoSungCuaTo,
  bangCuaToMoi,
  chuyenChuaXuat,
  dongTheoHoaDon,
  giaoDichBanDuoc,
  lapHoaDonMoi,
  maChuyenHoaDon,
  phanBoGiaoDich,
  soGoiYKeTiep,
} from "../hoaDonTheoChuyen";
import { chuyenCuaHoaDon, chuyenSuaTu, kiemTraThayThe, lapThayThe, type DonViDot } from "../hoaDonThayThe";
import { nenTraCuu, locTraCuu } from "../traCuuHoaDon";
import { ngayCham } from "../oNgay";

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

const partners: Partner[] = [
  { id: "bnc-1901", name: "BNC · 1901", sapCode: "AD0103", type: "AGENT" },
  { id: "bnc-plaza", name: "BNC · Plaza", sapCode: "AD0103", type: "AGENT" },
  { id: "spa", name: "SPA", sapCode: "AA0101", type: "AGENT" },
  { id: "nvt", name: "NVT", sapCode: "AC0104", type: "AGENT" },
  { id: "nha-may", name: "SKB-BNC", sapCode: "", type: "SUPPLIER" },
];
const products: Product[] = [
  { id: "p1", name: "Bia Golden Bridge Helles Lager", category: "Lít", materialCode: "10168107" } as unknown as Product,
  { id: "p2", name: "Bia Wings Dark Lager", category: "Lít", materialCode: "10168108" } as unknown as Product,
  { id: "p5", name: "Bia Wings Dark Lager 330ml", category: "Lon", materialCode: "10174040" } as unknown as Product,
];
const gd = (p: Partial<Transaction>): Transaction =>
  ({ type: "OUT", status: "completed", createdBy: "x", category: "Lít", ...p }) as Transaction;
const ngay = (d: string) => `2026-11-${d}T08:00:00.000Z`;

/* Đợt 23–25/11 đã xuất: BNC #313 gồm chuyến a1, a2; NVT #318 gồm n1. */
const tx0: Transaction[] = [
  gd({ id: "a1", date: ngay("23"), productId: "p1", quantity: 206, partnerId: "bnc-1901", referenceGroupId: "a1" }),
  gd({ id: "a2", date: ngay("25"), productId: "p1", quantity: 164.8, partnerId: "bnc-plaza", referenceGroupId: "a2" }),
  gd({ id: "n1", date: ngay("25"), productId: "p1", quantity: 80, partnerId: "nvt", referenceGroupId: "n1" }),
  // Phiếu NHẬP LÙI NGÀY: giao 25/11, lập sau khi #313 đã phát hành.
  gd({ id: "late", date: ngay("25"), productId: "p2", quantity: 206, partnerId: "bnc-1901", referenceGroupId: "late" }),
  // Chuyến mới đợt sau.
  gd({ id: "b1", date: ngay("27"), productId: "p1", quantity: 103, partnerId: "bnc-plaza", referenceGroupId: "b1" }),
  gd({ id: "s1", date: ngay("28"), productId: "p5", category: "Lon", quantity: 120, partnerId: "spa", referenceGroupId: "s1" }),
  // Không lên hóa đơn: đi đường, trả bia nhà máy.
  gd({ id: "dd", date: ngay("28"), productId: "p1", quantity: 20.6, partnerId: "nvt", referenceGroupId: "dd", status: "in_transit" }),
  gd({ id: "tra", date: ngay("28"), productId: "p1", quantity: 20.6, partnerId: "nha-may", referenceGroupId: "tra" }),
];
const to = (id: string, maBp: string, donVi: string, so: string, chuyen?: string[]): HoaDonGhiNhan => ({
  id, tuNgay: "2026-11-23", denNgay: "2026-11-25", maBp, donVi, soHoaDon: so, ngayHoaDon: "2026-11-27",
  ngayKetXuat: "2026-11-27T04:39:00.000Z", ...(chuyen ? { chuyen } : {}),
});
const hd0: HoaDonGhiNhan[] = [
  to("hd-bnc", "AD0103", "BNC", "C26TKB#00000313", ["a1", "a2"]),
  to("hd-nvt", "AC0104", "NVT", "C26TKB#00000318", ["n1"]),
];
const ghi = (ds: HoaDonGhiNhan[], moi: HoaDonGhiNhan[]) => {
  const m = new Map(ds.map((h) => [h.id, h]));
  moi.forEach((h) => m.set(h.id, { ...(m.get(h.id) || ({} as HoaDonGhiNhan)), ...h }));
  return [...m.values()];
};
const ids = (t: Transaction[]) => t.map((x) => x.id).sort();
const tongSL = (d: { soLuong: number }[]) => Math.round(d.reduce((s, x) => s + x.soLuong, 0) * 10) / 10;

/* ---------- 1. Phân bổ ---------- */
const ban = giaoDichBanDuoc(tx0, partners);
eq("bo di duong + tra nha may", ids(ban), ["a1", "a2", "b1", "late", "n1", "s1"]);
const pb = phanBoGiaoDich(ban, partners, hd0);
eq("to BNC chi co a1,a2", ids(pb.theoHoaDon.get("hd-bnc") || []), ["a1", "a2"]);
eq("to NVT co n1", ids(pb.theoHoaDon.get("hd-nvt") || []), ["n1"]);
eq("nhap lui ngay -> chua xuat", ids(pb.chuaXuat), ["b1", "late", "s1"]);

/* ---------- 2. Danh sách chuyến chưa xuất ---------- */
const ds = chuyenChuaXuat(pb.chuaXuat, products, partners, hd0);
eq("3 chuyen chua xuat, xep theo ngay", ds.map((c) => c.ma), ["late", "b1", "s1"]);
eq("chuyen nhap sau bao so to cu", ds[0].nhapSau, { soHoaDon: "C26TKB#00000313", nhanDot: "23.11-25.11" });
eq("chuyen moi khong bi bao", ds[1].nhapSau, undefined);
eq("noi nhan la bo phan", ds[0].noiNhan, "BNC · 1901");
eq("hoa don cho phap nhan", [ds[0].donVi, ds[0].maBp], ["BNC", "AD0103"]);
eq("thanh tien 206 L x 30.000", ds[0].thanhTien, 6_180_000);

/* ---------- 3. Lập tờ bổ sung từ chuyến chọn ---------- */
const luc = "2026-12-08T03:00:00.000Z";
const moi1 = lapHoaDonMoi([ds[0]], hd0, stableHash, luc);
eq("1 to cho BNC, khoang 25-25", moi1.map((h) => [h.maBp, h.tuNgay, h.denNgay, h.chuyen]), [["AD0103", "2026-11-25", "2026-11-25", ["late"]]]);
eq("khoa theo cach cu", moi1[0].id, khoaHoaDon("2026-11-25", "2026-11-25", "AD0103", stableHash));
eq("to moi da ket xuat, chua so", [moi1[0].ngayKetXuat, moi1[0].soHoaDon], [luc, ""]);
const hd1 = ghi(hd0, moi1);
const pb1 = phanBoGiaoDich(ban, partners, hd1);
eq("sau khi lap: to cu van chi a1,a2", ids(pb1.theoHoaDon.get("hd-bnc") || []), ["a1", "a2"]);
eq("sau khi lap: to bo sung co late", ids(pb1.theoHoaDon.get(moi1[0].id) || []), ["late"]);
eq("sau khi lap: con b1,s1", ids(pb1.chuaXuat), ["b1", "s1"]);

/* Nhiều đơn vị cùng lúc + bảng Chốt của tờ mới. */
const ds1 = chuyenChuaXuat(pb1.chuaXuat, products, partners, hd1);
const moi2 = lapHoaDonMoi(ds1, hd1, stableHash, luc);
eq("2 don vi -> 2 to", moi2.map((h) => h.donVi), ["BNC", "SPA"]);
const bang2 = bangCuaToMoi(moi2, ds1, products, partners);
eq("bang to moi: 2 dong, stt lien tuc", bang2.map((d) => [d.donVi, d.stt, d.soLuong]), [["BNC", 1, 103], ["SPA", 2, 120]]);
eq("dong mang khoa to", bang2.map((d) => d.khoaHoaDon), moi2.map((h) => h.id));
eq("nhan ngay giao theo to", bang2.map((d) => d.ngayGiaoBia), ["27.11.2026", "28.11.2026"]);

/* Trùng khoá với một tờ còn hiệu lực → hậu tố. */
const trung = lapHoaDonMoi([ds[0]], hd1, stableHash, luc);
eq("trung khoa to con hieu luc -> -2", trung[0].id, `${moi1[0].id}-2`);

/* ---------- 4. Đưa về chưa xuất ---------- */
const hd2 = ghi(hd1, [{ ...moi1[0], ngayKetXuat: "", chuyen: [] }]);
const pb2 = phanBoGiaoDich(ban, partners, hd2);
eq("dua ve: late quay lai chua xuat", ids(pb2.chuaXuat), ["b1", "late", "s1"]);
const lai = lapHoaDonMoi(chuyenChuaXuat(pb2.chuaXuat, products, partners, hd2).filter((c) => c.ma === "late"), hd2, stableHash, luc);
eq("to het hieu luc: dung lai khoa", lai[0].id, moi1[0].id);

/* ---------- 5. Tờ CŨ chưa có danh sách chuyến: nhận theo khoảng ngày ---------- */
const hdCu = [to("hd-bnc", "AD0103", "BNC", "C26TKB#00000313"), to("hd-nvt", "AC0104", "NVT", "C26TKB#00000318")];
eq("to cu nhan ca late (vi vay phai ghi bu danh sach chuyen)", ids(phanBoGiaoDich(ban, partners, hdCu).theoHoaDon.get("hd-bnc") || []), ["a1", "a2", "late"]);
eq("to bi thay the khong nhan gi", ids(phanBoGiaoDich(ban, partners, [{ ...hd0[0], biThayTheBoi: { soHoaDon: "x", ngayHoaDon: "", donVi: "", maBp: "", luc: "", lyDo: "" } }]).chuaXuat), ["a1", "a2", "b1", "late", "n1", "s1"]);

/* ---------- 6. Chuyến cộng lại bằng 0 không hiện ---------- */
const am = gd({ id: "am", date: ngay("27"), productId: "p1", quantity: -103, partnerId: "bnc-plaza", referenceGroupId: "b1" });
eq("chuyen ve 0 bi bo", chuyenChuaXuat([pb1.chuaXuat[0], am], products, partners, hd1).length, 0);

/* ---------- 7. Số gợi ý ---------- */
eq("so goi y = lon nhat + 1", soGoiYKeTiep(hd0, "C26TKB#"), 319);
eq("ma chuyen dieu chinh = chuyen goc", maChuyenHoaDon(gd({ id: "x", referenceGroupId: "tt-1", dieuChinh: { ngayGoc: "", lyDo: "", tuDoiTac: "", sangDoiTac: "", chungTuGoc: "a2" } })), "a2");

/* ---------- 8. Tra cứu dựng theo tờ ---------- */
const kq = locTraCuu(nenTraCuu({ hoaDon: hd1, transactions: tx0, products, partners }), {});
eq("tra cuu #313 khong co 206 L Wings", tongSL(kq.hoaDon.find((h) => h.soHoaDon === "C26TKB#00000313")!.dong), 370.8);

/* ---------- 9. Hóa đơn thay thế: dời chuyến a2 sang SPA đã có tờ (theo chuyến) ---------- */
{
  const hdSpa = to("hd-spa", "AA0101", "SPA", "C26TKB#00000320", ["s0"]);
  const s0 = gd({ id: "s0", date: ngay("24"), productId: "p5", category: "Lon", quantity: 48, partnerId: "spa", referenceGroupId: "s0" });
  const tx = [...tx0, s0];
  const hd = [...hd0, hdSpa];
  const { theoId } = dongTheoHoaDon({ transactions: tx, products, partners, hoaDon: hd });
  const goc = { ban: hd[0], dong: theoId.get("hd-bnc") || [] };
  const ch = chuyenCuaHoaDon(goc.dong, new Map(tx.map((t) => [t.id, t]))).map(chuyenSuaTu);
  eq("to BNC co 2 chuyen", ch.map((c) => c.ma), ["a1", "a2"]);
  const sua = ch.map((c) => (c.ma === "a2" ? { ...c, partnerIdMoi: "spa" } : c));
  const donViCua = (id: string): DonViDot | undefined => {
    const p = partners.find((x) => x.id === id);
    if (!p) return undefined;
    const ban = hd.find((h) => h.maBp === p.sapCode);
    return { maBp: p.sapCode, donVi: p.name.split("·")[0].trim(), khoa: ban?.id || "hd-x", to: ban ? { ban, dong: theoId.get(ban.id) || [] } : undefined };
  };
  const yc = {
    goc, chuyen: sua, donViCua, soMoiGoc: { so: "C26TKB#00000330", ngay: "2026-12-08" },
    soMoiDich: { AA0101: { so: "C26TKB#00000331", ngay: "2026-12-08" } }, lyDo: "Ghi nhầm đơn vị",
    soDaCo: new Set(["C26TKB#00000313", "C26TKB#00000318", "C26TKB#00000320"]), luc, boi: "kt", bam: stableHash, ngayCham,
  };
  eq("yeu cau hop le", kiemTraThayThe(yc), "");
  const kqTT = lapThayThe(yc);
  const spaMoi = kqTT.hoaDon.find((h) => h.id === "hd-spa" && !h.biThayTheBoi)!;
  eq("to SPA ghi them chuyen doi sang", spaMoi.chuyen, ["s0", "a2"]);
  const txSau = [...tx, ...kqTT.giaoDich.map((d) => gd({ ...d } as Partial<Transaction>))];
  const hdSau = ghi(hd, kqTT.hoaDon).filter((h) => !h.biThayTheBoi);
  const pbSau = phanBoGiaoDich(giaoDichBanDuoc(txSau, partners), partners, hdSau);
  eq("khong chuyen nao rot ve chua xuat (tru late,b1,s1)", ids(pbSau.chuaXuat), ["b1", "late", "s1"]);
  const { theoId: sau } = dongTheoHoaDon({ transactions: txSau, products, partners, hoaDon: hdSau });
  eq("BNC con 206 (a1)", tongSL(sau.get("hd-bnc") || []), 206);
  eq("SPA = 48 lon + 164,8 L", tongSL(sau.get("hd-spa") || []), 212.8);
}

/* ---------- 10. Ghi chú đơn nhập sau trên tờ bổ sung ---------- */
{
  const bs = chuyenBoSungCuaTo(moi1[0], pb1.theoHoaDon.get(moi1[0].id) || [], hd1, products);
  eq("to bo sung bao 1 chuyen nhap sau", bs.length, 1);
  eq("ghi so to cu", bs[0]?.soHoaDonCu, "C26TKB#00000313");
  eq("ngay chuyen nhap sau", bs[0]?.ngay, "2026-11-25");
  eq("to #313 khong bi bao", chuyenBoSungCuaTo(hd1[0], pb1.theoHoaDon.get(hd1[0].id) || [], hd1, products).length, 0);
}

/* ---------- 11. Kiểm toàn app 25/12/2026 ---------- */
{
  const to = (id: string, maBp: string, donVi: string, them: Partial<HoaDonGhiNhan>): HoaDonGhiNhan =>
    ({ id, tuNgay: "2026-12-01", denNgay: "2026-12-10", maBp, donVi, soHoaDon: "", ngayHoaDon: "", ...them }) as HoaDonGhiNhan;
  // Hàng dời sang bằng hóa đơn thay thế không tự chui vào tờ khác của đơn vị nhận.
  const spaId = partners.find((p) => p.sapCode === "AA0101")!.id;
  const doi = gd({ id: "tt1", partnerId: spaId, quantity: 50, date: "2026-12-05T08:00:00.000Z", referenceGroupId: "tt-x",
    dieuChinh: { ngayGoc: "2026-12-05", lyDo: "", chungTuGoc: "chuyen-goc" } } as Partial<Transaction>);
  const daPhatHanh = [to("hd-spa9", "AA0101", "SPA", { soHoaDon: "C26TKB#00000400", ngayKetXuat: "2026-12-11", chuyen: ["khac"] })];
  eq("hang doi sang nam o Chua xuat", phanBoGiaoDich([doi], partners, daPhatHanh).chuaXuat.length, 1);
  eq("to nhan co ghi chuyen thi vao to", phanBoGiaoDich([doi], partners, [{ ...daPhatHanh[0], chuyen: ["chuyen-goc"] }]).chuaXuat.length, 0);
  const kieuCu = { ...doi, dieuChinh: { ngayGoc: "2026-12-05", lyDo: "" } } as Transaction;
  eq("dieu chinh kieu cu van theo khoang ngay", phanBoGiaoDich([kieuCu], partners, daPhatHanh).chuaXuat.length, 0);

  // Chuyến còn dòng đi đường thì bị đánh dấu.
  const a = gd({ id: "x1", partnerId: spaId, productId: products[0].id, quantity: 20, referenceGroupId: "cx", date: "2026-12-20T08:00:00.000Z" });
  const b = { ...a, id: "x2", status: "in_transit" } as Transaction;
  const dd = chuyenConDiDuong([a, b]);
  eq("dem dong di duong", dd.get("cx"), 1);
  eq("chuyen bi danh dau", chuyenChuaXuat([a], products, partners, [], dd)[0].conDiDuong, 1);
  eq("chuyen xong thi khong", chuyenChuaXuat([a], products, partners, [], chuyenConDiDuong([a]))[0].conDiDuong, undefined);

  // Mã tờ, tiền tố, số trùng.
  eq("ma con trong", [khoaConTrong("g", new Set()), khoaConTrong("g", new Set(["g", "g-2"]))], ["g", "g-3"]);
  const so = [to("1", "A", "A", { soHoaDon: "C26TKB#00000320", ngayHoaDon: "2026-12-31" }), to("2", "B", "B", { soHoaDon: "C27TKB#00000001", ngayHoaDon: "2027-01-02" })];
  eq("tien to theo to moi nhat", [tienToHoaDon(so, "X#"), tienToHoaDon([], "X#")], ["C27TKB#", "X#"]);
  eq("so ke tiep cua nam moi", soGoiYKeTiep(so, "C27TKB#"), 2);
  eq("trung voi to khac", soHoaDonTrung([{ id: "3", soHoaDon: "c26tkb#00000320" }], so), ["c26tkb#00000320"]);
  eq("trung trong luot luu", soHoaDonTrung([{ id: "3", soHoaDon: "N1" }, { id: "4", soHoaDon: "N1" }], so), ["N1"]);
  eq("sua chinh no thi khong trung", soHoaDonTrung([{ id: "1", soHoaDon: "C26TKB#00000320" }], so), []);
}

console.log(`\n${pass} DUNG / ${fail} SAI`);
process.exit(fail > 0 ? 1 : 0);
