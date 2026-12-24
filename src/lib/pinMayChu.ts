/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * MÃ PIN DO MÁY CHỦ KIỂM (23/12/2026 — bài học từ app Kiểm kê).
 *
 * Trước đây mã băm PIN nằm trong `users/{uid}`, trình duyệt tải về rồi tự kết
 * luận đúng / sai. Ai ngồi trước máy đã đăng nhập Google đều đọc được mã băm
 * (6 số dò ngoại tuyến là ra) và bỏ qua được màn khoá. Nay:
 *
 *   `pin_bi_mat/{uid}` mã băm — KHÔNG AI đọc được, kể cả admin.
 *   `pin_thu/{uid}`    lượt thử — không ai đọc được.
 *   `users/{uid}.pinPhien[<auth_time>]` giờ mở phiên, 12 giờ hết hạn. Luật
 *                      Firestore đòi phiên này mới cho đọc / ghi dữ liệu.
 *
 * Thử PIN là HAI giao dịch, thứ tự do luật ép: (1) giành lượt — đếm sai +1 kèm
 * mã đoán; (2) mở phiên — máy chủ chỉ nhận khi mã đoán đúng. Trình duyệt biết
 * đúng / sai qua việc (2) được nhận hay bị từ chối.
 *
 * Mọi lệnh có mã băm đi bằng `runTransaction`: ghi thường sẽ xếp hàng trong
 * IndexedDB, tức là để mã băm nằm lại trên máy.
 */

import {
  auth,
  daGhiHet,
  db,
  deleteField,
  doc,
  getDocFromServer,
  increment,
  runTransaction,
  serverTimestamp,
} from "../firebase";
import type { UserProfile } from "../types";
import { generatePinSalt, hashPin, PIN_MAX_ATTEMPTS } from "./pin";
import { phienCanGo } from "./phienPin";

/** Khoá phiên = `auth_time` của lần đăng nhập Google này (mỗi máy một khoá). */
export async function khoaPhien(): Promise<string> {
  const u = auth.currentUser;
  const at = u ? (await u.getIdTokenResult()).claims.auth_time : undefined;
  if (!at) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  return String(at);
}

/** Tài khoản đã đặt PIN chưa (kể cả kiểu cũ chưa chuyển). */
export const daCoPin = (hs: UserProfile | null | undefined): boolean =>
  !!(hs?.pinCo || hs?.pinHash);

const biTuChoi = (e: any) => e?.code === "permission-denied";
const refHoSo = (uid: string) => doc(db, "users", uid);
const refThu = (uid: string) => doc(db, "pin_thu", uid);
const refBiMat = (uid: string) => doc(db, "pin_bi_mat", uid);
/** Lệnh đóng phiên đang chạy dở: mở phiên phải đợi, kẻo bị đóng nhầm ngay sau. */
let dangDong: Promise<void> = Promise.resolve();
const refMa = (uid: string) => doc(db, "pin_ma", uid);
const luotSach = () => ({ lan: 0, doan: "", luc: serverTimestamp() });

/**
 * Đặt PIN mới cho CHÍNH MÌNH và mở phiên luôn (các máy khác phải nhập lại).
 * Luật chỉ nhận khi: chưa từng có PIN, đang mang PIN tạm đã mở phiên, vừa nhập
 * đúng PIN cũ, hoặc vừa gõ đúng mã gửi về email (`quaMa`: dùng xong bỏ mã đi).
 */
export async function datPin(pin: string, quaMa = false): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  await dangDong;
  const khoa = await khoaPhien();
  const pinSalt = generatePinSalt();
  const bam = await hashPin(pin, uid, pinSalt);
  await runTransaction(db, async (tx) => {
    tx.update(refHoSo(uid), {
      pinHash: deleteField(),
      pinSalt,
      pinCo: true,
      pinUpdatedAt: new Date().toISOString(),
      pinFailCount: 0,
      pinLocked: false,
      pinMustChange: false,
      pinPhien: { [khoa]: serverTimestamp() },
    });
    tx.set(refBiMat(uid), { bam, luc: serverTimestamp() });
    tx.set(refThu(uid), luotSach());
    if (quaMa) tx.update(refMa(uid), { doan: "" });
  });
}

/* ---- Quên PIN: mã 6 số gửi về email (xem api/pin/ma.ts, src/lib/maPin.ts) ---- */

