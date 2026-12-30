/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * ĐỌC PHẦN XUẤT KHO TRONG SHEET "T KHO" CỦA BỘ PHẬN
 *
 * Sheet này là BẢNG CHÉO BA CHIỀU, không phải danh sách dòng:
 *
 *                | Xuất kho ----------------------------------->
 *                | 01.08.26                      | 02.08.26         <- hàng NGÀY
 *   Mã   | Tên   | NH 1901 | LH BIA | MFV        | NH 4 MÙA | ...   <- hàng ĐIỂM BÁN
 *   10168107     |   400   |  120   |            |   288    |       <- số lượng
 *
 * Mỗi ô có số là MỘT lần xuất kho: (mặt hàng, ngày, điểm bán, số lượng).
 * Một sheet tháng ra khoảng 550 giao dịch.
 *
 * Ngày chỉ ghi ở cột ĐẦU của mỗi nhóm, các cột sau để trống — nên phải cho ngày
 * "lan" sang phải cho tới khi gặp ngày mới. Bỏ bước này thì chỉ cột đầu mỗi
 * nhóm có ngày, phần còn lại rơi hết vào một ngày duy nhất.
 *
 * KHÔNG dò theo số thứ tự dòng/cột cố định. Sheet mỗi tháng một chiều rộng khác
 * nhau (T8 rộng 397 cột) và số cột mỗi ngày cũng khác. Dò theo dấu hiệu: ô
 * "MÃ HÀNG" cho biết hàng tiêu đề, ô "Xuất kho" cho biết chỗ bắt đầu.
 *
 * Điểm bán thuộc đối tác nào thì tra ở `diemBan.ts` — bảng do người gán, ở đây
 * không đoán.
 */

import type { Product } from "../types";
import { lookupDiemBan, type DiemBanEntry } from "./diemBan";
import { bangMaVatTu } from "./khopMatHang";

/**
 * Một giao dịch xuất kho dựng từ một ô của bảng.
 *
 * Cùng hình dạng với `BbgnDraft` để dùng lại nguyên khâu ghi xuống của phần nạp
 * BBGN — khâu đó đã có chia lô FIFO, gộp nhóm theo ngày + đối tác và cảnh báo
 * xuất vượt tồn.
 */
export interface TkhoDraft {
  /** yyyy-MM-dd */
  dateKey: string;
  partnerId: string;
  productId: string;
  productName: string;
  quantity: number;
  /** Tên điểm bán như trong sheet — giữ lại để tra ngược. */
  outlet: string;
  /** Ghi chú lấy từ bảng gán điểm bán: "Ngoại giao", "HTKD", hoặc rỗng. */
  note: string;
  /**
   * Hao hụt đi kèm chuyến giao này, lấy từ CỘT ĐÁNH DẤU HAO HỤT bên cạnh.
   *
   * Không cộng vào `quantity`: số lượng là phần lên công nợ và lên hóa đơn,
   * còn hao hụt là phần mình mất. Cộng chung là xuất hóa đơn cho phần không
   * thu tiền — xem `App.tsx`, chỗ ghi giao dịch `LOSS` riêng.
   */
  haoHut?: number;
  /**
   * Chỉ số CỘT trong sheet mà ô này nằm ở đó.
   *
   * Đây là danh tính của một CHUYẾN GIAO. Cùng một ngày, một điểm bán có thể
   * nhận hai chuyến và sheet ghi mỗi chuyến một cột — ví dụ "NH 1901" nằm ở
   * cả cột E lẫn cột M của ngày 21.08. Thiếu số cột thì hai chuyến đó không
   * phân biệt được với nhau, và app buộc phải gom chúng thành một đơn.
   *
   * Dùng để nhóm đơn và để đánh khoá tài liệu, nên phải giữ nguyên qua mọi
   * bước xử lý.
   */
  cot: number;
}

/**
 * Một cột hao hụt không tìm được chuyến giao để gắn vào.
 *
 * Báo ra chứ không lặng lẽ bỏ: người dùng đánh dấu một cột là hao hụt thì họ
 * đang nói có phần mất thật, im lặng bỏ đi là tồn kho cao hơn thực tế.
 */
export interface TkhoHaoHutLac {
  ten: string;
  dateKey: string;
  productName: string;
  soLuong: number;
}

export interface TkhoUnknownOutlet {
  ten: string;
  /** Số ô có số lượng thuộc điểm bán này. */
  soO: number;
  soLuong: number;
}

