/**
 * Kiểm số thực nhận trước khi xác nhận đơn đi đường.
 *
 * Khung xác nhận gõ số thực nhận theo MẶT HÀNG, còn hao hụt phải ghi cho đúng
 * CHUYẾN (nó hạ số lượng lên hóa đơn của chuyến đó). Tích nhiều chuyến có cùng
 * loại bia mà bị hụt thì không suy ra được chuyến nào hụt, nên phải dừng lại.
 */
export interface LoiThucNhan {
  loai: "du" | "nhieu-chuyen";
  productId: string;
  xuat: number;
  nhan: number;
  soChuyen: number;
}

const SAI_SO = 1e-4;

type DongGiao = { id: string; productId: string; quantity: number; referenceGroupId?: string };
type ThucNhan = Readonly<Record<string, number | undefined>>;

function gomTheoMon(dong: readonly DongGiao[]) {
  const theo = new Map<string, { xuat: number; chuyen: Set<string> }>();
  dong.forEach((t) => {
    const o = theo.get(t.productId) || { xuat: 0, chuyen: new Set<string>() };
    o.xuat += Number(t.quantity) || 0;
    o.chuyen.add(t.referenceGroupId || t.id);
    theo.set(t.productId, o);
  });
  return theo;
}

/** Có mặt hàng nào nhận thiếu so với số xuất không (thì phải ghi lý do). */
export function coHaoHut(dong: readonly DongGiao[], thucNhan: ThucNhan): boolean {
  return [...gomTheoMon(dong)].some(([id, o]) => (thucNhan[id] ?? o.xuat) < o.xuat - SAI_SO);
}

export function xetThucNhan(dong: readonly DongGiao[], thucNhan: ThucNhan): LoiThucNhan | null {
  const theo = gomTheoMon(dong);
  for (const [productId, o] of theo) {
    const nhan = thucNhan[productId];
    if (nhan === undefined) continue;
    const chung = { productId, xuat: o.xuat, nhan, soChuyen: o.chuyen.size };
    if (nhan > o.xuat + SAI_SO) return { loai: "du", ...chung };
    if (nhan < o.xuat - SAI_SO && o.chuyen.size > 1) return { loai: "nhieu-chuyen", ...chung };
  }
  return null;
}
