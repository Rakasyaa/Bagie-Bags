import type { ColorOption, Product, SlotKey } from "@/types";

export interface ConfigurationInput {
  colors: Partial<Record<SlotKey, string>>;
  photoFrame: boolean;
  hasPhoto: boolean;
}

export interface ConfigurationErrors {
  colors: Partial<Record<SlotKey, string>>;
  photo?: string;
}

export interface ConfigurationValidation {
  valid: boolean;
  errors: ConfigurationErrors;
  missingCount: number;
}

/**
 * Validasi konfigurasi produk custom.
 * Dipakai di halaman detail (UX) dan di server saat order dibuat (keamanan).
 */
export function validateConfiguration(
  product: Pick<Product, "customization">,
  input: ConfigurationInput,
  colorOptions: ColorOption[],
): ConfigurationValidation {
  const errors: ConfigurationErrors = { colors: {} };
  let missingCount = 0;

  for (const slot of product.customization.colorSlots) {
    const optionId = input.colors[slot.key];
    if (!optionId) {
      if (slot.required) {
        errors.colors[slot.key] = `Pilih warna untuk ${slot.label.toLowerCase()}.`;
        missingCount += 1;
      }
      continue;
    }
    const option = colorOptions.find((o) => o.id === optionId);
    if (!option || !option.isActive || option.setId !== slot.optionSetId) {
      errors.colors[slot.key] = "Warna ini tidak tersedia untuk produk ini.";
      missingCount += 1;
    }
  }

  const mode = product.customization.photoFrame;
  if (mode === "none" && input.photoFrame) {
    errors.photo = "Produk ini tidak mendukung photo frame.";
  } else if ((mode === "required" || input.photoFrame) && !input.hasPhoto) {
    errors.photo = "Unggah foto untuk photo frame.";
    missingCount += 1;
  }

  return {
    valid: Object.keys(errors.colors).length === 0 && !errors.photo,
    errors,
    missingCount,
  };
}

