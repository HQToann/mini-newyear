import type { FontFamilyKey } from "@/types/card";

export const MAX_NAME_LENGTH = 60;
export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_STICKERS_PER_CARD = 15;

export const FONT_OPTIONS: { key: FontFamilyKey; label: string }[] = [
    { key: "playfair_display", label: "Cổ điển (Playfair)" },
    { key: "be_vietnam_pro", label: "Hiện đại (Be Vietnam)" },
];

export const FONT_CLASS_MAP: Record<FontFamilyKey, string> = {
    playfair_display: "font-serif",
    be_vietnam_pro: "font-sans",
};

export const TEXT_COLOR_PRESETS = [
    { hex: "#FFF5E1", label: "Kem Vàng" },
    { hex: "#FFD700", label: "Vàng Kim" },
    { hex: "#4A1515", label: "Đỏ Đô" },
    { hex: "#FFFFFF", label: "Trắng" },
];

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function getSafeTextColor(color: string): string {
    return HEX_COLOR_REGEX.test(color) ? color : "#FFF5E1";
}

export function getAssetUrl(relativePath: string): string {
    const base = (process.env.NEXT_PUBLIC_ASSET_BASE_URL || "/assets").replace(/\/+$/, "");
    const cleanPath = relativePath.replace(/^\/+/, "");
    return `${base}/${cleanPath}`;
}