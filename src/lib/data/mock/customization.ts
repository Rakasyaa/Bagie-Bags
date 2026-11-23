import type { ColorOption, CustomizationOptionSet } from "@/types";

/**
 * Opsi customization warna.
 * Nilai hex adalah perkiraan visual — admin dapat mengganti hex dan
 * menambahkan foto referensi warna (imageUrl) setelah integrasi Supabase.
 */
export const mockOptionSets: CustomizationOptionSet[] = [
  {
    id: "set-bagiee-yarn",
    slug: "bagiee-yarn",
    name: "Benang Bagiee",
    description: "Warna benang katun macrame untuk produk Bagiee.",
    isActive: true,
  },
  {
    id: "set-crafty-crap",
    slug: "crafty-crap",
    name: "Katalog Crafty Crap",
    description: "Pilihan warna khusus koleksi kolaborasi Crafty Crap.",
    isActive: true,
  },
];

type ColorSeed = [name: string, hex: string];

function buildColors(setId: string, prefix: string, seeds: ColorSeed[]): ColorOption[] {
  return seeds.map(([name, hex], index) => ({
    id: `${prefix}-${name.toLowerCase().replace(/\s+/g, "-")}`,
    setId,
    name,
    hex,
    imageUrl: null,
    isActive: true,
    sortOrder: index + 1,
  }));
}

const bagieeYarn = buildColors("set-bagiee-yarn", "yarn", [
  ["Baby Pink", "#f5b8c4"],
  ["Aqua", "#7fd3d8"],
  ["Taro", "#b6a2d8"],
  ["Baby Yellow", "#fbe58f"],
  ["Pistachio", "#bcd89f"],
  ["Navy", "#26335c"],
  ["Coklat Tua", "#5a3a2b"],
  ["Burgundy", "#7c1f30"],
  ["Beige", "#e5d2b1"],
]);

const craftyCrap = buildColors("set-crafty-crap", "cc", [
  ["Coral", "#f27c6a"],
  ["Hitam", "#1f1d1d"],
  ["Toska Muda", "#8fd6c8"],
  ["Abu Sedang", "#9b9a99"],
  ["Donger", "#2d3a66"],
  ["Rosemary", "#6f8a6b"],
  ["Lavender", "#c5b3e3"],
  ["Maroon", "#7a1e2a"],
  ["Putih", "#ffffff"],
  ["Khaki", "#c4b18f"],
  ["Fucia", "#df3a99"],
]);

export const mockColorOptions: ColorOption[] = [...bagieeYarn, ...craftyCrap];

