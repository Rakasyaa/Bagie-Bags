"use server";

import type { OrderRecord } from "@/types";
import { lookupGuestOrderInDb, uploadPaymentProofToDb } from "@/lib/services/orders";

export async function lookupGuestOrderAction(
  code: string,
  verify: string,
): Promise<{ ok: true; order: OrderRecord } | { ok: false; error: string }> {
  const order = await lookupGuestOrderInDb(code, verify);
  if (!order) {
    return {
      ok: false,
      error: "Pesanan tidak ditemukan atau email / 4 digit terakhir WhatsApp tidak cocok.",
    };
  }
  return { ok: true, order };
}

export async function uploadPaymentProofAction(
  orderId: string,
  orderCode: string,
  fileName: string,
  dataUrl: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return uploadPaymentProofToDb(orderId, orderCode, fileName, dataUrl);
}
