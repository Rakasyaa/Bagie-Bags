import type { Availability, CollectionTag, Product } from "@/types";

export const LOW_STOCK_THRESHOLD = 5;
export const MAX_QUANTITY_PER_ITEM = 10;

export function getAvailability(product: Pick<Product, "stock" | "allowPreorder">): Availability {
  if (product.stock <= 0) return product.allowPreorder ? "pre_order" : "out_of_stock";
  if (product.stock <= LOW_STOCK_THRESHOLD) return "low_stock";
  return "in_stock";
}

export function canPurchase(availability: Availability): boolean {
  return availability !== "out_of_stock";
}

/** Batas quantity per item: stok tersedia, atau batas pre-order. */
export function getMaxQuantity(product: Pick<Product, "stock" | "allowPreorder">): number {
  const availability = getAvailability(product);
  if (availability === "out_of_stock") return 0;
  if (availability === "pre_order" || product.allowPreorder) return MAX_QUANTITY_PER_ITEM;
  return Math.min(product.stock, MAX_QUANTITY_PER_ITEM);
}

export const availabilityLabel: Record<Availability, string> = {
  in_stock: "Tersedia",
  low_stock: "Stok terbatas",
  out_of_stock: "Habis",
  pre_order: "Pre-order",
};

export const collectionLabel: Record<CollectionTag, string> = {
  "new-arrival": "New Arrival",
  "best-seller": "Best Seller",
  seasonal: "Seasonal",
};

export function isCustomizable(product: Pick<Product, "customization">): boolean {
  return (
    product.customization.colorSlots.length > 0 || product.customization.photoFrame !== "none"
  );
}

