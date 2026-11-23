import type { CartItem, CartSummary, Product, StoreSettings } from "@/types";

/**
 * Business logic harga. Dipakai di client (preview) DAN di server
 * (perhitungan final saat order dibuat) agar hasilnya selalu konsisten.
 */

export function getAddonPrice(
  product: Pick<Product, "customization">,
  photoFrameSelected: boolean,
  settings: Pick<StoreSettings, "photoFrameAddonPrice">,
): number {
  if (product.customization.photoFrame === "optional" && photoFrameSelected) {
    return settings.photoFrameAddonPrice;
  }
  return 0;
}

export function getUnitPrice(
  product: Pick<Product, "price" | "customization">,
  photoFrameSelected: boolean,
  settings: Pick<StoreSettings, "photoFrameAddonPrice">,
): number {
  return product.price + getAddonPrice(product, photoFrameSelected, settings);
}

export function summarizeCart(items: CartItem[]): CartSummary {
  return items.reduce<CartSummary>(
    (acc, item) => {
      acc.itemCount += item.quantity;
      acc.subtotal += item.basePrice * item.quantity;
      acc.addonTotal += item.addonPrice * item.quantity;
      acc.total += item.unitPrice * item.quantity;
      return acc;
    },
    { itemCount: 0, subtotal: 0, addonTotal: 0, total: 0 },
  );
}

