import type { CheckoutFieldErrors, CheckoutFormValues, PaymentMethod } from "@/types";
import { INDONESIAN_PROVINCES } from "@/lib/data/provinces";

export const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string; description: string }> = [
  { value: "bank_transfer", label: "Transfer Bank", description: "BCA, BNI, BRI, Mandiri" },
  { value: "qris", label: "QRIS", description: "Scan dari aplikasi bank / e-wallet" },
  { value: "ewallet", label: "E-Wallet", description: "GoPay, OVO, DANA, ShopeePay" },
];

export const EMPTY_CHECKOUT_FORM: CheckoutFormValues = {
  recipientName: "",
  email: "",
  whatsapp: "",
  address: "",
  district: "",
  city: "",
  province: "",
  postalCode: "",
  notes: "",
  paymentMethod: "",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+?62|0)8\d{7,12}$/;
const POSTAL_RE = /^\d{5}$/;

export function normalizePhone(value: string): string {
  return value.replace(/[\s-]/g, "");
}

/** Validasi form checkout. Dipakai di client & ulang di server action. */
export function validateCheckout(values: CheckoutFormValues): CheckoutFieldErrors {
  const errors: CheckoutFieldErrors = {};
  const v = {
    ...values,
    recipientName: values.recipientName.trim(),
    email: values.email.trim(),
    whatsapp: normalizePhone(values.whatsapp.trim()),
    address: values.address.trim(),
    district: values.district.trim(),
    city: values.city.trim(),
    postalCode: values.postalCode.trim(),
  };

  if (v.recipientName.length < 2) errors.recipientName = "Nama penerima minimal 2 karakter.";
  else if (v.recipientName.length > 80) errors.recipientName = "Nama penerima maksimal 80 karakter.";

  if (!EMAIL_RE.test(v.email)) errors.email = "Masukkan email yang valid.";

  if (!PHONE_RE.test(v.whatsapp)) errors.whatsapp = "Gunakan format 08xxxxxxxxxx atau +628xxxxxxxxx.";

  if (v.address.length < 10) errors.address = "Alamat lengkap minimal 10 karakter.";
  else if (v.address.length > 300) errors.address = "Alamat maksimal 300 karakter.";

  if (v.district.length < 2) errors.district = "Kecamatan wajib diisi.";
  if (v.city.length < 2) errors.city = "Kota/Kabupaten wajib diisi.";
  if (!INDONESIAN_PROVINCES.includes(v.province)) errors.province = "Pilih provinsi.";
  if (!POSTAL_RE.test(v.postalCode)) errors.postalCode = "Kode pos terdiri dari 5 angka.";
  if (v.notes.length > 500) errors.notes = "Catatan maksimal 500 karakter.";

  if (!PAYMENT_METHODS.some((m) => m.value === v.paymentMethod)) {
    errors.paymentMethod = "Pilih metode pembayaran.";
  }

  return errors;
}

