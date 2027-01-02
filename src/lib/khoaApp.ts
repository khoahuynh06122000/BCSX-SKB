/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * KHOÁ APP VÌ DỪNG VẬN HÀNH (02/01/2027): chỉ admin còn vào được.
 *
 * Dữ liệu giữ nguyên, vai trò trong `users` giữ nguyên. Mở lại thì đổi `false`
 * ở ĐÂY và ở `dungVanHanh()` trong firestore.rules rồi đẩy luật: lớp chặn thật
 * là luật, hằng này chỉ để app hiện đúng màn hình và cửa `/api` từ chối sớm.
 * `khoaApp.test.ts` canh hai nơi khớp nhau.
 */
export const DUNG_VAN_HANH: boolean = true;

/** Ngày dừng, hiện trên màn khoá. */
export const NGAY_DUNG = "02/01/2027";

/** Vai trò này có bị chặn vì app đã dừng không. */
export const biKhoaApp = (vaiTro: string, dung = DUNG_VAN_HANH): boolean => dung && vaiTro !== "OWNER";
