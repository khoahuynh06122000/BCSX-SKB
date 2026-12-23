/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { type AnchorHTMLAttributes, useSyncExternalStore } from "react";
import {
  chuanHoaUrlAnh,
  duongThangBiChan,
  quaTrungChuyen,
  theoDoiThangBiChan,
} from "./duongDan";

/**
 * Liên kết mở ảnh gốc ở thẻ mới: thẳng Cloudinary (không tốn lượt Vercel); máy
 * đã thấy bị chặn đường thẳng thì qua trung chuyển của app.
 */
export default function LienKetAnhGoc({
  url,
  ...con
}: { url: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel">) {
  const biChan = useSyncExternalStore(theoDoiThangBiChan, duongThangBiChan);
  return (
    <a
      {...con}
      href={biChan ? quaTrungChuyen(url) : chuanHoaUrlAnh(url)}
      target="_blank"
      rel="noreferrer"
    />
  );
}
