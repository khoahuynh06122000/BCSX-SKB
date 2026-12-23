/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Đường dẫn ảnh thu nhỏ của Cloudinary — phép tính thuần.
 *
 * Cloudinary nhận phép biến đổi ngay trong đường dẫn, chen sau `/upload/`:
 *   .../image/upload/v1789640255/abc.jpg
 *   .../image/upload/f_auto,q_auto,w_400,c_limit/v1789640255/abc.jpg
 * `c_limit` chỉ thu nhỏ, không phóng to.
 */

const MOC = "/image/upload/";

/** Chuẩn hoá URL ảnh (bỏ khoảng trắng thừa, nâng `http://res.cloudinary.com` -> `https://`). */
export function chuanHoaUrlAnh(url: string): string {
  const u = String(url ?? "").trim();
  return u.replace(/^http:\/\/(res\.cloudinary\.com\/)/i, "https://$1");
}

/**
 * Bản thu nhỏ rộng tối đa `rong` px (`f_auto,q_auto,w_N,c_limit`).
 * Không phải ảnh Cloudinary gốc thì trả nguyên — không dựng đường dẫn sai.
 */
export function anhThuNho(url: string, rong = 400): string {
  const u = chuanHoaUrlAnh(url);
  if (!/^https:\/\/res\.cloudinary\.com\//i.test(u)) return u;
  const i = u.indexOf(MOC);
  if (i < 0) return u;
  const sau = u.slice(i + MOC.length);
  const khuc = sau.split("/")[0] ?? "";
  // Đã có phép biến đổi rồi thì để yên, không chồng hai tầng.
  if (!/^v\d+$/.test(khuc) && (khuc.includes("_") || khuc.includes(","))) return u;
  return `${u.slice(0, i + MOC.length)}f_auto,q_auto,w_${Math.max(1, Math.trunc(rong))},c_limit/${sau}`;
}

/**
 * TRUNG CHUYỂN ẢNH QUA DOMAIN APP (`/api/anh/xem/...`).
 *
 * Mạng văn phòng Sun World chặn `res.cloudinary.com`, nên máy kế toán thấy
 * Firestore tải đủ mà ảnh nào cũng "Lỗi mạng / bị chặn". Trình duyệt gọi
 * đường dẫn cùng domain app; Vercel (luật `rewrites` trong `vercel.json`) và
 * `server.ts` lúc chạy tại máy đi lấy ảnh ở Cloudinary thay.
 *
 * Chỉ nhận ảnh thuộc kho của app — `KHO_ANH` phải khớp `vercel.json`. Ảnh kho
 * khác, ảnh trên máy (`blob:`, `data:`) thì trả nguyên. Phép biến đổi
 * (`f_auto,w_400…`) nằm trong đường dẫn nên đi qua nguyên vẹn.
 */
export const KHO_ANH = "zjtjeyqd";
export const GOC_TRUNG_CHUYEN = "/api/anh/xem/";

export function quaTrungChuyen(url: string): string {
  const u = chuanHoaUrlAnh(url);
  const tienTo = `https://res.cloudinary.com/${KHO_ANH}${MOC}`;
  if (!u.toLowerCase().startsWith(tienTo.toLowerCase())) return u;
  const sau = u.slice(tienTo.length);
  return sau ? GOC_TRUNG_CHUYEN + sau : u;
}

/** Đường này có đi qua trung chuyển của app (tốn lượt gọi + băng thông Vercel) không. */
export function laQuaTrungChuyen(url: string): boolean {
  return String(url ?? "").startsWith(GOC_TRUNG_CHUYEN);
}

/*
 * ĐI THẲNG CLOUDINARY TRƯỚC, TRUNG CHUYỂN CHỈ LÀ ĐƯỜNG DỰ PHÒNG (23/12/2026).
 *
 * Trước đây mọi ảnh đi qua `/api/anh/xem` — mỗi tấm là một lượt gọi + băng
 * thông Vercel; gói miễn phí từng bị khoá (402, 29/11). Nay máy nào tải thẳng
 * được thì không chạm Vercel. Máy bị tường lửa chặn `res.cloudinary.com`
 * (máy kế toán văn phòng) hỏng tấm đầu ở đường thẳng, lùi sang trung chuyển —
 * lúc đó hỏi thẳng Cloudinary một câu ngắn (`xacMinhThangBiChan`): không ai trả
 * lời thì cả phiên đi trung chuyển trước, không bắt mỗi tấm thử thẳng rồi chờ.
 * Mạng CHẬM thì câu hỏi ngắn vẫn được trả lời, nên không bị coi là chặn.
 *
 * Chỉ nhớ trong bộ nhớ trang (tải lại trang là thử thẳng lại): máy xách tay đổi
 * mạng văn phòng ↔ 4G thì tự đúng lại.
 */
let thangBiChan = false;
const nguoiTheoDoi = new Set<() => void>();

/** Phiên này đã thấy đường thẳng Cloudinary bị chặn chưa. */
export function duongThangBiChan(): boolean {
  return thangBiChan;
}

/** Báo cho các ô ảnh đang mở biết khi vừa phát hiện bị chặn. Trả hàm gỡ. */
export function theoDoiThangBiChan(bao: () => void): () => void {
  nguoiTheoDoi.add(bao);
  return () => nguoiTheoDoi.delete(bao);
}

const HET_GIO_HOI_THANG = 8000;
let dangHoi: Promise<void> | null = null;

/**
 * Đường thẳng vừa hỏng mà trung chuyển tải được → hỏi thẳng Cloudinary bằng
 * HEAD (không tải thân ảnh). Có câu trả lời, kể cả 404 → máy không bị chặn, chỉ
 * là mạng chậm hoặc tấm đó lỗi. Không ai trả lời → bị chặn. Nhiều tấm cùng hỏng
 * thì chỉ hỏi một lần.
 */
export function xacMinhThangBiChan(url: string): Promise<void> {
  if (thangBiChan) return Promise.resolve();
  dangHoi ??= (async () => {
    const ngat = new AbortController();
    const hen = setTimeout(() => ngat.abort(), HET_GIO_HOI_THANG);
    try {
      await fetch(chuanHoaUrlAnh(url), { method: "HEAD", cache: "no-store", signal: ngat.signal });
    } catch {
      thangBiChan = true;
      nguoiTheoDoi.forEach((bao) => bao());
    } finally {
      clearTimeout(hen);
      dangHoi = null;
    }
  })();
  return dangHoi;
}

/**
 * Thứ tự các đường thử cho MỘT tấm ảnh (đã bỏ trùng).
 *
 * `rong > 0` và là ảnh Cloudinary thì bản thu nhỏ đứng trước ảnh gốc. Ảnh
 * không thuộc kho app (`blob:`, `data:`, kho khác) chỉ có đúng một đường.
 *
 *   chưa thấy chặn:  nhỏ-thẳng → nhỏ-qua-app → gốc-thẳng → gốc-qua-app
 *   đã thấy chặn:    nhỏ-qua-app → gốc-qua-app → nhỏ-thẳng → gốc-thẳng
 */
export function thuTuNguonAnh(
  url: string,
  rong = 0,
  biChan = thangBiChan,
): string[] {
  const goc = chuanHoaUrlAnh(url);
  if (!goc) return [];
  const nho = rong > 0 ? anhThuNho(goc, rong) : goc;
  const thang = nho === goc ? [goc] : [nho, goc];
  const quaApp = thang.map(quaTrungChuyen);
  const thu = biChan
    ? [...quaApp, ...thang]
    : thang.flatMap((u, i) => [u, quaApp[i]]);
  return thu.filter((u, i) => u && thu.indexOf(u) === i);
}
