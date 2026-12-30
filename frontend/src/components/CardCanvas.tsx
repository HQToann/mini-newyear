"use client";

import { useRef } from "react";
import {
    FONT_CLASS_MAP,
    getAssetUrl,
    getSafeTextColor,
} from "@/lib/constants";
import type { DesignConfig, StickerAsset, ThemeAsset } from "@/types/card";

interface CardCanvasProps {
    senderName: string;
    receiverName: string;
    message: string;
    designConfig: DesignConfig;
    theme?: ThemeAsset;
    stickersMap: Record<string, StickerAsset>;
    editable?: boolean;
    selectedStickerIndex?: number | null;
    onSelectSticker?: (index: number | null) => void;
    onMoveSticker?: (index: number, x: number, y: number) => void;
}

function clampPercent(value: number): number {
    const clamped = Math.min(100, Math.max(0, value));
    return Math.round(clamped * 10) / 10;
}

export function CardCanvas({
    senderName,
    receiverName,
    message,
    designConfig,
    theme,
    stickersMap,
    editable = false,
    selectedStickerIndex = null,
    onSelectSticker,
    onMoveSticker,
}: CardCanvasProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const draggingIndexRef = useRef<number | null>(null);

    const fontClass =
        FONT_CLASS_MAP[designConfig.font_family] || "font-serif";
    const textColor = getSafeTextColor(designConfig.text_color);
    const bgUrl = theme ? getAssetUrl(theme.bg_path) : null;

    const updatePositionFromPointer = (
        index: number,
        clientX: number,
        clientY: number
    ) => {
        if (!containerRef.current || !onMoveSticker) return;
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const x = clampPercent(((clientX - rect.left) / rect.width) * 100);
        const y = clampPercent(((clientY - rect.top) / rect.height) * 100);
        onMoveSticker(index, x, y);
    };

    return (
        <div
            ref={containerRef}
            onClick={() => {
                if (editable && onSelectSticker) {
                    onSelectSticker(null);
                }
            }}
            className={`relative aspect-[3/4] w-full max-w-[400px] overflow-hidden rounded-2xl border border-amber-300/40 bg-red-900 shadow-2xl select-none ${editable ? "touch-none" : ""
                }`}
            style={{
                backgroundImage: bgUrl ? `url("${bgUrl}")` : undefined,
                backgroundSize: "cover",
                backgroundPosition: "center",
            }}
        >
            {/* Lop phu nhe giup chu de doc tren moi nen */}
            <div className="pointer-events-none absolute inset-0 bg-black/10" />

            {/* Noi dung loi chuc o trung tam thiep */}
            <div
                className={`pointer-events-none relative z-10 flex h-full flex-col justify-between px-6 py-8 text-center ${fontClass}`}
                style={{ color: textColor }}
            >
                <div className="pt-2">
                    <p className="text-xs uppercase tracking-[0.2em] opacity-80">
                        Chúc Mừng Năm Mới
                    </p>
                    <p className="mt-2 text-lg font-semibold">
                        Gửi: {receiverName || "Bạn thân mến"}
                    </p>
                </div>

                <div className="my-auto max-h-[55%] overflow-y-auto px-2">
                    <p className="whitespace-pre-wrap break-words text-base leading-relaxed sm:text-lg">
                        {message || "Kính chúc năm mới An Khang, Thịnh Vượng và Vạn Sự Như Ý."}
                    </p>
                </div>

                <div className="pb-1">
                    <p className="text-sm opacity-90">
                        Thân gửi,{" "}
                        <span className="font-semibold">
                            {senderName || "Người gửi"}
                        </span>
                    </p>
                </div>
            </div>

            {/* Lop sticker nam tren cung de de cham keo trong che do Editor */}
            {designConfig.stickers.map((item, index) => {
                const asset = stickersMap[item.id];
                if (!asset) return null;

                const isSelected = editable && selectedStickerIndex === index;

                return (
                    <div
                        key={`${item.id}-${index}`}
                        onClick={(e) => {
                            if (!editable) return;
                            e.stopPropagation();
                            onSelectSticker?.(index);
                        }}
                        onPointerDown={(e) => {
                            if (!editable) return;
                            e.stopPropagation();
                            e.currentTarget.setPointerCapture(e.pointerId);
                            draggingIndexRef.current = index;
                            onSelectSticker?.(index);
                        }}
                        onPointerMove={(e) => {
                            if (!editable || draggingIndexRef.current !== index) return;
                            updatePositionFromPointer(index, e.clientX, e.clientY);
                        }}
                        onPointerUp={(e) => {
                            if (!editable || draggingIndexRef.current !== index) return;
                            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                e.currentTarget.releasePointerCapture(e.pointerId);
                            }
                            draggingIndexRef.current = null;
                        }}
                        onPointerCancel={() => {
                            draggingIndexRef.current = null;
                        }}
                        className={`absolute z-20 flex h-14 w-14 items-center justify-center rounded-xl transition-shadow ${editable ? "cursor-grab touch-none active:cursor-grabbing" : "pointer-events-none"
                            } ${isSelected
                                ? "ring-2 ring-amber-300 bg-black/20"
                                : ""
                            }`}
                        style={{
                            left: `${item.x}%`,
                            top: `${item.y}%`,
                            transform: `translate(-50%, -50%) scale(${item.scale}) rotate(${item.rotation}deg)`,
                        }}
                    >
                        <img
                            src={getAssetUrl(asset.image_path)}
                            alt={asset.name}
                            draggable={false}
                            className="pointer-events-none h-12 w-12 object-contain"
                        />
                    </div>
                );
            })}
        </div>
    );
}