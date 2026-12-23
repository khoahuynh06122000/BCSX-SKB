/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ImageOff } from "lucide-react";
import {
  chuanHoaUrlAnh,
  duongThangBiChan,
  laQuaTrungChuyen,
  quaTrungChuyen,
  theoDoiThangBiChan,
  thuTuNguonAnh,
  xacMinhThangBiChan,
} from "./duongDan";
import { traLuot, xinLuot } from "./hangDoi";
import { nhomCuaMa } from "./soat";

/**
 * MỘT Ô ẢNH THU NHỎ, CÓ XẾP HÀNG, TRÌ HOÃN THỬ LẠI VÀ CHẨN ĐOÁN LỖI THẬT.
 *
 *   1. Xin lượt ở hàng đợi 4 luồng (`hangDoi.ts`) rồi mới gắn `src`.
 *   2. Thử lần lượt các đường của `thuTuNguonAnh` (23/12/2026): THẲNG
 *      Cloudinary trước, hỏng mới lùi sang trung chuyển `/api/anh/xem/…` — máy
 *      không bị chặn thì 0 lượt gọi Vercel. Đường thẳng không lên trong
 *      `HET_GIO_THANG` (tường lửa thả gói, không báo lỗi) cũng coi là hỏng.
 *      Thẳng hỏng mà qua app tải được → `xacMinhThangBiChan()`: đúng là bị chặn
 *      thì cả phiên đi trung chuyển trước, kể cả các ô đang chờ dở (máy văn
 *      phòng). Giữa hai lần thử nghỉ 320ms.
 *   3. Ảnh không thuộc kho app (`blob:`, kho khác) chỉ có một đường.
 *   4. Thua hẳn mới hỏi HEAD 1 nhịp để báo rõ lý do: mất tệp 404, hết hạn mức
 *      Cloudinary (403/420), quá tải tạm (429), hay lỗi mạng — kèm nút Thử lại.
 */

const HET_GIO = 15000;
/** Đường thẳng Cloudinary quá lâu không lên → coi như bị chặn, sang đường kế. */
const HET_GIO_THANG = 8000;

interface Props {
  url: string;
  alt: string;
  className?: string;
  /** Bề rộng thu nhỏ Cloudinary; truyền <= 0 để tải thẳng ảnh gốc. */
  rong?: number;
  /** Báo ra ngoài khi mọi lượt thử đều không tải được. */
  onHong?: () => void;
}

/** Chỉ số đường đang thử trong `thuTuNguonAnh`; -1 = đã thua mọi đường. */
const HONG = -1;

function moTaLoiHttp(status: number): string {
  switch (nhomCuaMa(status)) {
    case "mat":
      return `Mất tệp gốc (${status})`;
    case "het-han-muc":
      return `Hết hạn mức ảnh (${status})`;
    case "chan-tam":
      return "Quá tải tạm (429)";
    case "may-chu-loi":
      return `Máy chủ ảnh lỗi (${status})`;
    default:
      return "Chưa tải được ảnh";
  }
}