export interface TkhoUnknownCode {
  code: string;
  ten: string;
  soLuong: number;
}

/** Đối chiếu tổng bảng chéo với cột "Tổng Xuất" mà chính sheet tự cộng. */
export interface TkhoTotalCheck {
  code: string;
  /** Cộng lại từ các ô trong bảng chéo. */
  tuBangCheo: number;
  /** Số ghi sẵn ở cột "Tổng Xuất". */
  tuCotTong: number;
  lech: number;
}

/**
 * Một dòng NHẬP dựng từ sheet: tồn đầu kỳ hoặc hàng nhập trong tháng.
 *
 * Nhập không có đối tác trong sheet — hàng từ nhà máy về, không phải mua của
 * ai. Nơi gọi gán đối tác nhà cung cấp.
 */
export interface TkhoNhapDraft {
  /** yyyy-MM-dd */
  dateKey: string;
  type: "OPENING" | "IN";
  productId: string;
  productName: string;
  quantity: number;
  /**
   * Số lô, sinh theo ngày nhập.
   *
   * BẮT BUỘC phải có: phép tính tồn theo lô bỏ qua mọi giao dịch không có số
   * lô, nên nhập mà thiếu lô thì hàng không vào tồn theo lô, và mọi dòng xuất
   * sau đó đều bị báo vượt tồn.
   */
}

export interface TkhoNhapResult {
  sheetName: string;
  drafts: TkhoNhapDraft[];
  /** Tháng của sheet, suy từ hàng ngày bên phần Xuất kho. */
  thang: { nam: number; thang: number } | null;
  /** Đối chiếu với cột "Tổng Nhập" mà chính sheet tự cộng. */
  totalChecks: TkhoTotalCheck[];
  /** Mã không có trong danh mục mà có số tồn đầu / nhập: KHÔNG ghi, phải báo ra. */
  unknownCodes: TkhoUnknownCode[];
  tonDauCount: number;
  nhapCount: number;
}

export interface TkhoParseResult {
  sheetName: string;
  drafts: TkhoDraft[];
  /** Điểm bán chưa có trong bảng gán — KHÔNG dựng giao dịch, phải hỏi người dùng. */
  unknownOutlets: TkhoUnknownOutlet[];
  /** Mã vật tư không có trong danh mục sản phẩm. */
  unknownCodes: TkhoUnknownCode[];
  totalChecks: TkhoTotalCheck[];
  /** Số ô có số lượng nhưng cột đó không có ngày. */
  oThieuNgay: number;
  /** Cột hao hụt không gắn được vào chuyến giao nào. */
  haoHutLac: TkhoHaoHutLac[];
  dateRange: { from: string; to: string } | null;
}

const S = (v: any): string => String(v ?? "").trim();

/**
 * Cột này có phải CỘT HAO HỤT của điểm bán bên trái không.
 *
 * VÌ SAO PHẢI ĐÁNH DẤU, KHÔNG ĐOÁN. Trong tệp thật, hai cột liền nhau trùng
 * tên điểm bán thường là HAI CHUYẾN GIAO trong cùng một ngày, không phải hao
 * hụt: NH 1901 ngày 12.09 có 61,8 rồi 123,6 — cột sau còn lớn gấp đôi cột
 * trước. Đoán "trùng tên là hao hụt" thì 123,6 lít giao thật biến thành hao
 * hụt và công nợ hụt đúng chỗ đó.
 *
 * Nên dấu hiệu phải do người ghi tệp đặt: thêm "HH" hoặc "hao hụt" vào ô tên
 * điểm bán, ví dụ "SW Hạ Long - HH".
 *
 * Nhận cả vài cách viết cho đỡ phải nhớ chính xác, nhưng phải là MỘT TỪ RIÊNG
 * — "HH" dính liền trong tên thì không tính, nếu không thì một điểm bán tên có
 * hai chữ h liền nhau sẽ bị hiểu nhầm.
 */
const RE_HAO_HUT = /(^|[\s\-–—_/(\[])(hh|hao\s*hut)([\s\-–—_/)\]]|$)/i;

