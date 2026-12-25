import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

/** Chờ quá mức này thì phải nói ra và cho đóng, không để người dùng tải lại trang. */
const CHO_LAU_MS = 20_000;

/** Màn chờ trong lúc lưu. */
export default function ManCho({ onDong }: { onDong: () => void }) {
  const [lau, setLau] = useState(false);
  useEffect(() => {
    const h = window.setTimeout(() => setLau(true), CHO_LAU_MS);
    return () => window.clearTimeout(h);
  }, []);
  return (
    <div
      role="status"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 bg-white/5 backdrop-blur-[1px]"
    >
      <div className="bg-white/90 backdrop-blur-3xl p-8 rounded-3xl shadow-2xl border border-white flex flex-col items-center gap-6 scale-up-center max-w-sm">
        <div className="relative">
          <div className="w-16 h-16 border-[5px] border-slate-100 border-t-primary rounded-full animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <RefreshCw className="w-6 h-6 text-primary/30 animate-spin-slow" />
          </div>
        </div>
        {lau ? (
          <div className="text-center space-y-4">
            <p className="text-sm font-semibold text-slate-700 leading-relaxed">
              Lâu hơn bình thường, có thể mạng đang chậm. Đừng nhập lại. Đóng bảng này rồi xem phiếu đã có trong
              nhật ký chưa.
            </p>
            <button
              onClick={onDong}
              className="min-h-11 px-5 rounded-xl bg-slate-900 text-[#fff] text-sm font-bold hover:brightness-125"
            >
              Đóng bảng chờ
            </button>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-[13px] font-black text-slate-900 mb-1">Tin Tin đang xử lý</p>
            <p className="text-xs font-bold text-slate-400">Vui lòng đợi trong giây lát...</p>
          </div>
        )}
      </div>
    </div>
  );
}
