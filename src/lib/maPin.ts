/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * MÃ ĐẶT LẠI PIN GỬI VỀ EMAIL (24/12/2026) — phép tính dùng chung cho app, API
 * và test. Luật Firestore (`khopMa`, `pin_ma`) tính lại y như vậy: sửa ở đây là
 * phải sửa bên đó.
 */

/** Mã sống 15 phút kể từ lúc xin. */
export const MA_SONG_PHUT = 15;
/** Hai lần xin cách nhau ít nhất 60 giây. */
export const XIN_LAI_MS = 60 * 1000;
export const MA_MOI_NGAY = 5;
const NGAY_MS = 24 * 60 * 60 * 1000;

export const laMaPin = (s: string | null | undefined): s is string => /^\d{6}$/.test(s || "");

/** Chuỗi đem băm SHA-256. `luc` = giờ xin mã theo máy chủ Firestore, mili giây. */
export const chuoiTinhMa = (khoa: string, uid: string, luc: number) => `${khoa}|${uid}|${luc}`;

/** 6 chữ số đầu tiên trong mã băm (dạng hex). */
export const maTuBam = (hex: string) => hex.replace(/[A-Fa-f]/g, "").slice(0, 6);

/** Mã trên địa chỉ trang mà liên kết trong thư mở ra (`/?ma-pin=123456`). */
export function maTuDiaChi(search: string): string {
  const ma = new URLSearchParams(search).get("ma-pin");
  return laMaPin(ma) ? ma : "";
}

export interface LanXinMa {
  luc: number;
  /** Đầu cửa sổ 24 giờ đang đếm. */
  dau: number;
  so: number;
}

/**
 * Xin thêm mã được không. `moiNgay` = mở cửa sổ đếm 24 giờ mới; `cho` = còn
 * phải chờ bao nhiêu mili giây.
 */
export function xetXinMa(
  cu: LanXinMa | null,
  bayGio: number,
): { duoc: true; so: number; moiNgay: boolean } | { duoc: false; cho: number; hetLuot: boolean } {
  if (!cu) return { duoc: true, so: 1, moiNgay: true };
  const choLai = cu.luc + XIN_LAI_MS - bayGio;
  if (choLai >= 0) return { duoc: false, cho: choLai, hetLuot: false };
  const choNgay = cu.dau + NGAY_MS - bayGio;
  if (choNgay < 0) return { duoc: true, so: 1, moiNgay: true };
  if (cu.so >= MA_MOI_NGAY) return { duoc: false, cho: choNgay, hetLuot: true };
  return { duoc: true, so: cu.so + 1, moiNgay: false };
}
