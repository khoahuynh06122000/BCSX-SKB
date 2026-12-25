import { coHaoHut, xetThucNhan } from "../xacNhanDon";

let pass = 0;
let fail = 0;
const eq = (ten: string, a: unknown, b: unknown) => {
  if (JSON.stringify(a) === JSON.stringify(b)) pass++;
  else {
    fail++;
    console.log(`SAI  ${ten}\n     thuc te: ${JSON.stringify(a)}\n     mong doi: ${JSON.stringify(b)}`);
  }
};
const d = (id: string, productId: string, quantity: number, referenceGroupId: string) => ({ id, productId, quantity, referenceGroupId });
const mot = [d("1", "a", 100, "c1"), d("2", "b", 50, "c1")];
const hai = [d("1", "a", 100, "c1"), d("2", "a", 80, "c2"), d("3", "b", 50, "c2")];

eq("khong go gi: duoc", xetThucNhan(mot, {}), null);
eq("mot chuyen hut: duoc", xetThucNhan(mot, { a: 95 }), null);
eq("nhan du hon so xuat: chan", xetThucNhan(mot, { a: 101 })?.loai, "du");
eq("hai chuyen khop so: duoc", xetThucNhan(hai, { a: 180, b: 50 }), null);
eq("hai chuyen cung bia bi hut: chan", [xetThucNhan(hai, { a: 175 })?.loai, xetThucNhan(hai, { a: 175 })?.soChuyen], ["nhieu-chuyen", 2]);
eq("hai chuyen, bia chi mot chuyen co bi hut: duoc", xetThucNhan(hai, { b: 45 }), null);
eq("lech do so thuc: bo qua", xetThucNhan([d("1", "a", 41.2 + 20.6, "c1"), d("2", "a", 20.6, "c2")], { a: 82.4 }), null);

eq("co hut thi phai ghi ly do", [coHaoHut([d("a", "p1", 41.2, "g")], { p1: 40 }), coHaoHut([d("a", "p1", 41.2, "g")], { p1: 41.2 }), coHaoHut([d("a", "p1", 41.2, "g")], {})], [true, false, false]);
console.log(`\n${pass} DUNG / ${fail} SAI`);
process.exit(fail > 0 ? 1 : 0);
