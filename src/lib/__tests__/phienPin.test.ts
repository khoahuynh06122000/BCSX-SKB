/** Phiên PIN 12 giờ, cửa API, và ai hủy được số phiếu. */
import { authTimeCuaToken, HAN_PHIEN_PIN_MS, phienCanGo, phienPinMoTuRest } from "../phienPin";
import { duocHuySoPhieu } from "../soPhieu";

let dung = 0;
let sai = 0;
function eq(ten: string, co: unknown, mong: unknown) {
  const ok = JSON.stringify(co) === JSON.stringify(mong);
  ok ? dung++ : sai++;
  console.log(`  ${ok ? "OK " : "SAI"} ${ten}${ok ? "" : ` | co ${JSON.stringify(co)} | mong ${JSON.stringify(mong)}`}`);
}

const nay = Date.parse("2026-12-23T08:00:00Z");
const gio = (truoc: number) => ({ toMillis: () => nay - truoc });
const H = 3600_000;

eq("go phien qua 12 gio, giu phien may khac", phienCanGo({ a: gio(H), b: gio(13 * H), toi: gio(0) }, nay, "toi"), ["b"]);
eq("khong go phien cua minh du da cu", phienCanGo({ toi: gio(20 * H) }, nay, "toi"), []);
eq("khong co phien", phienCanGo(null, nay, "toi"), []);
eq("gia tri la khong phai gio thi go", phienCanGo({ x: null, y: "2026" }, nay, "toi"), ["x", "y"]);
const nhieu = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`p${i}`, gio(i * 60_000)]));
eq("giu 9 phien moi nhat (luat nhan 10)", phienCanGo(nhieu, nay, "toi"), ["p9", "p10", "p11"]);

const token = (than: object) =>
  `x.${Buffer.from(JSON.stringify(than)).toString("base64url")}.y`;
eq("auth_time trong token", authTimeCuaToken(token({ auth_time: 1798012800, sub: "ư" })), "1798012800");
eq("token hong", authTimeCuaToken("abc"), "");
eq("token khong co auth_time", authTimeCuaToken(token({ sub: "u" })), "");

const hs = (luc: string, them: object = {}) => ({
  pinPhien: { mapValue: { fields: { "17": { timestampValue: luc } } } },
  ...them,
});
eq("API: vua mo PIN", phienPinMoTuRest(hs("2026-12-23T07:00:00Z"), "17", nay), true);
eq("API: dung 12 gio la het", phienPinMoTuRest(hs(new Date(nay - HAN_PHIEN_PIN_MS).toISOString()), "17", nay), false);
eq("API: phien cua may khac", phienPinMoTuRest(hs("2026-12-23T07:00:00Z"), "18", nay), false);
eq("API: PIN tam chua doi", phienPinMoTuRest(hs("2026-12-23T07:00:00Z", { pinMustChange: { booleanValue: true } }), "17", nay), false);
eq("API: ho so khong co phien", phienPinMoTuRest({}, "17", nay), false);
eq("API: thieu ho so", phienPinMoTuRest(undefined, "17", nay), false);
eq("API: thieu auth_time", phienPinMoTuRest(hs("2026-12-23T07:00:00Z"), "", nay), false);
eq("API: gio hong", phienPinMoTuRest(hs("abc"), "17", nay), false);

eq("huy so: ke toan", duocHuySoPhieu({}, "u1", "KE_TOAN"), true);
eq("huy so: admin", duocHuySoPhieu({ createdByUid: "u2" }, "u1", "OWNER"), true);
eq("huy so: chinh nguoi lap", duocHuySoPhieu({ createdByUid: "u1" }, "u1", "SAN_XUAT"), true);
eq("huy so: nguoi khac lap", duocHuySoPhieu({ createdByUid: "u2" }, "u1", "SAN_XUAT"), false);
eq("huy so: phieu cu khong ghi nguoi lap", duocHuySoPhieu({}, "u1", "SAN_XUAT"), false);
eq("huy so: chua dang nhap", duocHuySoPhieu({}, undefined, "SAN_XUAT"), false);

console.log(`\n${dung} DUNG / ${sai} SAI`);
if (sai) process.exit(1);
