import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { MA_SONG_PHUT } from "../lib/maPin";

/**
 * Trang mở ra từ liên kết trong thư đặt lại PIN (`/?ma-pin=…`). Chỉ hiện mã để
 * người dùng gõ vào máy đang quên PIN: thư hay mở trên điện thoại, còn máy quên
 * PIN là máy khác. Mã chỉ dùng được ở đúng máy đã xin.
 */
export default function TrangMaPin({ ma }: { ma: string }) {
  const [daChep, setDaChep] = useState(false);
  const chep = async () => {
    try {
      await navigator.clipboard.writeText(ma);
      setDaChep(true);
    } catch {
      setDaChep(false);
    }
  };
  return (
    <main className="pin-backdrop min-h-[100dvh] flex items-center justify-center p-4 font-sans text-[#fff]">
      <section className="dn-khung-dang-nhap w-full max-w-[396px] px-6 py-7 text-center">
        <h1 className="text-[20px] font-semibold text-[#fefce8]">Mã đặt lại PIN</h1>
        <p className="mt-4 text-[44px] font-bold leading-none tracking-[0.14em] tabular-nums text-[#f7c948]">{ma}</p>
        <button
          type="button"
          onClick={() => void chep()}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-amber-300/35 bg-amber-400/15 px-5 text-[14px] font-bold text-amber-100"
        >
          {daChep ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {daChep ? "Đã chép" : "Chép mã"}
        </button>
        <p className="mt-5 text-[14px] leading-relaxed text-[#fff]/80">
          Quay lại máy đang quên mã PIN và gõ mã này. Mã dùng được {MA_SONG_PHUT} phút kể từ lúc gửi.
        </p>
        <p className="mt-3 text-[13px] leading-relaxed text-[#fff]/65">
          Không đưa mã cho ai. Nếu anh/chị không xin mã này thì báo admin.
        </p>
      </section>
    </main>
  );
}
