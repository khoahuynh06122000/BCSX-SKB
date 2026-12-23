/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Phép tính thuần của phiên PIN — dùng chung cho app, API và test. */

/** Khớp `phienPinMo()` trong firestore.rules. */
export const HAN_PHIEN_PIN_MS = 12 * 60 * 60 * 1000;
/** Luật nhận tối đa 10 phiên; chừa một chỗ cho phiên đang mở. */
const TOI_DA_PHIEN_CU = 9;

type Gio = { toMillis(): number };
const mili = (g: unknown) =>
  typeof (g as Gio | null)?.toMillis === "function" ? (g as Gio).toMillis() : 0;

/** Khoá các phiên nên gỡ khi mở phiên mới `tru`: hết hạn, hoặc quá nhiều. */
export function phienCanGo(
  phien: Record<string, unknown> | null | undefined,
  bayGio: number,
  tru: string,
): string[] {
  const khac = Object.entries(phien || {})
    .filter(([k]) => k !== tru)
    .sort((a, b) => mili(b[1]) - mili(a[1]));
  return khac
    .filter(([, g], i) => mili(g) + HAN_PHIEN_PIN_MS <= bayGio || i >= TOI_DA_PHIEN_CU)
    .map(([k]) => k);
}

/** `auth_time` trong ID token (token đã được Google xác minh trước đó). */
export function authTimeCuaToken(idToken: string): string {
  try {
    const than = idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const at = JSON.parse(atob(than)).auth_time;
    return Number.isFinite(at) ? String(at) : "";
  } catch {
    return "";
  }
}

/**
 * Hồ sơ `users/{uid}` (dạng Firestore REST) đã mở phiên PIN cho lần đăng nhập
 * này chưa. Thiếu gì, đọc không ra gì cũng là CHƯA.
 */
export function phienPinMoTuRest(fields: any, authTime: string, bayGio: number): boolean {
  if (!authTime || fields?.pinMustChange?.booleanValue === true) return false;
  const luc = fields?.pinPhien?.mapValue?.fields?.[authTime]?.timestampValue;
  const ms = luc ? Date.parse(luc) : NaN;
  return Number.isFinite(ms) && bayGio < ms + HAN_PHIEN_PIN_MS;
}