export default function OAnhLuoi({ url, alt, className = "", rong = 400, onHong }: Props) {
  const urlNorm = useMemo(() => chuanHoaUrlAnh(url), [url]);
  const quaApp = useMemo(() => quaTrungChuyen(urlNorm), [urlNorm]);
  const [lan, setLan] = useState(0);
  const biChan = useSyncExternalStore(theoDoiThangBiChan, duongThangBiChan);
  // Dựng danh sách theo "đã thấy chặn" LÚC BẮT ĐẦU lượt thử; ô đang chờ dở được
  // bắt đầu lại ở effect bên dưới. Bấm Thử lại (`lan` đổi) thì dựng lại.
  const dsNguon = useMemo(
    () => thuTuNguonAnh(urlNorm, rong, duongThangBiChan()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [urlNorm, rong, lan],
  );

  const [nguon, setNguon] = useState("");
  const [buoc, setBuoc] = useState<number>(() => (urlNorm ? 0 : HONG));
  const [lyDoLoi, setLyDoLoi] = useState<string>(
    urlNorm ? "" : "Thiếu đường dẫn ảnh",
  );

  // Lượt thử này đã có đường THẲNG nào hỏng chưa (để ghi nhận máy bị chặn).
  const thangDaHong = useRef(false);
  /** Ảnh đã lên hình — không khởi động lại nữa. */
  const daLen = useRef(false);
  const giu = useRef(false);
  const dongHoQueueRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hetGioThangRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const huyHetGioThang = () => {
    if (hetGioThangRef.current) {
      clearTimeout(hetGioThangRef.current);
      hetGioThangRef.current = undefined;
    }
  };

  const huyDongHoQueue = () => {
    if (dongHoQueueRef.current) {
      clearTimeout(dongHoQueueRef.current);
      dongHoQueueRef.current = undefined;
    }
  };

  const tra = () => {
    huyDongHoQueue();
    if (!giu.current) return;
    giu.current = false;
    traLuot();
  };

  /** Đường đang thử hỏng (lỗi hoặc quá giờ) → sang đường kế; hết đường thì thua. */
  const sangDuongKe = (tu: number) => {
    huyHetGioThang();
    tra();
    const u = dsNguon[tu];
    if (u && !laQuaTrungChuyen(u)) thangDaHong.current = true;
    if (tu + 1 < dsNguon.length) {
      setBuoc(tu + 1);
    } else {
      setBuoc(HONG);
      onHong?.();
    }
  };

  const thuLai = () => {
    setLyDoLoi("");
    thangDaHong.current = false;
    daLen.current = false;
    setBuoc(urlNorm ? 0 : HONG);
    setLan((n) => n + 1);
  };

  // Tấm khác vừa phát hiện máy bị chặn: ô còn đang chờ đường thẳng thì chuyển
  // sang trung chuyển ngay, khỏi ngồi chờ hết giờ từng ô.
  useEffect(() => {
    if (!biChan || daLen.current || buoc === HONG) return;
    if (dsNguon[buoc] && !laQuaTrungChuyen(dsNguon[buoc]) && quaApp !== urlNorm) thuLai();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biChan]);

  // Khi đường dẫn ảnh thay đổi thì đặt lại trạng thái thử từ đầu.
  useEffect(() => {
    setNguon("");
    thangDaHong.current = false;
    daLen.current = false;
    setBuoc(urlNorm ? 0 : HONG);
    setLyDoLoi(urlNorm ? "" : "Thiếu đường dẫn ảnh");
  }, [urlNorm, rong]);

  useEffect(() => {
    let huy = false;
    setNguon("");

    if (!urlNorm) {
      setLyDoLoi("Thiếu đường dẫn ảnh");
      return;
    }

    if (buoc === HONG) {
      // Hỏi nhẹ HEAD đúng 1 lần khi đã bó tay để nói rõ nguyên nhân mất ảnh.
      if (!/^https?:\/\//i.test(urlNorm)) {
        setLyDoLoi("Đường dẫn ảnh không hợp lệ");
        return;
      }
      fetch(quaApp, { method: "HEAD", cache: "no-store" })
        .then((r) => {
          if (!huy && !r.ok) setLyDoLoi(moTaLoiHttp(r.status));
        })
        .catch(() => {
          if (!huy) setLyDoLoi("Lỗi mạng / bị chặn");
        });
      return () => {
        huy = true;
      };
    }

    const u = dsNguon[buoc];
    if (!u) {
      setBuoc(HONG);
      return;
    }
    const doTre = buoc > 0 ? 320 : 0;

    const batDau = () => {
      xinLuot().then(() => {
        if (huy) {
          traLuot();
          return;
        }
        giu.current = true;
        huyDongHoQueue();
        dongHoQueueRef.current = setTimeout(tra, HET_GIO);
        // Đường thẳng: tường lửa có thể thả gói im lặng (không onError) —
        // quá giờ thì tự sang đường kế.
        if (!laQuaTrungChuyen(u) && /^https?:\/\//i.test(u)) {
          huyHetGioThang();
          hetGioThangRef.current = setTimeout(() => {
            if (!huy) {
              // Gỡ <img> đường cũ trước khi sang đường kế, kẻo onError/onLoad
              // muộn của nó đẩy bước nhảy cóc qua đường kế.
              setNguon("");
              sangDuongKe(buoc);
            }
          }, HET_GIO_THANG);
        }
        setNguon(u);
      });
    };

    if (doTre > 0) {
      retryTimerRef.current = setTimeout(() => {
        if (!huy) batDau();
      }, doTre);
    } else {
      batDau();
    }

    return () => {
      huy = true;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = undefined;
      }
      huyHetGioThang();
      tra();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlNorm, quaApp, dsNguon, buoc, lan]);

  if (buoc === HONG) {
    return (
      <div className={`${className} flex flex-col items-center justify-center gap-1.5 px-2.5 text-center bg-slate-100`}>
        <ImageOff className="w-5 h-5 text-rose-400 shrink-0" />
        <span className="text-xs font-black text-slate-600 leading-tight">
          {lyDoLoi || "Chưa tải được ảnh"}
        </span>
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            thuLai();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              thuLai();
            }
          }}
          className="mt-0.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          Thử lại
        </span>
      </div>
    );
  }

  if (!nguon) {
    return (
      <div
        className={`${className} bg-slate-100 animate-pulse`}
        aria-label={`Đang tải ảnh: ${alt}`}
      />
    );
  }

  return (
    <img
      src={nguon}
      alt={alt}
      decoding="async"
      onLoad={() => {
        daLen.current = true;
        huyHetGioThang();
        tra();
        // Cùng một tấm: thẳng hỏng, qua app lên → hỏi xem máy này có bị chặn.
        if (thangDaHong.current && laQuaTrungChuyen(nguon)) void xacMinhThangBiChan(urlNorm);
      }}
      onError={() => sangDuongKe(buoc)}
      className={className}
    />
  );
}
