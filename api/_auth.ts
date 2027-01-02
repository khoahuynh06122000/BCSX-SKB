/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * CHẶN CỬA CHO CÁC ENDPOINT MÁY CHỦ (`/api/anh/xoa`, `/api/pin/ma`).
 *
 * (Endpoint quét phiếu bằng AI Gemini đã gỡ hẳn 19/11/2026 — nay chụp ảnh
 * hiện trường, không quét giấy.)
 *
 * Cách chặn ở đây: bắt buộc gửi kèm **Firebase ID token** của người đã đăng
 * nhập, rồi hỏi lại Google xem token đó có thật và có thuộc đúng project này
 * không.
 *
 * Vì sao không dùng firebase-admin: nó cần khoá tài khoản dịch vụ (service
 * account) — thêm một bí mật nữa phải quản, mà đặt sai là mất quyền quản trị
 * cả project. Cách gọi Identity Toolkit dưới đây chỉ cần đúng web API key vốn
 * đã có trong biến môi trường, và nó vẫn xác minh chữ ký token phía Google nên
 * không thể giả mạo. Đổi lại là mất một lượt gọi mạng (~100-300ms) mỗi request
 * — chấp nhận được với thao tác xoá ảnh vốn hiếm.
 */

import { authTimeCuaToken, phienPinMoTuRest } from "../src/lib/phienPin.js";
import { biKhoaApp } from "../src/lib/khoaApp.js";

interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

/** Đọc token từ header `Authorization: Bearer <token>`. */
function readBearer(req: any): string | null {
  const raw =
    req?.headers?.authorization || req?.headers?.Authorization || "";
  const m = String(raw).match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

/**
 * Xác minh token với Google. Trả về null nếu token sai / hết hạn / khác project.
 */
async function verifyIdToken(idToken: string): Promise<VerifiedUser | null> {
  // Cùng một web API key mà trình duyệt đang dùng. Key này vốn được thiết kế
  // để công khai; nó chỉ định danh project, không cấp quyền gì thêm.
  const apiKey =
    process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Thiếu biến môi trường VITE_FIREBASE_API_KEY (hoặc FIREBASE_API_KEY) — không xác minh được người gọi.",
    );
  }

  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    },
  );

  if (!resp.ok) return null;

  const data: any = await resp.json().catch(() => null);
  const u = data?.users?.[0];
  if (!u) return null;

  return {
    uid: String(u.localId || ""),
    email: String(u.email || ""),
    emailVerified: Boolean(u.emailVerified),
  };
}

/**
 * Chỉ xác minh đăng nhập (token thật, email đã xác minh). Trả về cả token để máy chủ hỏi Firestore BẰNG QUYỀN CỦA NGƯỜI GỌI.
 */
export async function xacMinhDangNhap(
  req: any,
  res: any,
): Promise<{ user: VerifiedUser; token: string } | null> {
  const token = readBearer(req);
  if (!token) {
    res.status(401).json({ error: "Thiếu thông tin đăng nhập. Hãy đăng nhập lại rồi thử lại." });
    return null;
  }
  let user: VerifiedUser | null;
  try {
    user = await verifyIdToken(token);
  } catch (e: any) {
    console.error("Lỗi xác minh token:", e?.message || e);
    res.status(500).json({ error: "Máy chủ chưa cấu hình đủ để xác minh." });
    return null;
  }
  if (!user) {
    res.status(401).json({ error: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn." });
    return null;
  }
  if (!user.emailVerified) {
    res.status(403).json({ error: "Email chưa được xác minh." });
    return null;
  }
  return { user, token };
}

/** Gốc REST của cơ sở dữ liệu app. */
export function gocFirestore(): string {
  const project =
    process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID;
  const db =
    process.env.VITE_FIREBASE_DATABASE_ID ||
    process.env.FIREBASE_DATABASE_ID ||
    "(default)";
  if (!project) throw new Error("Thiếu VITE_FIREBASE_PROJECT_ID trên máy chủ.");
  return (
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(project)}` +
    `/databases/${encodeURIComponent(db)}/documents`
  );
}

/** Email chủ sở hữu gốc — phải khớp `ownerEmail()` trong firestore.rules. */
export const EMAIL_CHU_SO_HUU = "khoa.huynh.06.12.2000@gmail.com";

/**
 * Vai trò của người gọi trong `users/{uid}` — đọc BẰNG CHÍNH TOKEN CỦA HỌ, và
 * chỉ khi lần đăng nhập này ĐÃ NHẬP ĐÚNG MÃ PIN (12 giờ, như `pinMo()` trong
 * firestore.rules). Chưa mở PIN, đọc hỏng, thiếu gì cũng trả rỗng = không có
 * quyền: không suy ra quyền từ một lần mạng hỏng.
 *
 * Gọi Firestore REST với token của người dùng thì luật Firestore áp nguyên cho
 * lượt đọc này — máy chủ không cần khoá tài khoản dịch vụ.
 */
async function docVaiTroDaMoPin(user: VerifiedUser, idToken: string): Promise<string> {
  if (!user.uid) return "";
  try {
    const r = await fetch(`${gocFirestore()}/users/${encodeURIComponent(user.uid)}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!r.ok) return "";
    const d: any = await r.json().catch(() => null);
    if (!phienPinMoTuRest(d?.fields, authTimeCuaToken(idToken), Date.now())) return "";
    // Chủ sở hữu gốc nhận diện bằng email (hồ sơ có thể ghi PENDING).
    if (user.email.toLowerCase() === EMAIL_CHU_SO_HUU) return "OWNER";
    const vaiTro = String(d?.fields?.role?.stringValue || "");
    return biKhoaApp(vaiTro) ? "" : vaiTro;
  } catch {
    return "";
  }
}

/**
 * Người gọi đã được DUYỆT (có vai trò, không phải PENDING) — hoặc là chủ sở
 * hữu gốc. Dùng cho cửa mở với mọi người dùng thật nhưng tốn hạn mức (gọi
 * Admin API Cloudinary): tài khoản Google bất kỳ mới đăng nhập, chưa ai
 * duyệt, không được gọi.
 */
export async function laNguoiDaDuyet(user: VerifiedUser, token: string): Promise<boolean> {
  const vt = await docVaiTroDaMoPin(user, token);
  return !!vt && vt !== "PENDING";
}

/**
 * CỬA CHỈ DÀNH CHO ADMIN — dùng cho những việc không lấy lại được (xoá ảnh
 * thật trên Cloudinary, liệt kê toàn bộ kho ảnh).
 *
 * Admin = chủ sở hữu gốc (theo email trong token Google cấp, không giả được),
 * HOẶC người mang vai trò OWNER trong `users/{uid}` — đúng y như `isOwner()`
 * trong firestore.rules. Hai bên phải khớp: luật chặn xoá sổ ảnh, cửa này
 * chặn xoá tệp; lệch một bên là mở một nửa cánh cửa. Cũng như luật, cửa này đòi
 * lần đăng nhập đã nhập đúng mã PIN.
 */
export async function requireOwner(
  req: any,
  res: any,
): Promise<VerifiedUser | null> {
  const xm = await xacMinhDangNhap(req, res);
  if (!xm) return null;
  if ((await docVaiTroDaMoPin(xm.user, xm.token)) !== "OWNER") {
    res.status(403).json({ error: "Chỉ admin (chủ sở hữu) đã nhập mã PIN mới được làm việc này." });
    return null;
  }
  return xm.user;
}
