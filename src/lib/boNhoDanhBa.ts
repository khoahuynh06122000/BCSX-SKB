import type { NhanSu } from "./danhBa";

/**
 * Danh bạ hơn 800 hồ sơ, mỗi tuần đổi một lần: mở lại màn trong 10 phút thì
 * khỏi đọc lại. Khoá màn, đổi vai trò, đăng xuất phải gọi `xoaBoNhoDanhBa`.
 */
const GIU_MS = 10 * 60_000;
let boNho: { khoa: string; luc: number; ds: NhanSu[] } | null = null;

export function layBoNhoDanhBa(khoa: string): NhanSu[] | null {
  return boNho?.khoa === khoa && Date.now() - boNho.luc < GIU_MS ? boNho.ds : null;
}

export function ghiBoNhoDanhBa(khoa: string, ds: NhanSu[]): void {
  boNho = { khoa, luc: Date.now(), ds };
}

export function xoaBoNhoDanhBa(): void {
  boNho = null;
}
