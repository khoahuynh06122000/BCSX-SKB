/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * POST /api/pin/ma — MÃ ĐẶT LẠI PIN QUA EMAIL (24/12/2026).
 *
 *   {}            người quên PIN: gửi mã 6 số về đúng email họ đăng nhập app.
 *   { cai: true } chủ sở hữu gốc đã nhập PIN: cất bí mật chung vào Firestore.
 *                 App tự gọi mỗi lần admin mở khoá màn.
 *
 * Thư do Firebase gửi (thư "Xác minh email" có sẵn), nên không phải giữ mật
 * khẩu hộp thư nào. Mã nằm trong liên kết của thư, bấm vào thì app hiện mã.
 * Máy chủ KHÔNG trả mã về cho trình duyệt.
 *
 * Mã tính từ bí mật chung (suy từ khoá Cloudinary vốn chỉ nằm trên máy chủ) +
 * uid + giờ xin. Luật Firestore tính lại đúng như thế để chấm, nên máy chủ
 * không cần khoá tài khoản dịch vụ. Đổi khoá Cloudinary thì admin mở app một
 * lần là hai bên khớp lại.
 */

import { createHash, createHmac } from "node:crypto";
import { EMAIL_CHU_SO_HUU, gocFirestore, xacMinhDangNhap } from "../_auth.js";
import { authTimeCuaToken } from "../../src/lib/phienPin.js";
import { chuoiTinhMa, maTuBam, xetXinMa } from "../../src/lib/maPin.js";
import { biKhoaApp } from "../../src/lib/khoaApp.js";

/** Trang hiện mã. Cố định, không lấy theo tên miền của lời gọi (giả được). */
const TRANG_HIEN_MA = "https://bcsx-skb.vercel.app/";

function biMatChung(): string {
  const goc = (process.env.CLOUDINARY_API_SECRET || "").trim();
  if (!goc) throw new Error("Thiếu CLOUDINARY_API_SECRET trên máy chủ.");
  return createHmac("sha256", goc).update("ma-dat-lai-pin").digest("hex");
}

/** Gọi Firestore bằng quyền của chính người gọi — luật áp nguyên. */
const goiKho = (duong: string, token: string, body?: unknown) =>
  fetch(gocFirestore() + duong, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

const tenTaiLieu = (duong: string) => gocFirestore().replace(/^https:\/\/[^/]+\/v1\//, "") + duong;
const gioMayChu = (...truong: string[]) =>
  truong.map((fieldPath) => ({ fieldPath, setToServerValue: "REQUEST_TIME" }));
const mili = (truong: any) => Date.parse(truong?.timestampValue || "") || 0;

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const xm = await xacMinhDangNhap(req, res);
  if (!xm) return;
  const { user, token } = xm;
  try {
    if (req.body?.cai === true) {
      if (user.email.toLowerCase() !== EMAIL_CHU_SO_HUU)
        return res.status(403).json({ error: "Chỉ chủ sở hữu." });
      const r = await goiKho(":commit", token, {
        writes: [
          {
            update: { name: tenTaiLieu("/bi_mat_app/ma_mail"), fields: { khoa: { stringValue: biMatChung() } } },
            updateTransforms: gioMayChu("luc"),
          },
        ],
      });
      return r.ok ? res.status(200).json({ ok: true }) : res.status(502).json({ error: "Không cất được bí mật." });
    }
    return await guiMa(user, token, res);
  } catch (e: any) {
    console.error("api/pin/ma:", e?.message || e);
    return res.status(500).json({ error: "Máy chủ chưa gửi được mã. Thử lại sau ít phút." });
  }
}

async function guiMa(user: { uid: string; email: string }, token: string, res: any) {
  const khong = (ma: number, error: string) => res.status(ma).json({ error });

  const hs = await goiKho(`/users/${encodeURIComponent(user.uid)}`, token);
  if (!hs.ok) return khong(403, "Tài khoản chưa có hồ sơ trong app.");
  const f = (await hs.json())?.fields || {};
  // Thư đi tới email của tài khoản Google; phải đúng email lúc admin duyệt.
  if (String(f.email?.stringValue || "").toLowerCase() !== user.email.toLowerCase())
    return khong(403, "Email đăng nhập khác email trong hồ sơ. Nhờ admin cấp lại PIN.");
  if ((f.role?.stringValue || "PENDING") === "PENDING" && user.email.toLowerCase() !== EMAIL_CHU_SO_HUU)
    return khong(403, "Tài khoản chưa được duyệt.");
  if (biKhoaApp(f.role?.stringValue || "PENDING") && user.email.toLowerCase() !== EMAIL_CHU_SO_HUU)
    return khong(403, "App đã dừng vận hành.");

  const duong = `/pin_ma/${encodeURIComponent(user.uid)}`;
  const cu = await goiKho(duong, token);
  if (!cu.ok && cu.status !== 404) return khong(502, "Chưa xin được mã. Thử lại sau ít phút.");
  const d = cu.ok ? await cu.json() : null;
  const xet = xetXinMa(
    d && { luc: mili(d.fields?.luc), dau: mili(d.fields?.dau), so: Number(d.fields?.so?.integerValue || 0) },
    Date.now(),
  );
  if (xet.duoc === false)
    return khong(
      429,
      xet.hetLuot
        ? "Hôm nay đã gửi đủ 5 mã. Nhờ admin cấp PIN tạm trong Cài đặt."
        : `Mã vừa gửi xong. Chờ ${Math.ceil(xet.cho / 1000)} giây rồi gửi lại.`,
    );

  // Ghi lần xin TRƯỚC khi gửi thư: mỗi thư tốn một lượt, gọi dồn cũng vậy.
  const ghi = await goiKho(":commit", token, {
    writes: [
      {
        update: {
          name: tenTaiLieu(duong),
          fields: {
            so: { integerValue: String(xet.so) },
            phien: { stringValue: authTimeCuaToken(token) },
            lan: { integerValue: "0" },
            doan: { stringValue: "" },
            ...(xet.moiNgay ? {} : { dau: d.fields.dau }),
          },
        },
        updateTransforms: gioMayChu("luc", ...(xet.moiNgay ? ["dau"] : [])),
        currentDocument: d ? { updateTime: d.updateTime } : { exists: false },
      },
    ],
  });
  if (ghi.status === 403) return khong(409, "Chưa gửi mã qua email được. Nhờ admin cấp PIN tạm trong Cài đặt.");
  if (!ghi.ok) return khong(502, "Chưa xin được mã. Thử lại sau ít phút.");
  const luc = mili((await ghi.json())?.writeResults?.[0]?.transformResults?.[0]);
  if (!luc) return khong(502, "Chưa xin được mã. Thử lại sau ít phút.");

  const ma = maTuBam(createHash("sha256").update(chuoiTinhMa(biMatChung(), user.uid, luc)).digest("hex"));
  const apiKey = process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY || "";
  const thu = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Firebase-Locale": "vi" },
      body: JSON.stringify({ requestType: "VERIFY_EMAIL", idToken: token, continueUrl: `${TRANG_HIEN_MA}?ma-pin=${ma}` }),
    },
  );
  if (!thu.ok) {
    const loi = await thu.json().catch(() => null);
    console.error("Gui thu ma PIN hong:", thu.status, loi?.error?.message);
    return khong(502, "Google chưa gửi được thư. Thử lại sau ít phút, hoặc nhờ admin cấp PIN tạm.");
  }
  return res.status(200).json({ ok: true });
}
