export interface ThemeAsset {
    code: string;
    name: string;
    bg_path: string;
    og_image_path: string;
    default_text_color: string;
}

export interface StickerAsset {
    code: string;
    name: string;
    category: "sticker" | "charm";
    image_path: string;
}

export interface MusicTrackAsset {
    code: string;
    title: string;
    artist: string;
    audio_path: string;
    duration_seconds: number;
}

export interface AssetsCatalog {
    themes: ThemeAsset[];
    stickers: StickerAsset[];
    music: MusicTrackAsset[];
}

export interface StickerConfig {
    id: string;
    x: number;
    y: number;
    scale: number;
    rotation: number;
}

export type FontFamilyKey = "playfair_display" | "be_vietnam_pro";

export interface DesignConfig {
    theme_id: string;
    music_id: string;
    font_family: FontFamilyKey;
    text_color: string;
    stickers: StickerConfig[];
}

export interface CardCreatePayload {
    sender_name: string;
    receiver_name: string;
    message: string;
    design_config: DesignConfig;
    turnstile_token?: string;
}

export interface CardCreateResponse {
    slug: string;
    share_url: string;
}

export interface CardDetail {
    slug: string;
    sender_name: string;
    receiver_name: string;
    message: string;
    design_config: DesignConfig;
    created_at: string;
}