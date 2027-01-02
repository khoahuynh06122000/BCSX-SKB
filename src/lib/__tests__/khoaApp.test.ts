import fs from "node:fs";
import { DUNG_VAN_HANH, biKhoaApp } from "../khoaApp";
import { VAI_TRO_NGHE } from "../bangNghe";

let pass = 0, fail = 0;
const eq = (ten: string, a: unknown, b: unknown) => {
  if (JSON.stringify(a) === JSON.stringify(b)) pass++;
  else { fail++; console.log(`  SAI ${ten}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); }
};

const luat = /function dungVanHanh\(\) \{\s*return (true|false);/.exec(fs.readFileSync("firestore.rules", "utf8"));
eq("luat va app cung mot trang thai khoa", luat?.[1], String(DUNG_VAN_HANH));
eq("dang khoa: chi admin vao", [...VAI_TRO_NGHE, "PENDING"].filter((v) => !biKhoaApp(v, true)), ["OWNER"]);
eq("mo lai: khong ai bi chan o day", [...VAI_TRO_NGHE, "PENDING"].filter((v) => biKhoaApp(v, false)), []);

console.log(`\n${pass} DUNG / ${fail} SAI`);
process.exit(fail > 0 ? 1 : 0);
