"use server";

import type { PlaceOrderInput, PlaceOrderResult } from "@/types";
import { createOrderPreview } from "@/lib/services/orders";

/**
 * Server Action untuk checkout.
 * Seluruh validasi field, validasi opsi customization, dan perhitungan ulang harga
 * dijalankan di server agar tidak bergantung pada angka yang dikirim dari browser.
 */
export async function submitCheckoutAction(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  return createOrderPreview(input);
}

