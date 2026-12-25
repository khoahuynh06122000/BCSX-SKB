/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * BỘ ĐO LƯỢT GỌI FIREBASE — đếm thật, không ước tính.
 *
 * Rủi ro "sập trong một ngày" của app nằm ở LƯỢT ĐỌC, không ở dung lượng: mỗi
 * lần mở app là đọc TRỌN các bảng, nên một ngày nhiều người mở, tải lại nhiều
 * lần là số lượt đọc phình theo cấp nhân.
 *
 * ĐƠN VỊ (25/12/2026): cơ sở dữ liệu là bản ENTERPRISE, Google tính theo KHỐI
 * 4 KB dữ liệu đọc, KHÔNG theo số dòng (1.907 giao dịch ≈ 224 đơn vị). Trước đó
 * app đếm dòng nên báo giả, mà lại bỏ sót những lần mở lại app khi máy còn bộ
 * đệm. Cách tính nay:
 *
 *   · Mở một bảng                 → dung lượng cả bảng / 4 KB (ít nhất 1)
 *   · Mở lại trong 30 phút        → chỉ tính dòng đã đổi (ít nhất 1)
 *   · Bảng đang mở có dòng đổi    → mỗi dòng thêm / sửa 1
 *   · Tiếng vọng của chính lệnh ghi vừa gửi (chưa lên máy chủ) → không tính
 *
 * Số THẬT do Google tính nằm ở `do_luong/google`, bot 17h chép về mỗi ngày
 * (`so_google` trong agent/canh_bao.py) — hai số lệch nhau nhiều là bộ đo sai.
 *
 * Mỗi máy cộng dồn rồi vài phút gửi lên một lần vào `do_luong/<ngày>`, nên
 * admin thấy TỔNG của mọi người, mọi máy trong ngày.
 *
 * NGÀY TÍNH THEO GIỜ MỸ (Los Angeles), vì hạn mức Firestore đặt lại lúc nửa
 * đêm giờ đó — tức 14h hoặc 15h chiều giờ Việt Nam tuỳ mùa. Đếm theo ngày Việt
 * Nam thì con số sẽ lệch khỏi chính cái hạn mức nó đem ra so.
 */

export type LoaiGoi = "doc" | "ghi" | "xoa";

export interface SoLuot {
  doc: number;
  ghi: number;
  xoa: number;
}

/**
 * Hạn mức miễn phí mỗi ngày của Firestore bản Enterprise: 50.000 đơn vị đọc,
 * 40.000 đơn vị ghi (xoá tính chung với ghi).
 */
export const MOC_THAM_CHIEU: SoLuot = { doc: 50_000, ghi: 40_000, xoa: 40_000 };

/** Bảng Firestore lưu bộ đo. */
export const KHO_DO_LUONG = "do_luong";

const VUNG_GIO_HAN_MUC = "America/Los_Angeles";

