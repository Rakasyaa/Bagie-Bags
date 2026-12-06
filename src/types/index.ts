/**
 * Domain types Bagiee Bags.
 * Struktur disiapkan agar selaras dengan rencana 13 tabel Supabase
 * (profiles, categories, products, product_images, customization_options,
 * product_customization_options, carts, cart_items, orders, order_items,
 * payments, addresses, promotions).
 */

// ---------- Catalog ----------

export type SlotKey = "A" | "B" | "C";
export type ProductStatus = "active" | "draft" | "archived";
export type CollectionTag = "new-arrival" | "best-seller" | "seasonal";
export type Availability = "in_stock" | "low_stock" | "out_of_stock" | "pre_order";
export type PhotoFrameMode = "none" | "optional" | "required";

/** table: categories */
export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
}

/** table: product_images */
export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  sortOrder: number;
}

/** Kelompok pilihan warna, mis. "Benang Bagiee" atau "Katalog Crafty Crap". */
export interface CustomizationOptionSet {
  id: string;
  slug: string;
  name: string;
  description: string;
  isActive: boolean;
}

/** table: customization_options (type = 'color') */
export interface ColorOption {
  id: string;
  setId: string;
  name: string;
  hex: string;
  /** Foto referensi warna (Supabase Storage: color-references). */
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
}

/** table: product_customization_options — konfigurasi slot warna per produk */
export interface ColorSlotConfig {
  key: SlotKey;
  label: string;
  hint?: string;
  optionSetId: string;
  required: boolean;
}

export interface ProductCustomization {
  colorSlots: ColorSlotConfig[];
  /**
   * none     → produk tidak mendukung photo frame
   * optional → photo frame sebagai add-on berbayar
   * required → produk ini ADALAH photo frame (wajib upload foto)
   */
  photoFrame: PhotoFrameMode;
}

/** table: products */
export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  details: string[];
  price: number;
  compareAtPrice: number | null;
  stock: number;
  allowPreorder: boolean;
  status: ProductStatus;
  categoryId: string;
  collections: CollectionTag[];
  collaboration: string | null;
  isFeatured: boolean;
  images: ProductImage[];
  customization: ProductCustomization;
  createdAt: string;
  /** true jika data (harga/foto) masih sementara & perlu dikonfirmasi admin */
  needsReview: boolean;
}

export interface PhotoUploadRules {
  maxBytes: number;
  acceptedTypes: string[];
}

/** Pengaturan toko yang dikelola admin. */
export interface StoreSettings {
  photoFrameAddonPrice: number;
  photoUpload: PhotoUploadRules;
  whatsappNumber: string;
  instagramUrl: string;
  shippingNote: string;
}

// ---------- Content & Promotions ----------

export interface HomePreviewItem {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  image: { url: string; alt: string };
  highlights: string[];
  productSlug: string | null;
}

/** table: promotions */
export interface Promotion {
  id: string;
  placement: "home-banner";
  eyebrow: string;
  titleLines: string[];
  titleEmphasis: string;
  ctaLabel: string;
  ctaHref: string;
  decoration: string;
  isActive: boolean;
}

export interface PromoCode {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minPurchase: number;
  isActive: boolean;
  validUntil: string;
}

// ---------- Cart ----------

export interface UploadedPhoto {
  fileName: string;
  mimeType: string;
  size: number;
  /** Versi terkompresi untuk preview lokal. Bukan penyimpanan permanen. */
  previewDataUrl: string;
  /** Path di Supabase Storage setelah integrasi. null = belum diunggah. */
  storagePath: string | null;
}

export interface SelectedColor {
  slot: SlotKey;
  label: string;
  optionId: string;
  name: string;
  hex: string;
}

export interface CartItemCustomization {
  colors: SelectedColor[];
  photoFrame: {
    selected: boolean;
    price: number;
    photo: UploadedPhoto | null;
  };
}

/** table: cart_items (snapshot untuk tampilan) */
export interface CartItem {
  id: string;
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  basePrice: number;
  addonPrice: number;
  unitPrice: number;
  quantity: number;
  maxQuantity: number;
  customization: CartItemCustomization;
  addedAt: string;
}

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  addonTotal: number;
  total: number;
}

// ---------- User, Profile & Address ----------

export type UserRole = "customer" | "admin";

/** table: addresses */
export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  whatsapp: string;
  address: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
}

/** table: profiles (TANPA password — password tidak pernah disimpan/ditampilkan di UI) */
export interface CustomerProfile {
  id: string;
  role: UserRole;
  fullName: string;
  username: string;
  email: string;
  whatsapp: string;
  avatarUrl: string | null;
  isActive: boolean;
  addresses: SavedAddress[];
  createdAt: string;
}

// ---------- Orders ----------

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "ready"
  | "shipped"
  | "completed"
  | "cancelled";

export type PaymentStatus = "unpaid" | "pending_verification" | "paid" | "failed" | "refunded";
export type PaymentMethod = "bank_transfer" | "qris" | "ewallet";

export interface CheckoutFormValues {
  recipientName: string;
  email: string;
  whatsapp: string;
  address: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
  notes: string;
  paymentMethod: PaymentMethod | "";
}

export type CheckoutFieldErrors = Partial<Record<keyof CheckoutFormValues, string>>;

/** Data yang dikirim client → server. Harga TIDAK dikirim; server menghitung ulang. */
export interface PlaceOrderItemInput {
  productId: string;
  quantity: number;
  colors: Array<{ slot: SlotKey; optionId: string }>;
  photoFrame: boolean;
  photoFileName: string | null;
  photoDataUrl?: string | null;
}

export interface PlaceOrderInput {
  contact: CheckoutFormValues;
  items: PlaceOrderItemInput[];
  userId?: string | null;
  paymentProofFileName?: string | null;
  paymentProofDataUrl?: string | null;
}

/** table: order_items (snapshot konfigurasi saat order dibuat) */
export interface OrderItemSnapshot {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  quantity: number;
  basePrice: number;
  addonPrice: number;
  lineTotal: number;
  colors: SelectedColor[];
  photoFrame: boolean;
  photoFileName: string | null;
  photoPreviewUrl?: string | null;
}

export interface OrderShippingAddress {
  recipientName: string;
  email: string;
  whatsapp: string;
  address: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
  notes: string;
}

export interface OrderRecord {
  id: string;
  code: string;
  userId: string | null;
  isGuest: boolean;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  paymentProofUrl: string | null;
  paymentProofName: string | null;
  items: OrderItemSnapshot[];
  subtotal: number;
  addonTotal: number;
  total: number;
  shipping: OrderShippingAddress;
  createdAt: string;
  updatedAt: string;
  /** false selama Supabase belum dikonfigurasi. */
  persisted: boolean;
}

export type OrderPreview = OrderRecord;

export type PlaceOrderResult =
  | { ok: true; order: OrderRecord }
  | { ok: false; message: string; fieldErrors?: CheckoutFieldErrors; itemErrors?: string[] };
