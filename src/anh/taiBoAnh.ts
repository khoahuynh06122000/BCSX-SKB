/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * TẢI MỘT BỘ ẢNH VỀ MÁY — theo `thuTuNguonAnh` (23/12/2026): thẳng Cloudinary
 * trước, hỏng mới qua trung chuyển của app; thẳng hỏng mà trung chuyển được thì
 * `ghiNhanThangBiChan()` để các tấm sau (và ô ảnh) đi trung chuyển trước. Một
 * tấm lưu thẳng; nhiều tấm gói ZIP xếp nguyên (`taoZip`).
 */

import { ghiNhanThangBiChan, laQuaTrungChuyen, thuTuNguonAnh } from "./duongDan";
import { taoZip } from "./taiVe";

export interface KetQuaTaiBo {
  daTai: number;
  /** Tên những tấm không lấy được. */
  hong: string[];
}

const GIOI_HAN_BYTE = 800 * 1024 * 1024;

/** Đường thẳng Cloudinary không trả lời trong ngần này → coi như bị chặn. */
const HET_GIO_THANG = 15000;

async function layByte(url: string): Promise<Uint8Array> {
  let thangHong = false;
  for (const u of thuTuNguonAnh(url)) {
    const quaApp = laQuaTrungChuyen(u);
    const ngat = new AbortController();
    // Tường lửa có thể thả gói im lặng: chỉ hẹn giờ cho đường thẳng.
    const hen = quaApp ? undefined : setTimeout(() => ngat.abort(), HET_GIO_THANG);
    try {
      const r = await fetch(u, { signal: ngat.signal });
      // Máy chủ đã trả lời → không bị chặn; mạng chậm thì cứ để tải hết thân.
      if (hen) clearTimeout(hen);
      if (r.ok) {
        const du = new Uint8Array(await r.arrayBuffer());
        if (quaApp && thangHong) ghiNhanThangBiChan();
        return du;
      }
      if (!quaApp) thangHong = true;
    } catch {
      if (!quaApp) thangHong = true;
    } finally {
      if (hen) clearTimeout(hen);
    }
  }
  throw new Error("khong tai duoc");
}

function luuBlob(blob: Blob, ten: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = ten;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/**
 * Tải `tep` (tên đã đặt sẵn, có thể kèm thư mục `a/b.jpg`).
 * `tenZip` = tên tệp ZIP khi có hơn một tấm, hoặc khi `luonZip`.
 */
export async function taiBoAnh(
  tep: readonly { ten: string; url: string }[],
  tenZip: string,
  tienDo?: (xong: number, tong: number) => void,
  luonZip = false,
): Promise<KetQuaTaiBo> {
  const duLieu: ({ ten: string; duLieu: Uint8Array } | null)[] = new Array(tep.length).fill(null);
  const hong: string[] = [];
  let ke = 0;
  let xong = 0;
  let tongByte = 0;
  let tran = false;
  const chay = async () => {
    while (ke < tep.length && !tran) {
      const k = ke++;
      try {
        const du = await layByte(tep[k].url);
        tongByte += du.length;
        if (tongByte > GIOI_HAN_BYTE) tran = true;
        else duLieu[k] = { ten: tep[k].ten, duLieu: du };
      } catch {
        hong.push(tep[k].ten);
      }
      tienDo?.(++xong, tep.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, tep.length) }, chay));
  if (tran) throw new Error("Bộ ảnh quá lớn (trên 800 MB). Thu hẹp bộ lọc rồi tải lại.");
  const co = duLieu.filter((x): x is { ten: string; duLieu: Uint8Array } => !!x);
  if (!co.length) return { daTai: 0, hong };
  if (co.length === 1 && tep.length === 1 && !luonZip) {
    luuBlob(new Blob([co[0].duLieu as BlobPart]), co[0].ten.split("/").pop() || co[0].ten);
  } else {
    luuBlob(taoZip(co), tenZip);
  }
  return { daTai: co.length, hong };
}
