import type { FontFamilyKey, StickerConfig } from "@/types/card";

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

export const STICKER_PRESET_LAYOUTS: {
    key: string;
    label: string;
    stickers: StickerConfig[];
}[] = [
        {
            key: "truyen_thong",
            label: "Góc Xuân",
            stickers: [
                { id: "stk_hoa_dao_01", x: 14, y: 12, scale: 1.1, rotation: -15 },
                { id: "charm_den_long_01", x: 86, y: 12, scale: 1.0, rotation: 8 },
                { id: "charm_li_xi_02", x: 84, y: 86, scale: 1.0, rotation: -10 },
            ],
        },
        {
            key: "phu_quy",
            label: "Mai Vàng",
            stickers: [
                { id: "stk_hoa_mai_01", x: 15, y: 14, scale: 1.2, rotation: -12 },
                { id: "stk_hoa_mai_01", x: 85, y: 14, scale: 1.0, rotation: 18 },
                { id: "charm_li_xi_02", x: 16, y: 85, scale: 0.9, rotation: 10 },
                { id: "stk_hoa_mai_01", x: 84, y: 86, scale: 1.1, rotation: -15 },
            ],
        },
        {
            key: "clear",
            label: "Xóa hết",
            stickers: [],
        },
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

export function getSiteUrl(): string {
    return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
        /\/+$/,
        ""
    );
}

export function getAbsoluteAssetUrl(relativePath: string): string {
    const assetUrl = getAssetUrl(relativePath);
    if (/^https?:\/\//i.test(assetUrl)) {
        return assetUrl;
    }
    return `${getSiteUrl()}${assetUrl.startsWith("/") ? "" : "/"}${assetUrl}`;
}