import type { CheckoutFieldErrors, CheckoutFormValues, PaymentMethod } from "@/types";

export const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string; description: string }> = [
  {
    value: "qris",
    label: "QRIS Bagiee Bags",
    description: "Scan kode QRIS resmi & unggah bukti bayar di bawah",
  },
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
  paymentMethod: "qris",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+?62|0)8\d{7,12}$/;

export function normalizePhone(value: string): string {
  return value.replace(/[\s-]/g, "");
}

/** Validasi form checkout (self-pickup + QRIS). Dipakai di client & ulang di server action. */
export function validateCheckout(values: CheckoutFormValues): CheckoutFieldErrors {
  const errors: CheckoutFieldErrors = {};
  const v = {
    ...values,
    recipientName: values.recipientName.trim(),
    email: values.email.trim(),
    whatsapp: normalizePhone(values.whatsapp.trim()),
    address: values.address.trim(),
  };

  if (v.recipientName.length < 2) errors.recipientName = "Nama pemesan minimal 2 karakter.";
  else if (v.recipientName.length > 80) errors.recipientName = "Nama pemesan maksimal 80 karakter.";

  if (!EMAIL_RE.test(v.email)) errors.email = "Masukkan email yang valid.";

  if (!PHONE_RE.test(v.whatsapp)) errors.whatsapp = "Gunakan format 08xxxxxxxxxx atau +628xxxxxxxxx.";

  if (v.address.length > 300) errors.address = "Alamat maksimal 300 karakter.";
  if (v.notes.length > 500) errors.notes = "Catatan maksimal 500 karakter.";

  if (!PAYMENT_METHODS.some((m) => m.value === v.paymentMethod)) {
    errors.paymentMethod = "Pilih metode pembayaran.";
  }

  return errors;
}