function phanNgay(now: Date): { y: string; m: string; d: string; h: number; p: number } {
  const ph = new Intl.DateTimeFormat("en-CA", {
    timeZone: VUNG_GIO_HAN_MUC,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const lay = (t: string) => ph.find((x) => x.type === t)?.value ?? "0";
  return { y: lay("year"), m: lay("month"), d: lay("day"), h: Number(lay("hour")), p: Number(lay("minute")) };
}

/** Ngày của hạn mức, `yyyy-MM-dd` theo giờ Los Angeles. */
export function ngayHanMuc(now: Date = new Date()): string {
  const { y, m, d } = phanNgay(now);
  return `${y}-${m}-${d}`;
}

/** Số phút đã trôi qua trong ngày hạn mức. */
export function phutDaQua(now: Date = new Date()): number {
  const { h, p } = phanNgay(now);
  return h * 60 + p;
}

/** N ngày hạn mức gần nhất, mới nhất trước. */
export function cacNgayGanNhat(n: number, now: Date = new Date()): string[] {
  const ra: string[] = [];
  for (let i = 0; ra.length < n && i < n * 2; i++) {
    const k = ngayHanMuc(new Date(now.getTime() - i * 86_400_000));
    if (!ra.includes(k)) ra.push(k);
  }
  return ra;
}

export type MucDo = "an-toan" | "chu-y" | "nguy";

/** Dưới 50% là an toàn, 50–80% là chú ý, từ 80% là nguy. */
export function mucDo(daDung: number, moc: number): MucDo {
  if (moc <= 0) return "an-toan";
  const t = daDung / moc;
  return t >= 0.8 ? "nguy" : t >= 0.5 ? "chu-y" : "an-toan";
}

/**
 * Dự báo cuối ngày nếu cứ giữ nhịp hiện tại.
 *
 * Chưa đủ 6 tiếng thì trả `null`, không dự báo: ngày hạn mức bắt đầu lúc 14–15h
 * giờ VN, đúng lúc đông người dùng, nhân 2 tiếng đó lên cả ngày là báo giả
 * (21/12: dự báo 62.136, cả ngày thật 8.506). Bot dùng cùng ngưỡng này
 * (`PHUT_DU_DU_BAO` trong agent/canh_bao.py).
 */
export const PHUT_DU_DU_BAO = 360;
export function duBaoCuoiNgay(daDung: number, phut: number): number | null {
  return phut >= PHUT_DU_DU_BAO ? Math.round((daDung * 1440) / phut) : null;
}

/**
 * Số đơn vị đọc của một khối dữ liệu. 1,15 = phần Google tính thêm cho mỗi tài
 * liệu, đo thật 25/12/2026 (bảng danh bạ: JSON 202 khối, Google tính 228).
 */
export function donViDoc(soByte: number): number {
  return Math.max(1, Math.ceil((soByte * 1.15) / 4096));
}

/** Ngắt nghe quá mốc này thì Google tính lại cả bảng như truy vấn mới. */
export const NGAT_LAU_MS = 30 * 60 * 1000;

/** Phần của một snapshot bảng mà bộ đo cần. `soByte` chỉ gọi khi phải tính cả bảng. */
export interface SnapshotBang {
  tuDem: boolean;
  dangGhi: boolean;
  soDoi: number;
  soByte: () => number;
}

/**
 * SỔ CÁC BẢNG ĐANG NGHE — tính mỗi lần đồng bộ với máy chủ tốn bao nhiêu.
 *
 * Mở lại app mà máy còn bộ đệm thì snapshot đầu lấy từ đệm, rồi máy chủ báo
 * "đã đủ". Lần báo đó KHÔNG kèm dòng đổi nào nhưng Google vẫn tính tiền: cả bảng
 * nếu đã ngắt quá 30 phút. Nên phải nhớ lần cuối còn nghe mỗi bảng (giữ trên máy,
 * qua cả lần tắt app).
 */
export class SoNghe {
  private dang = new Set<{ bang: string; dongBo: boolean; donVi: number }>();
  private nhipCuoi = 0;
  constructor(
    private them: (n: number, bang: string) => void,
    private kho: { doc: () => Record<string, number>; ghi: (m: Record<string, number>) => void },
  ) {}

  private danhDau(bang: string[], luc: number) {
    if (bang.length) this.kho.ghi({ ...this.kho.doc(), ...Object.fromEntries(bang.map((b) => [b, luc])) });
  }

  mo(bang: string): { nhan: (s: SnapshotBang, luc: number) => void; dong: (luc: number) => void } {
    const n = { bang, dongBo: false, donVi: 1 };
    let coDem = false;
    let doiCho = 0;
    this.dang.add(n);
    return {
      nhan: (s, luc) => {
        const doi = s.dangGhi ? 0 : s.soDoi;
        if (s.tuDem) {
          // Snapshot đệm đầu tiên là cả bảng trên máy; sau đó mới là dòng máy chủ gửi thêm.
          if (coDem) doiCho += doi;
          coDem = true;
          n.dongBo = false;
          return;
        }
        if (n.dongBo) {
          if (doi) this.them(doi, bang);
          return;
        }
        n.dongBo = true;
        n.donVi = donViDoc(s.soByte());
        const noiTiep = coDem && luc - (this.kho.doc()[bang] ?? 0) <= NGAT_LAU_MS;
        this.them(noiTiep ? Math.max(1, doiCho + doi) : n.donVi, bang);
        coDem = true;
        doiCho = 0;
        this.danhDau([bang], luc);
      },
      dong: (luc) => {
        if (!this.dang.delete(n)) return;
        if (n.dongBo) this.danhDau([bang], luc);
      },
    };
  }

  /**
   * Gọi mỗi phút. Nhịp trước cách đây quá 30 phút = máy vừa ngủ dậy: Google tính
   * lại cả bảng cho mọi bảng đang nghe.
   */
  nhip(luc: number): void {
    const nguDay = this.nhipCuoi > 0 && luc - this.nhipCuoi > NGAT_LAU_MS;
    this.nhipCuoi = luc;
    const song = [...this.dang].filter((n) => n.dongBo);
    if (nguDay) song.forEach((n) => this.them(n.donVi, n.bang));
    this.danhDau(song.map((n) => n.bang), luc);
  }
}

/**
 * Bộ cộng dồn của một máy. `layVaXoa` lấy phần chưa gửi lên; `tongPhien` giữ
 * tổng từ lúc mở app để bày ngay trên màn hình, không phải đợi lần gửi sau.
 */
export class BoDem {
  private choGui: SoLuot = { doc: 0, ghi: 0, xoa: 0 };
  readonly tongPhien: SoLuot = { doc: 0, ghi: 0, xoa: 0 };
  /**
   * Lượt ĐỌC của máy này từ lúc mở app, tách theo bảng — để biết bảng nào ăn
   * hạn mức. CHỈ giữ trong bộ nhớ, KHÔNG gửi lên `do_luong`: luật bảng đó chỉ
   * nhận đúng các trường trong `hasOnly([...])`, thêm trường là mọi lần gửi bị
   * từ chối.
   */
  readonly docTheoBang: Record<string, number> = {};

  them(loai: LoaiGoi, n: number, bang?: string): void {
    const k = Math.max(0, Math.trunc(Number(n) || 0));
    if (!k) return;
    this.choGui[loai] += k;
    this.tongPhien[loai] += k;
    if (loai === "doc") {
      const t = bang || "khac";
      this.docTheoBang[t] = (this.docTheoBang[t] ?? 0) + k;
    }
  }

  /** Lấy phần chưa gửi và đặt về 0. Gửi hỏng thì `traLai` để lần sau gửi tiếp. */
  layVaXoa(): SoLuot {
    const ra = { ...this.choGui };
    this.choGui = { doc: 0, ghi: 0, xoa: 0 };
    return ra;
  }

  traLai(s: SoLuot): void {
    this.choGui.doc += s.doc;
    this.choGui.ghi += s.ghi;
    this.choGui.xoa += s.xoa;
  }

  /** Phần chưa gửi, chỉ xem. */
  get chuaGui(): SoLuot {
    return { ...this.choGui };
  }
}

/**
 * Tên bảng của một tham chiếu Firestore (bảng, tài liệu, hoặc truy vấn).
 *
 * Bảng / tài liệu có `path` công khai ("transactions", "users/abc"). Truy vấn
 * (`query(...)`) không có — đọc đường dẫn ở `_query`, phần nội bộ của SDK.
 * Đường dẫn số đoạn lẻ là bảng (lấy đoạn cuối), chẵn là tài liệu (lấy đoạn
 * kế cuối). Không đọc được thì "khac" — bộ đo không bao giờ được làm hỏng
 * lệnh đọc thật.
 */
export function tenBang(ref: unknown): string {
  try {
    const r = ref as any;
    let duong: string | undefined;
    if (typeof r?.path === "string") duong = r.path;
    else if (typeof r?._query?.collectionGroup === "string") return r._query.collectionGroup;
    else if (typeof r?._query?.path?.canonicalString === "function") duong = r._query.path.canonicalString();
    const doan = String(duong ?? "").split("/").filter(Boolean);
    if (!doan.length) return "khac";
    return doan.length % 2 === 1 ? doan[doan.length - 1] : doan[doan.length - 2];
  } catch {
    return "khac";
  }
}

/** Bảng đọc nhiều nhất trước. */
export function xepBang(m: Record<string, number>): { bang: string; doc: number }[] {
  return Object.entries(m)
    .map(([bang, doc]) => ({ bang, doc: Number(doc) || 0 }))
    .sort((a, b) => b.doc - a.doc || a.bang.localeCompare(b.bang));
}

/** Bộ đếm dùng chung của cả app trên máy này. */
export const BO_DEM = new BoDem();

/** Đọc / ghi JSON ở localStorage; trình duyệt chặn thì coi như trống. */
export function docMay<T>(khoa: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(khoa) || "null") as T | null;
  } catch {
    return null;
  }
}
export function ghiMay(khoa: string, v: unknown): void {
  try {
    if (v === null) localStorage.removeItem(khoa);
    else localStorage.setItem(khoa, JSON.stringify(v));
  } catch {
    /* máy không cho lưu: bộ đo chỉ kém chính xác hơn, không hỏng app */
  }
}

