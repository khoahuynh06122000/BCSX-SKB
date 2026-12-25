/**
 * Nhớ là đang chờ mã PIN gửi về email, để tải lại trang (điện thoại chuyển sang
 * hộp thư rồi quay lại hay bị tải lại) vẫn thấy ô gõ mã. Chỉ nhớ LÀ ĐANG CHỜ,
 * không nhớ mã; hết 15 phút như mã thì thôi.
 */
import { MA_SONG_PHUT } from "./maPin";

const KHOA = "skb-cho-ma-pin";
const SONG_MS = MA_SONG_PHUT * 60_000;

export function nhoChoMa(uid: string): void {
  try {
    sessionStorage.setItem(KHOA, JSON.stringify({ uid, luc: Date.now() }));
  } catch {
    /* trình duyệt chặn thì thôi */
  }
}

export function quenChoMa(): void {
  try {
    sessionStorage.removeItem(KHOA);
  } catch {
    /* như trên */
  }
}

/** Lúc gửi mã (ms) nếu tài khoản này đang chờ mã còn hạn, không thì 0. */
export function dangChoMa(uid: string): number {
  try {
    const luc = Date.now();
    const v = JSON.parse(sessionStorage.getItem(KHOA) || "null");
    return v?.uid === uid && luc - v.luc >= 0 && luc - v.luc < SONG_MS ? v.luc : 0;
  } catch {
    return 0;
  }
}
