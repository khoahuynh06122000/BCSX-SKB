import { createHash } from "node:crypto";
import { chuoiTinhMa, laMaPin, maTuBam, maTuDiaChi, xetXinMa } from "../maPin";

let hong = 0;
const la = (ten: string, a: unknown, b: unknown) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) hong++;
  console.log(`${ok ? "OK " : "HONG "} ${ten}${ok ? "" : ` | ra ${JSON.stringify(a)}, mong ${JSON.stringify(b)}`}`);
};

// Cùng số liệu với agent/thu_luat/pin.py — lệch là app và luật tính ra hai mã khác nhau.
const bam = createHash("sha256").update(chuoiTinhMa("c".repeat(64), "A", 1_766_476_800_000)).digest("hex");
la("mã là 6 chữ số", laMaPin(maTuBam(bam)), true);
la("chữ hoa, chữ thường ra cùng mã", maTuBam(bam.toUpperCase()), maTuBam(bam));
la("chỉ lấy chữ số, đúng thứ tự", maTuBam("a1b2C3d4e5f6a7"), "123456");

la("địa chỉ có mã", maTuDiaChi("?ma-pin=482913"), "482913");
la("địa chỉ không có mã", maTuDiaChi("?x=1"), "");
la("mã lạ trên địa chỉ bị bỏ", maTuDiaChi("?ma-pin=<b>1</b>"), "");

const T = 1_000_000_000_000, H = 3_600_000;
la("lần đầu", xetXinMa(null, T), { duoc: true, so: 1, moiNgay: true });
la("chưa đủ 60 giây", xetXinMa({ luc: T - 20_000, dau: T - 20_000, so: 1 }, T), { duoc: false, cho: 40_000, hetLuot: false });
la("sau 60 giây", xetXinMa({ luc: T - 61_000, dau: T - 61_000, so: 1 }, T), { duoc: true, so: 2, moiNgay: false });
la("đủ 5 mã trong ngày", xetXinMa({ luc: T - H, dau: T - 2 * H, so: 5 }, T), { duoc: false, cho: 22 * H, hetLuot: true });
la("qua 24 giờ đếm lại", xetXinMa({ luc: T - 25 * H, dau: T - 26 * H, so: 5 }, T), { duoc: true, so: 1, moiNgay: true });

if (hong) {
  console.error(`${hong} ca hỏng`);
  process.exit(1);
}
