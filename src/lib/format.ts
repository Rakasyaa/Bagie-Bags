const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** 20000 → "Rp20.000" */
export function formatRupiah(value: number): string {
  return rupiahFormatter.format(value).replace(/\s/g, "");
}

/** 8 → "08" */
export function formatCount(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatDateTime(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