const KHOA_NGHE = "skb-nghe-cuoi";
export const SO_NGHE = new SoNghe((n, bang) => BO_DEM.them("doc", n, bang), {
  doc: () => docMay<Record<string, number>>(KHOA_NGHE) ?? {},
  ghi: (m) => ghiMay(KHOA_NGHE, m),
});

/**
 * Khoá của một người trong bảng đo — email bỏ ký tự đặc biệt.
 *
 * Tên trường Firestore không nên chứa dấu chấm (nó là dấu phân cấp đường dẫn),
 * mà email nào cũng có dấu chấm.
 */
export function khoaNguoi(email: string): string {
  return (
    String(email ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "khong_ro"
  );
}

/** Một ngày trong bảng đo, như đọc về từ Firestore. */
export interface NgayDoLuong extends SoLuot {
  ngay: string;
  capNhat?: string;
  nguoi?: Record<string, Partial<SoLuot>>;
}

/** Số Google tính, theo ngày hạn mức — tài liệu `do_luong/google` do bot ghi. */
export interface SoGoogle {
  luc?: string;
  ngay?: Record<string, { doc: number; capNhat: number; ghi: number }>;
}

/** Người gọi nhiều nhất trong ngày, xếp theo lượt đọc. */
export function xepNguoi(n?: NgayDoLuong["nguoi"]): { khoa: string; so: SoLuot }[] {
  return Object.entries(n ?? {})
    .map(([khoa, s]) => ({
      khoa,
      so: { doc: Number(s?.doc) || 0, ghi: Number(s?.ghi) || 0, xoa: Number(s?.xoa) || 0 },
    }))
    .sort((a, b) => b.so.doc - a.so.doc);
}
