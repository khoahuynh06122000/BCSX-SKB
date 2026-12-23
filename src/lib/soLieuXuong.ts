/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * SỐ LIỆU CỦA XƯỞNG THÀNH DÒNG PHẲNG (23/12/2026) — mỗi mặt hàng của mỗi phiếu
 * một dòng, để lọc, xếp, cộng và xuất Excel. Hàm thuần.
 */

import type { ImportSlip, KiemKeBon, Product, Transaction } from "../types";
import { LIT_KEG_CHUAN, soKegLamTronLen } from "./loBia";

export interface PhieuGiao {
  code: string;
  slip?: ImportSlip;
  txs: Transaction[];
}

export const TT_PHIEU = {
  choXuong: "Chờ xưởng duyệt",
  choKho: "Chờ kho nhận",
  vaoKho: "Đã vào kho",
  traLai: "Đã trả lại",
  choKy: "Phiếu cũ chưa ký",
} as const;

export interface DongGiaoBia {
  id: string;
  code: string;
  ngay: string;
  tenBia: string;
  maVt: string;
  dang: string;
  lo: string;
  soLuong: number;
  dvt: string;
  /**
   * Keg / thùng làm tròn LÊN theo cả phiếu + mặt hàng, không theo từng lô: dòng sau chỉ
   * ghi phần tăng thêm, nên cộng các dòng lại đúng bằng số keg của phiếu (khớp Cân đối keg).
   * Mặt hàng dạng kia để trống.
   */
  keg: number | null;
  thung: number | null;
  lit: number;
  soAnh: number;
  trangThai: string;
  nguoiLap: string;
  phieu: PhieuGiao;
}

export function trangThaiPhieu(p: PhieuGiao, daVaoTon: ReadonlySet<string>): string {
  if (daVaoTon.has(p.code)) return TT_PHIEU.vaoKho;
  if (p.slip?.status === "cho_ql_xuong") return TT_PHIEU.choXuong;
  if (p.slip?.status === "cho_kho_tong") return TT_PHIEU.choKho;
  if (p.slip?.status === "tra_lai") return TT_PHIEU.traLai;
  return TT_PHIEU.choKy;
}

export function dongGiaoBia(
  phieu: readonly PhieuGiao[],
  products: readonly Product[],
  daVaoTon: ReadonlySet<string>,
  soAnh: (code: string) => number,
): DongGiaoBia[] {
  const sp = new Map(products.map((p) => [p.id, p]));
  return phieu.flatMap((p) => {
    const chung = {
      code: p.code,
      soAnh: soAnh(p.code),
      trangThai: trangThaiPhieu(p, daVaoTon),
      phieu: p,
    };
    const daCong = new Map<string, number>();
    const kienThem = (productId: string, n: number, moiKien: number) => {
      const truoc = daCong.get(productId) || 0;
      daCong.set(productId, truoc + n);
      return soKegLamTronLen(truoc + n, moiKien) - soKegLamTronLen(truoc, moiKien);
    };
    return p.txs.map((t) => {
      const x = sp.get(t.productId);
      const n = Number(t.quantity) || 0;
      return {
        ...chung,
        id: t.id,
        ngay: (p.slip?.date || String(t.date || "")).slice(0, 10),
        tenBia: x?.name || t.productName,
        maVt: x?.materialCode || "",
        dang: x?.category === "Lon" ? "Bia lon" : "Bia keg",
        lo: t.batchNumber || "",
        soLuong: n,
        dvt: x?.unit || "",
        keg: x?.category === "Lít" ? kienThem(t.productId, n, LIT_KEG_CHUAN) : null,
        thung: x?.category === "Lon" ? kienThem(t.productId, n, 24) : null,
        lit: Math.round(n * ((x?.capacityPerUnit ?? 0) / 1000) * 100) / 100,
        nguoiLap: p.slip?.creatorSig?.name || t.createdBy || "",
      };
    });
  });
}

export const TT_KIEM_KE = {
  cho: "Chờ ký duyệt",
  chot: "Đã chốt tháng",
  thay: "Đã duyệt, có bản thay",
  traLai: "Đã trả lại",
  dotXuat: "Đột xuất",
} as const;

/** Chỉ bản CHỐT mới là số của tháng; bản đã duyệt nhưng bị bản sau thay thì để riêng, khỏi cộng hai lần. */
export function trangThaiKiemKe(r: Pick<KiemKeBon, "id" | "approvalStatus">, laBanChot: boolean): string {
  if (r.approvalStatus === "returned") return TT_KIEM_KE.traLai;
  if (r.approvalStatus !== "approved") return TT_KIEM_KE.cho;
  return laBanChot ? TT_KIEM_KE.chot : TT_KIEM_KE.thay;
}

/** `approvedBy` còn được ghi khi TRẢ LẠI — chỉ là người duyệt khi bản đang ở trạng thái đã duyệt. */
export function nguoiDuyet(r: Pick<KiemKeBon, "approvalStatus" | "approvedBy">): string {
  return r.approvalStatus === "approved" ? r.approvedBy || "" : "";
}
