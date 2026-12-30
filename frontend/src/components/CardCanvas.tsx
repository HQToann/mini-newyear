"use client";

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
}

export function CardCanvas({
    senderName,
    receiverName,
    message,
    designConfig,
    theme,
    stickersMap,
}: CardCanvasProps) {
    const fontClass =
        FONT_CLASS_MAP[designConfig.font_family] || "font-serif";
    const textColor = getSafeTextColor(designConfig.text_color);
    const bgUrl = theme ? getAssetUrl(theme.bg_path) : null;

    return (
        <div
            className="relative aspect-[3/4] w-full max-w-[400px] overflow-hidden rounded-2xl border border-amber-300/40 bg-red-900 shadow-2xl select-none"
            style={{
                backgroundImage: bgUrl ? `url("${bgUrl}")` : undefined,
                backgroundSize: "cover",
                backgroundPosition: "center",
            }}
        >
            {/* Lop phu nhe giup chu de doc tren moi nen */}
            <div className="absolute inset-0 bg-black/10 pointer-events-none" />

            {/* Hien thi sticker theo toa do phan tram */}
            {designConfig.stickers.map((item, index) => {
                const asset = stickersMap[item.id];
                if (!asset) return null;

                return (
                    <img
                        key={`${item.id}-${index}`}
                        src={getAssetUrl(asset.image_path)}
                        alt={asset.name}
                        draggable={false}
                        className="pointer-events-none absolute h-14 w-14 object-contain"
                        style={{
                            left: `${item.x}%`,
                            top: `${item.y}%`,
                            transform: `translate(-50%, -50%) scale(${item.scale}) rotate(${item.rotation}deg)`,
                        }}
                    />
                );
            })}

            {/* Noi dung loi chuc o trung tam thiep */}
            <div
                className={`relative z-10 flex h-full flex-col justify-between px-6 py-8 text-center ${fontClass}`}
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
        </div>
    );
}