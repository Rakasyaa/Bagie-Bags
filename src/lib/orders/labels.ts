import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types";

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending_payment: "Menunggu Pembayaran",
  paid: "Dibayar",
  processing: "Diproses",
  ready: "Siap Dikirim",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  unpaid: "Belum dibayar",
  pending_verification: "Menunggu verifikasi",
  paid: "Lunas",
  failed: "Gagal",
  refunded: "Dikembalikan",
};

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  bank_transfer: "Transfer Bank",
  qris: "QRIS",
  ewallet: "E-Wallet",
};

