"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Volume2, VolumeX, Sparkles } from "lucide-react";
import { trackCardView } from "@/lib/api";
import { getAssetUrl } from "@/lib/constants";
import type { AssetsCatalog, CardDetail, StickerAsset } from "@/types/card";
import { CardCanvas } from "./CardCanvas";

interface EnvelopeIntroProps {
    card: CardDetail;
    catalog: AssetsCatalog;
}

export function EnvelopeIntro({ card, catalog }: EnvelopeIntroProps) {
    const [isOpened, setIsOpened] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    const theme = useMemo(
        () => catalog.themes.find((t) => t.code === card.design_config.theme_id),
        [catalog.themes, card.design_config.theme_id]
    );

    const musicTrack = useMemo(
        () => catalog.music.find((m) => m.code === card.design_config.music_id),
        [catalog.music, card.design_config.music_id]
    );

    const stickersMap = useMemo(() => {
        const map: Record<string, StickerAsset> = {};
        for (const s of catalog.stickers) {
            map[s.code] = s;
        }
        return map;
    }, [catalog.stickers]);

    const handleOpenCard = () => {
        setIsOpened(true);
        trackCardView(card.slug);

        // Kich hoat phat nhac ngay trong su kien cham de mo khoa autoplay iOS/Zalo
        if (musicTrack && audioRef.current) {
            audioRef.current.src = getAssetUrl(musicTrack.audio_path);
            audioRef.current
                .play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
        }
    };

    const handleToggleAudio = () => {
        if (!audioRef.current || !musicTrack) return;

        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            if (!audioRef.current.src) {
                audioRef.current.src = getAssetUrl(musicTrack.audio_path);
            }
            audioRef.current
                .play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
        }
    };

    return (
        <main className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-red-950 px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            {theme ? (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 hidden scale-110 opacity-35 blur-3xl lg:block"
                    style={{
                        backgroundImage: `url("${getAssetUrl(theme.bg_path)}")`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                    }}
                />
            ) : null}

            <audio ref={audioRef} loop preload="none" />

            {!isOpened ? (
                <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4 }}
                    className="relative z-10 flex aspect-[3/4] w-full max-w-[380px] flex-col items-center justify-between rounded-2xl border-2 border-amber-400/70 bg-gradient-to-b from-red-700 via-red-800 to-red-950 p-6 text-center shadow-2xl"
                >
                    <div className="pt-4">
                        <span className="inline-block rounded-full border border-amber-300/40 bg-red-950/50 px-4 py-1 text-xs uppercase tracking-widest text-amber-200">
                            Thiệp Chúc Tết
                        </span>
                    </div>

                    <div className="space-y-3">
                        <p className="text-sm text-amber-100/80">Gửi đến</p>
                        <h1 className="font-serif text-3xl font-bold text-amber-200">
                            {card.receiver_name}
                        </h1>
                        <p className="text-sm text-amber-100/80">
                            Từ <span className="font-semibold text-amber-100">{card.sender_name}</span>
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleOpenCard}
                        className="mb-4 inline-flex min-h-[48px] w-full max-w-[220px] items-center justify-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-base font-bold text-red-950 shadow-lg transition active:scale-95"
                    >
                        <Sparkles className="h-5 w-5" />
                        Mở thiệp
                    </button>
                </motion.div>
            ) : (
                <motion.div
                    initial={{ opacity: 0, y: 18, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.45 }}
                    className="relative z-10 flex w-full max-w-[400px] flex-col items-center gap-4"
                >
                    <CardCanvas
                        senderName={card.sender_name}
                        receiverName={card.receiver_name}
                        message={card.message}
                        designConfig={card.design_config}
                        theme={theme}
                        stickersMap={stickersMap}
                    />

                    <div className="flex w-full items-center justify-between gap-3">
                        {musicTrack ? (
                            <button
                                type="button"
                                onClick={handleToggleAudio}
                                aria-label={isPlaying ? "Tắt nhạc" : "Bật nhạc"}
                                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border border-amber-300/40 bg-red-900/80 px-4 py-2 text-sm font-medium text-amber-100 transition hover:bg-red-800"
                            >
                                {isPlaying ? (
                                    <Volume2 className="h-5 w-5 text-amber-300" />
                                ) : (
                                    <VolumeX className="h-5 w-5 text-amber-200/70" />
                                )}
                                <span className="max-w-[140px] truncate">{musicTrack.title}</span>
                            </button>
                        ) : (
                            <span />
                        )}

                        <Link
                            href="/create"
                            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-red-950 transition hover:bg-amber-300"
                        >
                            Tạo thiệp của bạn
                        </Link>
                    </div>
                </motion.div>
            )}
        </main>
    );
}