async function goiApiMa(body: object): Promise<Response> {
  const u = auth.currentUser;
  if (!u) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  return fetch("/api/pin/ma", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await u.getIdToken()}` },
    body: JSON.stringify(body),
  });
}

/** Xin gửi mã về email đang đăng nhập. Trả câu lỗi, null khi thư đã gửi. */
export async function guiMaPin(): Promise<string | null> {
  const r = await goiApiMa({});
  if (r.ok) return null;
  const loi = await r.json().catch(() => null);
  return loi?.error || "Chưa gửi được mã. Thử lại sau ít phút.";
}

/** Gõ mã trong thư: tốn một lượt rồi máy chủ mới cho biết đúng sai. */
export async function goMaPin(ma: string): Promise<"dung" | "sai" | "het"> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  try {
    await runTransaction(db, async (tx) => {
      tx.update(refMa(uid), { lan: increment(1), doan: ma });
    });
  } catch (e) {
    if (biTuChoi(e)) return "het";
    throw e;
  }
  try {
    await getDocFromServer(doc(db, "pin_ma", uid, "dung", "x"));
    return "dung";
  } catch (e) {
    if (biTuChoi(e)) return "sai";
    throw e;
  }
}

/** Admin vừa mở khoá màn: để máy chủ cất bí mật chung, có nó mới gửi mã được. */
export function caiMaMail(): void {
  goiApiMa({ cai: true })
    .then((r) => r.ok || console.warn("Chua cai duoc ma dat lai PIN qua email:", r.status))
    .catch((e) => console.warn("Chua cai duoc ma dat lai PIN qua email:", e));
}

export type KetQuaThuPin =
  | { kq: "dung"; phaiDoi: boolean }
  | { kq: "sai"; conLai: number }
  | { kq: "khoa" }
  | { kq: "chua-dat" };

/**
 * Thử PIN với máy chủ. Lỗi mạng thì ném ra — không bao giờ coi là đúng.
 * Có `pinMoi` thì đúng PIN cũ là đổi sang PIN mới luôn (cùng một lượt thử).
 */
export function thuPin(pin: string, pinMoi?: string): Promise<KetQuaThuPin> {
  return motLuot(pin, pinMoi, 2);
}

/**
 * Bị từ chối mà số lần sai trên máy chủ khác số mình vừa ghi = máy khác (cùng
 * tài khoản) thử xen vào giữa: chưa kết luận đúng / sai được, phải thử lại.
 */
async function biXenNgang(uid: string, soMinhGhi: number): Promise<"khoa" | "xen" | "khong"> {
  const hs = (await getDocFromServer(refHoSo(uid))).data() as UserProfile | undefined;
  if (hs?.pinLocked) return "khoa";
  return Number(hs?.pinFailCount || 0) === soMinhGhi ? "khong" : "xen";
}

async function motLuot(pin: string, pinMoi: string | undefined, conThu: number): Promise<KetQuaThuPin> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  await dangDong;
  const khoa = await khoaPhien();
  const hs = (await getDocFromServer(refHoSo(uid))).data() as UserProfile | undefined;
  if (!hs || !daCoPin(hs)) return { kq: "chua-dat" };
  if (hs.pinLocked) return { kq: "khoa" };

  const doan = await hashPin(pin, uid, hs.pinSalt);
  const lan = Math.min(PIN_MAX_ATTEMPTS, Math.max(0, Number(hs.pinFailCount || 0)) + 1);

  // (1) Giành lượt TRƯỚC khi biết đúng sai.
  try {
    await runTransaction(db, async (tx) => {
      tx.set(refThu(uid), { lan: increment(1), doan, luc: serverTimestamp() }, { merge: true });
      tx.update(refHoSo(uid), { pinFailCount: lan, pinLocked: lan >= PIN_MAX_ATTEMPTS });
    });
  } catch (e) {
    if (!biTuChoi(e)) throw e;
    // Máy chủ không cho thêm lượt: hết 5 lượt, hoặc máy khác vừa thử cùng lúc.
    if ((await biXenNgang(uid, lan - 1)) !== "xen") return { kq: "khoa" };
    if (conThu > 0) return motLuot(pin, pinMoi, conThu - 1);
    throw new Error("Máy khác cũng đang nhập mã PIN của tài khoản này. Thử lại sau vài giây.");
  }

  // (2) Mở phiên — chỉ qua khi mã đoán đúng.
  try {
    if (pinMoi || (hs.pinHash && !hs.pinMustChange)) {
      // Đổi PIN, hoặc tài khoản kiểu cũ: đặt lại bí mật bằng muối mới và gỡ mã
      // băm khỏi hồ sơ.
      await datPin(pinMoi || pin);
    } else {
      await runTransaction(db, async (tx) => {
        tx.update(refHoSo(uid), {
          pinFailCount: 0,
          pinLocked: false,
          // Chỉ chạm từng khoá: ghi đè cả bảng thì làm rơi phiên máy khác vừa mở.
          ...Object.fromEntries(
            phienCanGo(hs.pinPhien, Date.now(), khoa).map((k) => [`pinPhien.${k}`, deleteField()]),
          ),
          [`pinPhien.${khoa}`]: serverTimestamp(),
        });
        tx.set(refThu(uid), luotSach());
      });
    }
    return { kq: "dung", phaiDoi: !!hs.pinMustChange };
  } catch (e) {
    if (!biTuChoi(e)) throw e;
    if (lan >= PIN_MAX_ATTEMPTS) return { kq: "khoa" };
    const xen = await biXenNgang(uid, lan);
    if (xen === "khoa") return { kq: "khoa" };
    if (xen === "xen" && conThu > 0) return motLuot(pin, pinMoi, conThu - 1);
    return { kq: "sai", conLai: PIN_MAX_ATTEMPTS - lan };
  }
}

async function dongPhien(hoSo: UserProfile | null | undefined): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !hoSo?.pinPhien || hoSo.uid !== uid) return;
  const khoa = await khoaPhien();
  if (!hoSo.pinPhien[khoa]) return;
  await runTransaction(db, async (tx) => {
    tx.update(refHoSo(uid), { [`pinPhien.${khoa}`]: deleteField() });
  });
}

const chayDong = (viec: Promise<void>): Promise<void> =>
  (dangDong = viec.catch((e) => console.warn("Chua dong duoc phien PIN:", e)));

/**
 * Đăng xuất: đóng phiên PIN của lần đăng nhập này. Hỏng / chậm thì bỏ qua sau
 * 1,5 giây. Gọi SAU khi chờ ghi xong — đóng trước thì lệnh ghi còn xếp hàng bị
 * máy chủ từ chối.
 */
export async function dongPhienPin(hoSo: UserProfile | null | undefined): Promise<void> {
  await Promise.race([chayDong(dongPhien(hoSo)), new Promise((r) => setTimeout(r, 1500))]);
}

/**
 * Vừa tải lại trang: phiên cũ còn mở trên máy chủ dù màn đang đòi PIN → đóng.
 * Giữ nguyên khi thẻ khác đang làm việc, hoặc còn lệnh ghi chưa lên máy chủ.
 */
export function dongPhienSauTaiLai(hoSo: UserProfile): void {
  void chayDong(
    (async () => {
      if ((await coTheKhacDangMo()) || !(await daGhiHet())) return;
      await dongPhien(hoSo);
    })(),
  );
}

const TEN_KHOA_TAB = "skb-pin-dang-mo";

/** Giữ dấu "thẻ này đang mở app" tới khi gọi hàm trả về. */
export function giuDauDangMo(): () => void {
  if (typeof navigator === "undefined" || !navigator.locks) return () => {};
  let tha = () => {};
  const cho = new Promise<void>((r) => (tha = r));
  void navigator.locks.request(TEN_KHOA_TAB, { mode: "shared" }, () => cho).catch(() => {});
  return () => tha();
}

/** Có thẻ khác trên trình duyệt này đang mở app không (không biết thì coi là có). */
async function coTheKhacDangMo(): Promise<boolean> {
  try {
    const q = await navigator.locks.query();
    return !!q.held?.some((k) => k.name === TEN_KHOA_TAB);
  } catch {
    return true;
  }
}

/** Admin cấp PIN tạm cho NGƯỜI KHÁC: mở khoá, đóng mọi phiên đang mở của họ. */
export async function capPinTam(uid: string, pin: string, phaiDoi: boolean): Promise<void> {
  const pinSalt = generatePinSalt();
  const bam = await hashPin(pin, uid, pinSalt);
  await runTransaction(db, async (tx) => {
    tx.update(refHoSo(uid), {
      pinHash: deleteField(),
      pinSalt,
      pinCo: true,
      pinUpdatedAt: new Date().toISOString(),
      pinFailCount: 0,
      pinLocked: false,
      pinMustChange: phaiDoi,
      pinPhien: {},
    });
    tx.set(refBiMat(uid), { bam, luc: serverTimestamp() });
    tx.set(refThu(uid), luotSach());
  });
}

/** Admin xoá PIN của NGƯỜI KHÁC để họ tự đặt lại. */
export async function xoaPin(uid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    tx.update(refHoSo(uid), {
      pinHash: deleteField(),
      pinSalt: null,
      pinCo: false,
      pinUpdatedAt: new Date().toISOString(),
      pinFailCount: 0,
      pinLocked: false,
      pinMustChange: false,
      pinPhien: {},
    });
    tx.delete(refBiMat(uid));
    tx.delete(refThu(uid));
  });
}

/** Admin xoá tài khoản: hồ sơ và bí mật PIN đi cùng nhau. */
export async function xoaTaiKhoan(uid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    tx.delete(refBiMat(uid));
    tx.delete(refThu(uid));
    tx.delete(refMa(uid));
    tx.delete(refHoSo(uid));
  });
}
