import type { PhotoUploadRules, UploadedPhoto } from "@/types";

const PREVIEW_MAX_EDGE = 900;
const PREVIEW_QUALITY = 0.82;

export type PreparePhotoResult = { ok: true; photo: UploadedPhoto } | { ok: false; error: string };

/**
 * Validasi + kompres foto di browser untuk preview photo frame.
 * File asli nantinya diunggah ke Supabase Storage (Phase 5);
 * saat ini hanya versi preview yang disimpan bersama keranjang.
 */
export async function preparePhoto(file: File, rules: PhotoUploadRules): Promise<PreparePhotoResult> {
  if (!rules.acceptedTypes.includes(file.type)) {
    return { ok: false, error: "Format foto harus JPG, PNG, atau WEBP." };
  }
  if (file.size > rules.maxBytes) {
    const mb = Math.round(rules.maxBytes / (1024 * 1024));
    return { ok: false, error: `Ukuran foto maksimal ${mb} MB.` };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, PREVIEW_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak tersedia");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    return {
      ok: true,
      photo: {
        fileName: file.name,
        mimeType: file.type,
        size: file.size,
        previewDataUrl: canvas.toDataURL("image/jpeg", PREVIEW_QUALITY),
        storagePath: null,
      },
    };
  } catch {
    return { ok: false, error: "Foto tidak dapat dibaca. Coba gunakan file lain." };
  }
}