export function docCotHaoHut(ten: string): { laHao: boolean; tenGoc: string } {
  const raw = S(ten);
  if (!raw) return { laHao: false, tenGoc: raw };
  // Bỏ dấu tiếng Việt trước khi dò, để "hao hụt" và "hao hut" như nhau.
  const khongDau = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d");
  if (!RE_HAO_HUT.test(khongDau)) return { laHao: false, tenGoc: raw };

  // Tên gốc = bỏ phần đánh dấu và mấy dấu nối thừa ở hai đầu.
  const tenGoc = raw
    .replace(/(^|[\s\-–—_/(\[])\s*(hh|hao\s*h[uụ]t)\s*([\s\-–—_/)\]]|$)/i, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—_/]+|[\s\-–—_/]+$/g, "")
    .trim();
  return { laHao: true, tenGoc };
}

/** Bỏ dấu + ký tự lạ để so tiêu đề, không phân biệt hoa thường. */
const key = (v: any): string =>
  S(v)
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]/g, "");

/**
 * Đọc số kiểu Việt Nam.
 *
 * Ô trong sheet phần lớn đã là số thật, nhưng có ô là chuỗi "1.234,5" và có ô
 * mang rác dấu phẩy động (2719.2000000000003 — hệ quả phép cộng trong Excel).
 * Làm tròn 2 chữ số để rác đó không đi vào số lượng xuất kho.
 */
export function toTkhoNumber(cell: any): number {
  if (cell === null || cell === undefined || cell === "") return 0;
  if (typeof cell === "number")
    return Number.isFinite(cell) ? Math.round(cell * 100) / 100 : 0;

  let s = String(cell).trim().replace(/\s/g, "");
  if (!s) return 0;
  let am = false;
  if (s.startsWith("(") && s.endsWith(")")) {
    am = true;
    s = s.slice(1, -1);
  }
  /*
   * Dấu chấm trong số Việt Nam là NGĂN NGHÌN, không phải thập phân.
   *
   *   "1.234,5"   -> 1234.5   (có phẩy: phẩy là thập phân, chấm là ngăn nghìn)
   *   "1.500"     -> 1500     (chấm + đúng 3 chữ số: ngăn nghìn)
   *   "432.6"     -> 432.6    (không phải bội của 3 chữ số: để nguyên)
   *
   * Đoán sai chỗ này thì "(1.500)" thành −1,5 — sai gấp nghìn lần mà con số
   * vẫn trông hợp lý. Test bắt được đúng ca này.
   */
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s.replace(/[^0-9.\-]/g, ""));
  if (!Number.isFinite(n)) return 0;
  return Math.round((am ? -n : n) * 100) / 100;
}

/**
 * Đọc ngày kiểu "01.08.26" ở hàng tiêu đề ngày.
 *
 * Chịu được lỗi gõ thừa dấu chấm ("17..08.26" có thật trong file T8) và cả dạng
 * gạch chéo. Năm 2 chữ số quy về 20xx — sổ này bắt đầu từ 2025, không có dữ
 * liệu thế kỷ trước.
 */
