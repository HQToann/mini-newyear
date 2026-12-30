"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Script from "next/script";
import { RotateCcw, RotateCw, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { createCard } from "@/lib/api";
import {
    FONT_OPTIONS,
    MAX_MESSAGE_LENGTH,
    MAX_NAME_LENGTH,
    MAX_STICKERS_PER_CARD,
    STICKER_PRESET_LAYOUTS,
    TEXT_COLOR_PRESETS,
    getAssetUrl,
} from "@/lib/constants";
import type {
    AssetsCatalog,
    DesignConfig,
    FontFamilyKey,
    StickerAsset,
    StickerConfig,
} from "@/types/card";
import { CardCanvas } from "./CardCanvas";
import { ShareModal } from "./ShareModal";

declare global {
    interface Window {
        turnstile?: {
            render: (
                container: HTMLElement,
                options: {
                    sitekey: string;
                    appearance?: "always" | "execute" | "interaction-only";
                    callback?: (token: string) => void;
                    "expired-callback"?: () => void;
                    "error-callback"?: () => void;
                }
            ) => string;
            reset: (widgetId?: string) => void;
            remove: (widgetId?: string) => void;
        };
    }
}

interface EditorPanelProps {
    catalog: AssetsCatalog;
}

type EditorTab = "style" | "stickers" | "message";

export function EditorPanel({ catalog }: EditorPanelProps) {
    const defaultTheme = catalog.themes[0];
    const defaultMusic = catalog.music[0];

    const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
    const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
    const turnstileWidgetIdRef = useRef<string | null>(null);
    const [turnstileReady, setTurnstileReady] = useState(false);
    const [turnstileToken, setTurnstileToken] = useState("");

    useEffect(() => {
        if (window.turnstile) {
            setTurnstileReady(true);
        }
    }, []);

    useEffect(() => {
        if (!turnstileSiteKey || !turnstileReady || !turnstileContainerRef.current) {
            return;
        }
        if (!window.turnstile || turnstileWidgetIdRef.current) {
            return;
        }

        turnstileWidgetIdRef.current = window.turnstile.render(
            turnstileContainerRef.current,
            {
                sitekey: turnstileSiteKey,
                appearance: "interaction-only",
                callback: (token: string) => setTurnstileToken(token),
                "expired-callback": () => setTurnstileToken(""),
                "error-callback": () => setTurnstileToken(""),
            }
        );

        return () => {
            if (turnstileWidgetIdRef.current && window.turnstile) {
                window.turnstile.remove(turnstileWidgetIdRef.current);
                turnstileWidgetIdRef.current = null;
            }
        };
    }, [turnstileSiteKey, turnstileReady]);

    const [activeTab, setActiveTab] = useState<EditorTab>("style");
    const [selectedStickerIndex, setSelectedStickerIndex] = useState<number | null>(null);
    const [createdSlug, setCreatedSlug] = useState<string | null>(null);
    const [senderName, setSenderName] = useState("");
    const [receiverName, setReceiverName] = useState("");
    const [message, setMessage] = useState("");
    const [designConfig, setDesignConfig] = useState<DesignConfig>({
        theme_id: defaultTheme?.code || "",
        music_id: defaultMusic?.code || "",
        font_family: "playfair_display",
        text_color: defaultTheme?.default_text_color || "#FFF5E1",
        stickers: [],
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const currentTheme = useMemo(
        () => catalog.themes.find((t) => t.code === designConfig.theme_id),
        [catalog.themes, designConfig.theme_id]
    );

    const stickersMap = useMemo(() => {
        const map: Record<string, StickerAsset> = {};
        for (const s of catalog.stickers) {
            map[s.code] = s;
        }
        return map;
    }, [catalog.stickers]);

    const selectedSticker =
        selectedStickerIndex !== null
            ? designConfig.stickers[selectedStickerIndex] ?? null
            : null;

    const handleSelectTheme = (themeCode: string) => {
        const found = catalog.themes.find((t) => t.code === themeCode);
        setDesignConfig((prev) => ({
            ...prev,
            theme_id: themeCode,
            text_color: found?.default_text_color || prev.text_color,
        }));
    };

    const handleApplyPreset = (presetStickers: StickerConfig[]) => {
        // Loc bo sticker neu khong co trong catalog hien tai
        const validStickers = presetStickers
            .filter((item) => Boolean(stickersMap[item.id]))
            .slice(0, MAX_STICKERS_PER_CARD)
            .map((item) => ({ ...item }));

        setDesignConfig((prev) => ({ ...prev, stickers: validStickers }));
        setSelectedStickerIndex(null);
    };

    const handleAddSticker = (stickerCode: string) => {
        setErrorMessage("");
        if (designConfig.stickers.length >= MAX_STICKERS_PER_CARD) {
            setErrorMessage(`Tối đa ${MAX_STICKERS_PER_CARD} sticker trên mỗi thiệp.`);
            return;
        }

        // Dat lech nhe vi tri theo so thu tu de tranh chong khit len nhau
        const offset = (designConfig.stickers.length % 5) * 6;
        const newSticker: StickerConfig = {
            id: stickerCode,
            x: 20 + offset,
            y: 22 + offset,
            scale: 1.0,
            rotation: 0,
        };

        const nextIndex = designConfig.stickers.length;
        setDesignConfig((prev) => ({
            ...prev,
            stickers: [...prev.stickers, newSticker],
        }));
        setSelectedStickerIndex(nextIndex);
    };

    const handleMoveSticker = (index: number, x: number, y: number) => {
        setDesignConfig((prev) => ({
            ...prev,
            stickers: prev.stickers.map((item, idx) =>
                idx === index ? { ...item, x, y } : item
            ),
        }));
    };

    const handleUpdateSelectedSticker = (
        patch: Partial<Pick<StickerConfig, "scale" | "rotation">>
    ) => {
        if (selectedStickerIndex === null) return;
        setDesignConfig((prev) => ({
            ...prev,
            stickers: prev.stickers.map((item, idx) => {
                if (idx !== selectedStickerIndex) return item;
                const nextScale = Math.min(2.2, Math.max(0.6, patch.scale ?? item.scale));
                const nextRotation = Math.min(180, Math.max(-180, patch.rotation ?? item.rotation));
                return {
                    ...item,
                    scale: Math.round(nextScale * 10) / 10,
                    rotation: Math.round(nextRotation),
                };
            }),
        }));
    };

    const handleRemoveSelectedSticker = () => {
        if (selectedStickerIndex === null) return;
        setDesignConfig((prev) => ({
            ...prev,
            stickers: prev.stickers.filter((_, idx) => idx !== selectedStickerIndex),
        }));
        setSelectedStickerIndex(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage("");
        setIsSubmitting(true);

        try {
            const result = await createCard({
                sender_name: senderName,
                receiver_name: receiverName,
                message,
                design_config: designConfig,
                turnstile_token: turnstileToken,
            });
            setCreatedSlug(result.slug);
        } catch (err) {
            setErrorMessage(
                err instanceof Error ? err.message : "Đã có lỗi xảy ra, vui lòng thử lại."
            );
        } finally {
            setIsSubmitting(false);
            setTurnstileToken("");
            if (turnstileWidgetIdRef.current && window.turnstile) {
                window.turnstile.reset(turnstileWidgetIdRef.current);
            }
        }
    };

    return (
        <div className="mx-auto flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden lg:flex-row lg:items-center lg:gap-8 lg:px-6">
            {/* Khu vuc xem truoc va keo tha sticker */}
            <div className="flex flex-1 items-center justify-center bg-red-950/60 px-4 py-3 lg:w-[420px] lg:flex-none lg:bg-transparent">
                <div className="w-full max-w-[260px] sm:max-w-[300px] lg:max-w-[380px]">
                    <CardCanvas
                        senderName={senderName}
                        receiverName={receiverName}
                        message={message}
                        designConfig={designConfig}
                        theme={currentTheme}
                        stickersMap={stickersMap}
                        editable
                        selectedStickerIndex={selectedStickerIndex}
                        onSelectSticker={setSelectedStickerIndex}
                        onMoveSticker={handleMoveSticker}
                    />
                </div>
            </div>

            {/* Bang dieu khien thao tac mot tay tren mobile */}
            <form
                onSubmit={handleSubmit}
                className="flex max-h-[52dvh] flex-col rounded-t-3xl border-t border-amber-300/20 bg-red-900/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-2xl lg:max-h-[85dvh] lg:flex-1 lg:rounded-3xl lg:border lg:p-6"
            >
                <div className="mb-3 flex gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveTab("style")}
                        className={`min-h-[44px] flex-1 rounded-xl text-sm font-semibold transition ${activeTab === "style"
                            ? "bg-amber-400 text-red-950"
                            : "bg-red-950/50 text-amber-100"
                            }`}
                    >
                        Mẫu & Nhạc
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("stickers")}
                        className={`min-h-[44px] flex-1 rounded-xl text-sm font-semibold transition ${activeTab === "stickers"
                            ? "bg-amber-400 text-red-950"
                            : "bg-red-950/50 text-amber-100"
                            }`}
                    >
                        Trang trí ({designConfig.stickers.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("message")}
                        className={`min-h-[44px] flex-1 rounded-xl text-sm font-semibold transition ${activeTab === "message"
                            ? "bg-amber-400 text-red-950"
                            : "bg-red-950/50 text-amber-100"
                            }`}
                    >
                        Lời chúc
                    </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto pr-1">
                    {activeTab === "style" && (
                        <>
                            <div>
                                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-amber-200/80">
                                    Chọn mẫu thiệp
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                    {catalog.themes.map((theme) => (
                                        <button
                                            key={theme.code}
                                            type="button"
                                            onClick={() => handleSelectTheme(theme.code)}
                                            className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-sm font-medium transition ${designConfig.theme_id === theme.code
                                                ? "border-amber-300 bg-amber-400/20 text-amber-100"
                                                : "border-amber-300/20 bg-red-950/40 text-amber-100/80"
                                                }`}
                                        >
                                            {theme.name}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-amber-200/80">
                                    Chọn nhạc nền
                                </p>
                                <select
                                    value={designConfig.music_id}
                                    onChange={(e) =>
                                        setDesignConfig((prev) => ({
                                            ...prev,
                                            music_id: e.target.value,
                                        }))
                                    }
                                    className="min-h-[44px] w-full rounded-xl border border-amber-300/30 bg-red-950 px-3 text-base text-amber-100 outline-none"
                                >
                                    <option value="">Không phát nhạc</option>
                                    {catalog.music.map((track) => (
                                        <option key={track.code} value={track.code}>
                                            {track.title}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-amber-200/80">
                                        Font chữ
                                    </p>
                                    <select
                                        value={designConfig.font_family}
                                        onChange={(e) =>
                                            setDesignConfig((prev) => ({
                                                ...prev,
                                                font_family: e.target.value as FontFamilyKey,
                                            }))
                                        }
                                        className="min-h-[44px] w-full rounded-xl border border-amber-300/30 bg-red-950 px-3 text-base text-amber-100 outline-none"
                                    >
                                        {FONT_OPTIONS.map((font) => (
                                            <option key={font.key} value={font.key}>
                                                {font.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-amber-200/80">
                                        Màu chữ
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {TEXT_COLOR_PRESETS.map((preset) => (
                                            <button
                                                key={preset.hex}
                                                type="button"
                                                aria-label={preset.label}
                                                onClick={() =>
                                                    setDesignConfig((prev) => ({
                                                        ...prev,
                                                        text_color: preset.hex,
                                                    }))
                                                }
                                                className={`h-11 w-11 rounded-full border-2 transition ${designConfig.text_color === preset.hex
                                                    ? "scale-105 border-white"
                                                    : "border-amber-200/30"
                                                    }`}
                                                style={{ backgroundColor: preset.hex }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {activeTab === "stickers" && (
                        <div className="space-y-4">
                            <div>
                                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-amber-200/80">
                                    Bố cục nhanh (1 chạm)
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {STICKER_PRESET_LAYOUTS.map((preset) => (
                                        <button
                                            key={preset.key}
                                            type="button"
                                            onClick={() => handleApplyPreset(preset.stickers)}
                                            className="min-h-[44px] rounded-xl border border-amber-300/30 bg-red-950/60 px-3.5 text-sm font-medium text-amber-100 transition hover:bg-amber-400/20"
                                        >
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-amber-200/80">
                                    Thêm Sticker / Charm (tối đa {MAX_STICKERS_PER_CARD})
                                </p>
                                <div className="grid grid-cols-4 gap-2">
                                    {catalog.stickers.map((sticker) => (
                                        <button
                                            key={sticker.code}
                                            type="button"
                                            onClick={() => handleAddSticker(sticker.code)}
                                            className="flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-xl border border-amber-300/20 bg-red-950/40 p-2 text-xs text-amber-100 transition active:scale-95"
                                        >
                                            <img
                                                src={getAssetUrl(sticker.image_path)}
                                                alt={sticker.name}
                                                loading="lazy"
                                                className="h-8 w-8 object-contain"
                                            />
                                            <span className="w-full truncate text-center text-[11px]">
                                                {sticker.name}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {selectedSticker ? (
                                <div className="rounded-2xl border border-amber-300/30 bg-red-950/70 p-3">
                                    <p className="mb-2 text-xs font-medium text-amber-200">
                                        Chỉnh sticker đang chọn (kéo trực tiếp trên thiệp để đổi vị trí)
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            aria-label="Thu nhỏ"
                                            onClick={() =>
                                                handleUpdateSelectedSticker({ scale: selectedSticker.scale - 0.1 })
                                            }
                                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-red-900 text-amber-100"
                                        >
                                            <ZoomOut className="h-5 w-5" />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Phóng to"
                                            onClick={() =>
                                                handleUpdateSelectedSticker({ scale: selectedSticker.scale + 0.1 })
                                            }
                                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-red-900 text-amber-100"
                                        >
                                            <ZoomIn className="h-5 w-5" />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Xoay trái"
                                            onClick={() =>
                                                handleUpdateSelectedSticker({ rotation: selectedSticker.rotation - 15 })
                                            }
                                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-red-900 text-amber-100"
                                        >
                                            <RotateCcw className="h-5 w-5" />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Xoay phải"
                                            onClick={() =>
                                                handleUpdateSelectedSticker({ rotation: selectedSticker.rotation + 15 })
                                            }
                                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-red-900 text-amber-100"
                                        >
                                            <RotateCw className="h-5 w-5" />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Xóa sticker"
                                            onClick={handleRemoveSelectedSticker}
                                            className="ml-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-red-700/80 px-3 text-sm font-medium text-white"
                                        >
                                            <Trash2 className="h-5 w-5" />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-xs text-amber-200/70">
                                    Mẹo: Chạm vào sticker trên khung thiệp để kéo vị trí, phóng to hoặc xoay góc.
                                </p>
                            )}
                        </div>
                    )}

                    {activeTab === "message" && (
                        <div className="space-y-3">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-amber-200/80">
                                    Tên người nhận
                                </label>
                                <input
                                    type="text"
                                    required
                                    maxLength={MAX_NAME_LENGTH}
                                    value={receiverName}
                                    onChange={(e) => setReceiverName(e.target.value)}
                                    placeholder="Ví dụ: Bố Mẹ, Anh Minh..."
                                    className="min-h-[44px] w-full rounded-xl border border-amber-300/30 bg-red-950 px-3 text-base text-amber-50 placeholder:text-amber-200/40 outline-none focus:border-amber-300"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-amber-200/80">
                                    Tên người gửi
                                </label>
                                <input
                                    type="text"
                                    required
                                    maxLength={MAX_NAME_LENGTH}
                                    value={senderName}
                                    onChange={(e) => setSenderName(e.target.value)}
                                    placeholder="Tên của bạn"
                                    className="min-h-[44px] w-full rounded-xl border border-amber-300/30 bg-red-950 px-3 text-base text-amber-50 placeholder:text-amber-200/40 outline-none focus:border-amber-300"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-amber-200/80">
                                    Lời chúc Tết ({message.length}/{MAX_MESSAGE_LENGTH})
                                </label>
                                <textarea
                                    required
                                    rows={3}
                                    maxLength={MAX_MESSAGE_LENGTH}
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder="Nhập lời chúc năm mới..."
                                    className="w-full rounded-xl border border-amber-300/30 bg-red-950 p-3 text-base text-amber-50 placeholder:text-amber-200/40 outline-none focus:border-amber-300"
                                />
                            </div>
                        </div>
                    )}
                </div>

                {turnstileSiteKey ? (
                    <>
                        <Script
                            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
                            strategy="afterInteractive"
                            onLoad={() => setTurnstileReady(true)}
                        />
                        <div ref={turnstileContainerRef} className="mt-2 flex justify-center" />
                    </>
                ) : null}

                {errorMessage ? (
                    <p className="mt-2 text-center text-sm text-red-200">{errorMessage}</p>
                ) : null}

                <div className="mt-3">
                    {activeTab !== "message" ? (
                        <button
                            type="button"
                            onClick={() =>
                                setActiveTab(activeTab === "style" ? "stickers" : "message")
                            }
                            className="min-h-[44px] w-full rounded-full bg-amber-400 px-6 py-2.5 text-base font-bold text-red-950 transition active:scale-[0.98]"
                        >
                            {activeTab === "style" ? "Tiếp tục trang trí" : "Tiếp tục viết lời chúc"}
                        </button>
                    ) : (
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="min-h-[44px] w-full rounded-full bg-amber-400 px-6 py-2.5 text-base font-bold text-red-950 transition active:scale-[0.98] disabled:opacity-60"
                        >
                            {isSubmitting ? "Đang tạo thiệp..." : "Tạo thiệp ngay"}
                        </button>
                    )}
                </div>
            </form>

            {createdSlug ? (
                <ShareModal
                    slug={createdSlug}
                    senderName={senderName}
                    receiverName={receiverName}
                    onClose={() => setCreatedSlug(null)}
                    onCreateAnother={() => {
                        setCreatedSlug(null);
                        setSelectedStickerIndex(null);
                        setSenderName("");
                        setReceiverName("");
                        setMessage("");
                        setActiveTab("style");
                    }}
                />
            ) : null}
        </div>
    );
}