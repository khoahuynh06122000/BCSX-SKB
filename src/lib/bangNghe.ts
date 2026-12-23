/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * VAI TRÒ NÀO ĐƯỢC NGHE BẢNG NÀO (24/12/2026) — một chỗ duy nhất.
 *
 * Nghe một bảng mà luật Firestore không cho đọc là máy chủ từ chối ngay lúc mở
 * app (DNC nghe `so_phieu` bị từ chối 23 lần, 8–21/12). App.tsx hỏi hàm này
 * trước khi nghe; `agent/thu_luat/doc_bang.py` đem đúng danh sách này thử với
 * luật. Thêm trình nghe mới thì thêm bảng vào đây.
 */

import type { UserRole } from "../types";
import { quyenCua } from "./quyen";

export const VAI_TRO_NGHE = ["OWNER", "KE_TOAN", "QUAN_LY_XUONG", "SAN_XUAT", "NHAP_KHO", "XUAT_KHO", "DNC"] as const;

export function bangNghe(vaiTro: UserRole | string): Set<string> {
  const q = quyenCua(vaiTro);
  // DNC chỉ hỏi chiều xuất của transactions và anh_chung_tu (truy vấn tự lọc).
  const ra = ["transactions", "partners", "diem_ban", "anh_chung_tu"];
  if (q.xemXuat) ra.push("hoa_don");
  if (q.xemKho) ra.push("slips", "so_phieu", "so_keg", "chu_ky_mau", "kiem_ke_keg");
  if (q.lapPhieuXuong || q.duyetXuong || q.xemKeHoachDashboard) ra.push("ke_hoach_sx", "danh_gia_sx", "kiem_ke_bon");
  if (q.quanTri) ra.push("users");
  return new Set(ra);
}