export function parseTkhoDate(cell: any): string | null {
  const that = ngayThatCuaExcel(cell);
  if (that) return that;
  const s = S(cell);
  if (!s) return null;
  const m = s.match(/^(\d{1,2})[.\/-]+(\d{1,2})[.\/-]+(\d{2,4})$/);
  if (!m) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  let y = Number(m[3]);
  if (y < 100) y += 2000;
  if (d < 1 || d > 31 || mo < 1 || mo > 12) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/**
 * Ô kiểu NGÀY thật của Excel: đọc thô ra số thứ tự ngày (46235 = 01/08/2026),
 * không phải chuỗi "01.08.26". Bỏ qua thì cả cột đó mất ngày, và số của nó dồn
 * sang ngày của cột đứng trước. Chỉ nhận khoảng 2020–2050 để khỏi lẫn số lượng.
 */
function ngayThatCuaExcel(cell: unknown): string | null {
  let ms: number;
  if (cell instanceof Date) ms = Date.UTC(cell.getFullYear(), cell.getMonth(), cell.getDate());
  else if (typeof cell === "number" && Number.isInteger(cell) && cell >= 43831 && cell <= 55153)
    ms = (cell - 25569) * 86400000;
  else return null;
  return Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : null;
}

/**
 * Ô này có phải MÃ VẬT TƯ không.
 *
 * Mã SAP là dãy từ 6 chữ số trở lên. Nhưng mặt hàng mới chưa có mã SAP thì
 * dùng MÃ TẠM ngắn, nên mã ngắn vẫn nhận nếu ĐÚNG là mã của một mặt hàng trong
 * danh mục. Mã ngắn không có trong danh mục: xem `laDongMaLa`.
 */
const laMaVatTu = (code: string, maDanhMuc: ReadonlySet<string>): boolean =>
  /^\d{6,}$/.test(code) || (/^\d+$/.test(code) && maDanhMuc.has(code));

/**
 * Dòng mang MÃ NGẮN KHÔNG CÓ TRONG DANH MỤC (vd mã tạm đã đổi sang mã SAP) mà
 * vẫn có tên hàng: phải BÁO RA, bỏ qua lặng lẽ là xuất kho thiếu mà không ai
 * biết. Số thứ tự lạc vào cột mã thì không có tên hàng bên cạnh, bỏ được.
 */
const laDongMaLa = (code: string, ten: string): boolean =>
  /^\d+$/.test(code) && /\p{L}/u.test(ten);

const themMaLa = (m: Map<string, TkhoUnknownCode>, code: string, ten: string, sl: number) => {
  const e = m.get(code) || { code, ten, soLuong: 0 };
  e.soLuong += sl;
  m.set(code, e);
};

const maCuaDanhMuc = (products: readonly Product[]): Set<string> =>
  new Set(bangMaVatTu(products).keys());

/**
 * Đọc một sheet "T Kho" thành danh sách giao dịch xuất kho.
 *
 * `rows` là mảng hai chiều lấy từ `XLSX.utils.sheet_to_json(ws, { header: 1 })`.
 */
export function parseTkhoXuat(
  rows: any[][],
  sheetName: string,
  products: Product[],
  /** Bảng gán điểm bán. Bỏ trống thì dùng bảng gán sẵn trong code. */
  bangDiemBan?: Map<string, DiemBanEntry>,
): TkhoParseResult {
  const empty: TkhoParseResult = {
    sheetName,
    drafts: [],
    unknownOutlets: [],
    unknownCodes: [],
    totalChecks: [],
    oThieuNgay: 0,
    haoHutLac: [],
    dateRange: null,
  };

  const maDanhMuc = maCuaDanhMuc(products);

  // --- Dò hàng tiêu đề bằng ô "MÃ HÀNG" -------------------------------
  let hRow = -1;
  let codeCol = -1;
  for (let r = 0; r < Math.min(rows.length, 12) && hRow < 0; r++) {
    const row = rows[r] || [];
    for (let c = 0; c < row.length; c++) {
      if (key(row[c]) === "mahang") {
        hRow = r;
        codeCol = c;
        break;
      }
    }
  }
  /*
   * BẢNG RÚT GỌN KHÔNG CÓ Ô "MÃ HÀNG".
   *
   * Bộ phận còn gửi bảng xuất kho rút gọn: hàng đầu là ngày, hàng thứ hai là
   * điểm bán, rồi tới thẳng dữ liệu — mã vật tư nằm ở cột đầu mà không có chữ
   * "MÃ HÀNG" nào. Đòi cho được ô mốc thì tệp ấy đọc ra 0 dòng và app báo
   * "không sheet nào đọc được", trong khi dữ liệu hoàn toàn bình thường.
   *
   * Dò thay thế: hàng tiêu đề là hàng ĐẦU TIÊN đọc ra được một ngày; cột mã là
   * cột đầu tiên có mã vật tư ở những hàng bên dưới. Chỉ chạy khi không tìm
   * thấy ô mốc, nên sheet đầy đủ không bị ảnh hưởng.
   */
  if (hRow < 0) {
    for (let r = 0; r < Math.min(rows.length, 8) && hRow < 0; r++) {
      const row = rows[r] || [];
      // Một con số lẻ loi có thể là tổng lít chứ không phải ngày: cần từ hai ô.
      const coNgay = row.filter((o) => parseTkhoDate(o));
      if (coNgay.some((o) => typeof o !== "number") || coNgay.length > 1) hRow = r;
    }
    if (hRow < 0) return empty;

    // Cột mã: cột trái nhất mà các hàng dưới có mã vật tư.
    for (let c = 0; c < 6 && codeCol < 0; c++) {
      for (let r = hRow + 2; r < Math.min(rows.length, hRow + 20); r++) {
        if (laMaVatTu(S((rows[r] || [])[c]), maDanhMuc)) {
          codeCol = c;
          break;
        }
      }
    }
    if (codeCol < 0) return empty;
  }

  const rNgay = rows[hRow] || [];
  const rDiem = rows[hRow + 1] || [];
  // Bảng rút gọn không có hàng mốc phía trên tiêu đề.
  const rSection = hRow > 0 ? rows[hRow - 1] || [] : [];

  /*
   * CHỖ BẮT ĐẦU PHẦN XUẤT KHO — dò theo hai cách, không đòi cả hai.
   *
   * Sheet "T Kho" đầy đủ có cả phần Nhập kho ở bên trái, ngăn nhau bằng ô mốc
   * "Xuất kho". Lấy nhầm phần đó là ghi hàng nhập thành hàng xuất — tồn kho sai
   * gấp đôi theo hai chiều ngược nhau. Nên có mốc thì tin mốc.
   *
   * Nhưng bảng xuất kho rút gọn thì không có mốc nào, chỉ có mã / tên / ĐVT rồi
   * tới thẳng các cột ngày. Khi đó lấy cột đầu tiên mà hàng ngày đọc ra được
   * một ngày đầy đủ.
   *
   * Cách hai an toàn cả với sheet đầy đủ: hàng ngày bên phần Nhập kho chỉ ghi
   * số thứ tự ngày ("1", "2", "3"), không phải "01.08.26", nên không bao giờ
   * đọc ra ngày và không bao giờ bị nhận nhầm làm chỗ bắt đầu.
   */
  let start = -1;
  for (let c = 0; c < rSection.length; c++) {
    if (key(rSection[c]) === "xuatkho") {
      start = c;
      break;
    }
  }
  if (start < 0) {
    for (let c = codeCol + 1; c < rNgay.length; c++) {
      if (parseTkhoDate(rNgay[c])) {
        start = c;
        break;
      }
    }
  }
  if (start < 0) return empty;

  // Kết thúc ở cột "Cộng" nếu có
  let end = rNgay.length;
  for (let c = start + 1; c < rNgay.length; c++) {
    if (key(rNgay[c]) === "cong") {
      end = c;
      break;
    }
  }

  // --- Cột "Tổng Xuất" để đối chiếu ------------------------------------
  let tongXuatCol = -1;
  for (let c = 0; c < rDiem.length; c++) {
    if (key(rDiem[c]) === "tongxuat") {
      tongXuatCol = c;
      break;
    }
  }

  // --- Ngày lan sang phải ----------------------------------------------
  const ngayCua: (string | null)[] = [];
  let cur: string | null = null;
  for (let c = start; c < end; c++) {
    const d = parseTkhoDate(rNgay[c]);
    if (d) cur = d;
    ngayCua[c] = cur;
  }

  /*
   * ĐỌC TRƯỚC DẤU HAO HỤT CHO TỪNG CỘT, và cột nào là CHUYẾN GIAO CHA của nó.
   *
   * VÌ SAO GẮN THEO VỊ TRÍ CỘT CHỨ KHÔNG THEO TÊN. Trong tệp thật, ô tiêu đề
   * của cột hao hụt chỉ ghi đúng hai chữ "hao hụt", KHÔNG kèm tên điểm bán:
   *
   *     ... | DRAFF BIA | hao hụt | SÂN GÔN | hao hụt | ...
   *              100    |    3    |   140   |   4.2   |
   *
   * Dò theo tên thì "hao hụt" bỏ phần đánh dấu ra còn lại chuỗi rỗng, không
   * khớp được điểm bán nào, và cả ba cột hao hụt của tệp rơi hết vào danh sách
   * "lạc" — tức là im lặng mất. Cột hao hụt luôn nằm ngay bên phải chuyến giao
   * của nó, nên vị trí cột là căn cứ chắc chắn nhất.
   *
   * Vẫn tôn trọng tên khi người ghi có đặt ("SW Hạ Long - HH"): nếu tên ấy
   * không phải tên của cột cha liền trước thì lùi tiếp sang trái tìm đúng cột
   * mang tên đó. Nhờ vậy cả hai cách ghi đều chạy.
   */
  const laHaoCot: boolean[] = [];
  const tenGocCot: string[] = [];
  const cotCha: number[] = [];
  {
    let chaGanNhat = -1;
    for (let c = start; c < end; c++) {
      const { laHao, tenGoc } = docCotHaoHut(S(rDiem[c]));
      laHaoCot[c] = laHao;
      tenGocCot[c] = laHao ? tenGoc : S(rDiem[c]);
      if (laHao) {
        let cha = chaGanNhat;
        // Có tên riêng mà không khớp cột cha liền trước thì lùi tìm đúng cột.
        if (tenGoc && cha >= start && key(tenGocCot[cha]) !== key(tenGoc)) {
          for (let k = c - 1; k >= start; k--) {
            if (!laHaoCot[k] && key(tenGocCot[k]) === key(tenGoc)) {
              cha = k;
              break;
            }
          }
        }
        cotCha[c] = cha;
      } else {
        cotCha[c] = -1;
        chaGanNhat = c;
      }
    }
  }

  const byCode = bangMaVatTu(products);

  const drafts: TkhoDraft[] = [];
  const unknownOutlets = new Map<string, TkhoUnknownOutlet>();
  const unknownCodes = new Map<string, TkhoUnknownCode>();
  const totalChecks: TkhoTotalCheck[] = [];
  const ngayCoDuLieu = new Set<string>();
  const haoHutLac: TkhoHaoHutLac[] = [];
  let oThieuNgay = 0;

  for (let r = hRow + 2; r < rows.length; r++) {
    const row = rows[r] || [];
    const code = S(row[codeCol]);
    const tenHang = S(row[codeCol + 1]);
    if (!laMaVatTu(code, maDanhMuc) && !laDongMaLa(code, tenHang)) continue;

    const product = byCode.get(code);
    let tuBangCheo = 0;

    for (let c = start; c < end; c++) {
      const qty = toTkhoNumber(row[c]);
      if (qty <= 0) continue;
      tuBangCheo += qty;

      const dateKey = ngayCua[c];
      if (!dateKey) {
        oThieuNgay++;
        continue;
      }

      if (!product) {
        themMaLa(unknownCodes, code, tenHang, qty);
        continue;
      }

      const oTen = S(rDiem[c]);
      const tenDiem = tenGocCot[c];

      /*
       * CỘT HAO HỤT GẮN VÀO ĐÚNG CỘT CHUYẾN GIAO CỦA NÓ, không tạo dòng mới.
       *
       * Khớp bằng SỐ CỘT chứ không bằng tên: một điểm bán có thể nhận hai
       * chuyến trong cùng một ngày (NH 1901 ngày 12.09 có 61,8 rồi 123,6), và
       * hao hụt thuộc về đúng chuyến ngay bên trái nó chứ không phải chuyến
       * nào trùng tên.
       *
       * Không gắn được thì BÁO RA, không lặng lẽ bỏ: người ghi đánh dấu một
       * cột là hao hụt nghĩa là họ đang nói có phần mất thật.
       */
      if (laHaoCot[c]) {
        const cha = cotCha[c];
        const gan =
          cha >= 0
            ? drafts.findIndex(
                (d) => d.cot === cha && d.productId === product.id,
              )
            : -1;
        if (gan < 0) {
          haoHutLac.push({
            ten: oTen,
            dateKey,
            productName: product.name,
            soLuong: qty,
          });
        } else {
          drafts[gan].haoHut = (drafts[gan].haoHut || 0) + qty;
        }
        continue;
      }

      const diem = lookupDiemBan(tenDiem, bangDiemBan);
      if (!diem) {
        const k = key(tenDiem) || "(trong)";
        const e = unknownOutlets.get(k) || { ten: tenDiem, soO: 0, soLuong: 0 };
        e.soO++;
        e.soLuong += qty;
        unknownOutlets.set(k, e);
        continue;
      }

      ngayCoDuLieu.add(dateKey);
      drafts.push({
        dateKey,
        partnerId: diem.partnerId,
        productId: product.id,
        productName: product.name,
        quantity: qty,
        outlet: tenDiem,
        note: diem.note,
        cot: c,
      });
    }

    // Cột "Tổng Xuất" do chính sheet cộng. Lệch nghĩa là công thức trong sheet
    // hỏng — đã gặp thật ở T8: hai mã có số trong bảng mà cột tổng ghi 0. Báo
    // ra để người dùng biết, và vẫn tin bảng chéo vì đó mới là số chi tiết.
    if (tongXuatCol >= 0) {
      const tuCotTong = toTkhoNumber(row[tongXuatCol]);
      const lech = Math.round((tuBangCheo - tuCotTong) * 100) / 100;
      if (Math.abs(lech) > 1) {
        totalChecks.push({
          code,
          tuBangCheo: Math.round(tuBangCheo * 100) / 100,
          tuCotTong,
          lech,
        });
      }
    }
  }

  const ds = [...ngayCoDuLieu].sort();
  return {
    sheetName,
    drafts,
    unknownOutlets: [...unknownOutlets.values()].sort(
      (a, b) => b.soLuong - a.soLuong,
    ),
    unknownCodes: [...unknownCodes.values()].sort(
      (a, b) => b.soLuong - a.soLuong,
    ),
    totalChecks,
    oThieuNgay,
    haoHutLac,
    dateRange: ds.length ? { from: ds[0], to: ds[ds.length - 1] } : null,
  };
}

/**
 * Đọc phần TỒN ĐẦU và NHẬP KHO của cùng sheet.
 *
 * Cấu trúc phần nhập đơn giản hơn phần xuất vì không có chiều điểm bán — hàng
 * từ nhà máy về, không phải mua của ai:
 *
 *   Tổng Nhập | Tổng Xuất | Tồn Đầu | 1 | 2 | 3 | ...   <- số ngày trong tháng
 *     17.116,8|         0 |  1.749,8|1644,9|2719,2| ...
 *
 * Hàng ngày ở đây chỉ ghi SỐ THỨ TỰ NGÀY chứ không ghi ngày đầy đủ, nên tháng
 * và năm phải lấy từ hàng ngày bên phần Xuất kho ("01.08.26").
 *
 * Vì sao phải đọc phần này: giao dịch xuất trừ tồn theo lô, mà lô chỉ sinh ra
 * từ giao dịch nhập. Chỉ nạp phần xuất thì mọi dòng đều báo vượt tồn.
 */
export function parseTkhoNhap(
  rows: any[][],
  sheetName: string,
  products: Product[],
): TkhoNhapResult {
  const empty: TkhoNhapResult = {
    sheetName,
    drafts: [],
    thang: null,
    totalChecks: [],
    unknownCodes: [],
    tonDauCount: 0,
    nhapCount: 0,
  };

  let hRow = -1;
  let codeCol = -1;
  for (let r = 0; r < Math.min(rows.length, 12) && hRow < 0; r++) {
    const row = rows[r] || [];
    for (let c = 0; c < row.length; c++) {
      if (key(row[c]) === "mahang") {
        hRow = r;
        codeCol = c;
        break;
      }
    }
  }
  if (hRow < 1) return empty;

  const rNgay = rows[hRow] || [];
  const rDiem = rows[hRow + 1] || [];
  const rSection = rows[hRow - 1] || [];

  // Tháng lấy từ ngày đầu tiên bên phần Xuất kho — phần nhập chỉ có số ngày.
  let thang: { nam: number; thang: number } | null = null;
  for (let c = 0; c < rNgay.length; c++) {
    const d = parseTkhoDate(rNgay[c]);
    if (d) {
      thang = { nam: Number(d.slice(0, 4)), thang: Number(d.slice(5, 7)) };
      break;
    }
  }
  if (!thang) return empty;

  // Vùng nhập nằm giữa mốc "Nhập Kho" và mốc "Xuất kho"
  let nhapStart = -1;
  let nhapEnd = rSection.length;
  for (let c = 0; c < rSection.length; c++) {
    const k = key(rSection[c]);
    if (k === "nhapkho" && nhapStart < 0) nhapStart = c;
    if (k === "xuatkho" && nhapStart >= 0) {
      nhapEnd = c;
      break;
    }
  }
  if (nhapStart < 0) return empty;

  let colTongNhap = -1;
  let colTonDau = -1;
  for (let c = 0; c < rDiem.length; c++) {
    const k = key(rDiem[c]);
    if (k === "tongnhap") colTongNhap = c;
    if (k === "tondau") colTonDau = c;
  }

  const byCode = bangMaVatTu(products);

  const maDanhMuc = maCuaDanhMuc(products);

  const hai = (n: number) => String(n).padStart(2, "0");
  const ngayCuaCot = (c: number): string | null => {
    const n = Number(S(rNgay[c]));
    if (!Number.isInteger(n) || n < 1 || n > 31) return null;
    return `${thang!.nam}-${hai(thang!.thang)}-${hai(n)}`;
  };
  const ngayDauThang = `${thang.nam}-${hai(thang.thang)}-01`;

  const drafts: TkhoNhapDraft[] = [];
  const totalChecks: TkhoTotalCheck[] = [];
  const unknownCodes = new Map<string, TkhoUnknownCode>();
  let tonDauCount = 0;
  let nhapCount = 0;

  for (let r = hRow + 2; r < rows.length; r++) {
    const row = rows[r] || [];
    const code = S(row[codeCol]);
    const tenHang = S(row[codeCol + 1]);
    if (!laMaVatTu(code, maDanhMuc) && !laDongMaLa(code, tenHang)) continue;
    const product = byCode.get(code);
    if (!product) {
      let sl = colTonDau >= 0 ? Math.max(0, toTkhoNumber(row[colTonDau])) : 0;
      for (let c = nhapStart; c < nhapEnd; c++) {
        if (ngayCuaCot(c)) sl += Math.max(0, toTkhoNumber(row[c]));
      }
      if (sl > 0) themMaLa(unknownCodes, code, tenHang, sl);
      continue;
    }

    // --- Tồn đầu kỳ ---
    if (colTonDau >= 0) {
      const q = toTkhoNumber(row[colTonDau]);
      if (q > 0) {
        drafts.push({
          dateKey: ngayDauThang,
          type: "OPENING",
          productId: product.id,
          productName: product.name,
          quantity: q,
        });
        tonDauCount++;
      }
    }

    // --- Nhập theo ngày ---
    let tongNhap = 0;
    for (let c = nhapStart; c < nhapEnd; c++) {
      const q = toTkhoNumber(row[c]);
      if (q <= 0) continue;
      const dateKey = ngayCuaCot(c);
      if (!dateKey) continue;
      tongNhap += q;
      drafts.push({
        dateKey,
        type: "IN",
        productId: product.id,
        productName: product.name,
        quantity: q,
      });
      nhapCount++;
    }

    if (colTongNhap >= 0 && tongNhap > 0) {
      const tuCotTong = toTkhoNumber(row[colTongNhap]);
      const lech = Math.round((tongNhap - tuCotTong) * 100) / 100;
      if (Math.abs(lech) > 1) {
        totalChecks.push({
          code,
          tuBangCheo: Math.round(tongNhap * 100) / 100,
          tuCotTong,
          lech,
        });
      }
    }
  }

  return { sheetName, drafts, thang, totalChecks, unknownCodes: [...unknownCodes.values()], tonDauCount, nhapCount };
}

/**
 * TỒN ĐẦU KỲ TRONG TỆP ĐÃ NẰM TRONG SỔ CHƯA.
 *
 * Tồn đầu tháng 9 chính là tồn cuối tháng 8. App đã có sổ tháng 8 mà nạp thêm
 * dòng tồn đầu tháng 9 là cộng số dư đó HAI LẦN.
 *
 * `thua`: mặt hàng đã có HÀNG VÀO (nhập / tồn đầu) trước ngày đó, hoặc đã khai
 * tồn đầu đúng ngày đó → bỏ dòng tồn đầu trong tệp. Chỉ có dòng xuất thì số dư
 * chưa hề nằm trong sổ, phải nạp. Dòng tồn đầu đã nạp từ chính tệp này thì ghi
 * đè như cũ, không xét lại.
 * `nguoc`: app đang giữ tồn đầu của một ngày SAU (nạp tháng sau trước, tháng
 * trước sau) → phải gỡ tồn đầu kia trước, không tự xử được.
 */
export function xetTonDau(
  drafts: readonly TkhoNhapDraft[],
  daCo: readonly { id?: string; type: string; productId: string; date: string }[],
  khoa: (d: TkhoNhapDraft) => string,
): { thua: TkhoNhapDraft[]; nguoc: TkhoNhapDraft[] } {
  const thua: TkhoNhapDraft[] = [];
  const nguoc: TkhoNhapDraft[] = [];
  drafts.forEach((d) => {
    if (d.type !== "OPENING") return;
    const ma = khoa(d);
    if (daCo.some((t) => t.id === ma)) return;
    const vao = daCo.filter((t) => t.productId === d.productId && (t.type === "IN" || t.type === "OPENING"));
    const ngay = (t: { date: string }) => String(t.date).slice(0, 10);
    if (vao.some((t) => ngay(t) < d.dateKey || (t.type === "OPENING" && ngay(t) === d.dateKey))) thua.push(d);
    else if (vao.some((t) => t.type === "OPENING")) nguoc.push(d);
  });
  return { thua, nguoc };
}
