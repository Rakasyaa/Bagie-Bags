"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { PhotoFrameMode, PhotoUploadRules, UploadedPhoto } from "@/types";
import { cn } from "@/lib/cn";
import { formatFileSize, formatRupiah } from "@/lib/format";
import { preparePhoto } from "@/lib/images/prepare-photo";

export function PhotoFrameOption({
  mode,
  addonPrice,
  uploadRules,
  selected,
  photo,
  error,
  onToggle,
  onPhotoChange,
}: {
  mode: PhotoFrameMode;
  addonPrice: number;
  uploadRules: PhotoUploadRules;
  selected: boolean;
  photo: UploadedPhoto | null;
  error?: string;
  onToggle: (selected: boolean) => void;
  onPhotoChange: (photo: UploadedPhoto | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  if (mode === "none") return null;

  const isRequired = mode === "required";
  const showUpload = isRequired || selected;

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessing(true);
    setUploadError(null);
    const result = await preparePhoto(file, uploadRules);
    setProcessing(false);
    if (!result.ok) {
      setUploadError(result.error);
      return;
    }
    onPhotoChange(result.photo);
  }

  return (
    <div
      className={cn(
        "rounded-2xl border bg-ivory p-4 transition-colors",
        error || uploadError ? "border-brand" : showUpload ? "border-ink" : "border-rose/80",
      )}
    >
      {isRequired ? (
        <div>
          <p className="text-xs font-bold">
            Unggah Foto untuk Photo Frame <span className="text-brand">*</span>
          </p>
          <p className="mt-1 text-xs text-ink-soft">
            Ukuran cetak akrilik 3,1 × 4,7 cm (rasio potret disarankan). Format JPG, PNG, atau WEBP
            maks. {Math.round(uploadRules.maxBytes / (1024 * 1024))} MB.
          </p>
        </div>
      ) : (
        <label className="flex cursor-pointer items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={selected}
              onChange={(e) => {
                onToggle(e.target.checked);
                if (!e.target.checked) setUploadError(null);
              }}
              className="mt-0.5 size-4 accent-brand"
            />
            <div>
              <p className="text-xs font-bold">Tambahkan Custom Photo Frame</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
                Akrilik bening 3,1 × 4,7 cm berisi foto favoritmu. Hanya +{formatRupiah(addonPrice)}{" "}
                jika dibeli bersama bag charm!
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-blush px-2.5 py-1 font-mono text-[10px] font-medium">
            +{formatRupiah(addonPrice)}
          </span>
        </label>
      )}

      {showUpload ? (
        <div className="mt-4 border-t border-rose/50 pt-4">
          <input
            ref={inputRef}
            type="file"
            accept={uploadRules.acceptedTypes.join(",")}
            onChange={handleFile}
            className="sr-only"
            id="photo-frame-upload"
          />

          {photo ? (
            <div className="flex items-center gap-4 rounded-xl bg-cream p-3">
              <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-lg border border-rose bg-white">
                <Image
                  src={photo.previewDataUrl}
                  alt="Preview foto photo frame"
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">{photo.fileName}</p>
                <p className="mt-0.5 font-mono text-[10px] text-ink-soft">
                  {formatFileSize(photo.size)} · Preview lokal
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="text-[11px] font-bold underline underline-offset-4 hover:text-brand"
                  >
                    Ganti foto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onPhotoChange(null);
                      if (inputRef.current) inputRef.current.value = "";
                    }}
                    className="text-[11px] text-ink-soft hover:text-brand"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={processing}
              onClick={() => inputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-rose bg-cream/70 px-4 py-6 text-center transition hover:border-ink hover:bg-cream"
            >
              <span className="font-mono text-xs font-medium text-ink">
                {processing ? "Memproses preview foto..." : "Pilih foto dari perangkat"}
              </span>
              <span className="text-[11px] text-ink-soft">
                JPG, PNG, WEBP · Maks. {Math.round(uploadRules.maxBytes / (1024 * 1024))} MB
              </span>
            </button>
          )}

          <p className="mt-2 text-[10px] text-ink-soft">
            Foto disimpan sementara sebagai preview bersama konfigurasi keranjang hingga integrasi
            Supabase Storage aktif.
          </p>
        </div>
      ) : null}

      {uploadError || error ? (
        <p role="alert" className="mt-3 text-[11px] font-medium text-brand">
          {uploadError ?? error}
        </p>
      ) : null}
    </div>
  );
}

