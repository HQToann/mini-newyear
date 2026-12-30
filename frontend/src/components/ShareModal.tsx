"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Share2, X } from "lucide-react";
import { getSiteUrl } from "@/lib/constants";

interface ShareModalProps {
    slug: string;
    senderName: string;
    receiverName: string;
    onClose: () => void;
    onCreateAnother: () => void;
}

export function ShareModal({
    slug,
    senderName,
    receiverName,
    onClose,
    onCreateAnother,
}: ShareModalProps) {
    const [shareUrl, setShareUrl] = useState(`${getSiteUrl()}/c/${slug}`);
    const [copied, setCopied] = useState(false);
    const [canWebShare, setCanWebShare] = useState(false);
    const zaloAppId = process.env.NEXT_PUBLIC_ZALO_APP_ID || "";

    useEffect(() => {
        if (typeof window !== "undefined") {
            setShareUrl(`${window.location.origin}/c/${slug}`);
            setCanWebShare(typeof navigator.share === "function");
        }
    }, [slug]);

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
        } catch {
            // Du phong cho mot so WebView cu khong ho tro Clipboard API
            const textarea = document.createElement("textarea");
            textarea.value = shareUrl;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand("copy");
            document.body.removeChild(textarea);
            setCopied(true);
        }
        setTimeout(() => setCopied(false), 2500);
    };

    const handleNativeShare = async () => {
        if (!canWebShare) return;
        try {
            await navigator.share({
                title: `Thiệp chúc Tết từ ${senderName}`,
                text: `Gửi ${receiverName} một tấm thiệp chúc Tết`,
                url: shareUrl,
            });
        } catch {
            // Nguoi dung huy hop thoai chia se he thong
        }
    };

    const handleZaloShareFallback = () => {
        const encodedUrl = encodeURIComponent(shareUrl);
        const zaloShareUrl = `https://zalo.me/share?url=${encodedUrl}${zaloAppId ? `&app_id=${encodeURIComponent(zaloAppId)}` : ""
            }`;
        window.open(zaloShareUrl, "_blank", "noopener,noreferrer");
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-modal-title"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
            <div className="w-full max-w-md rounded-t-3xl border border-amber-300/30 bg-red-900 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-amber-50 shadow-2xl sm:rounded-3xl sm:pb-6">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2
                            id="share-modal-title"
                            className="font-serif text-xl font-bold text-amber-200"
                        >
                            Tạo thiệp thành công
                        </h2>
                        <p className="mt-1 text-sm text-amber-100/80">
                            Sao chép liên kết bên dưới và dán vào Zalo để gửi kèm ảnh bìa xem trước.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Đóng"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-red-950/60 text-amber-200"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-300/30 bg-red-950 px-3 py-2">
                    <input
                        type="text"
                        readOnly
                        value={shareUrl}
                        aria-label="Liên kết thiệp chúc Tết"
                        className="min-h-[40px] w-full bg-transparent text-base text-amber-100 outline-none"
                    />
                </div>

                <div className="mt-4 space-y-2.5">
                    <button
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-base font-bold text-red-950 transition active:scale-[0.98]"
                    >
                        {copied ? (
                            <>
                                <Check className="h-5 w-5" />
                                Đã sao chép liên kết
                            </>
                        ) : (
                            <>
                                <Copy className="h-5 w-5" />
                                Sao chép liên kết gửi Zalo
                            </>
                        )}
                    </button>

                    {canWebShare ? (
                        <button
                            type="button"
                            onClick={handleNativeShare}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-amber-300/40 bg-red-950/70 px-5 py-2.5 text-base font-semibold text-amber-100 transition hover:bg-red-950"
                        >
                            <Share2 className="h-5 w-5" />
                            Chia sẻ qua ứng dụng khác
                        </button>
                    ) : null}

                    {zaloAppId ? (
                        <button
                            type="button"
                            onClick={handleZaloShareFallback}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-sky-400/50 bg-sky-600/20 px-5 py-2.5 text-base font-semibold text-sky-100 transition hover:bg-sky-600/30"
                        >
                            Mở cửa sổ chia sẻ Zalo
                        </button>
                    ) : null}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-amber-300/20 pt-4">
                    <Link
                        href={`/c/${slug}`}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-950/60 px-4 text-sm font-medium text-amber-200 hover:bg-red-950"
                    >
                        <ExternalLink className="h-4 w-4" />
                        Xem thử thiệp
                    </Link>
                    <button
                        type="button"
                        onClick={onCreateAnother}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-amber-300/30 px-4 text-sm font-medium text-amber-100 hover:bg-red-950/40"
                    >
                        Tạo thiệp mới
                    </button>
                </div>
            </div>
        </div>
    );
}