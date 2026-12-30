import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EnvelopeIntro } from "@/components/EnvelopeIntro";
import { fetchAssetsCatalog, fetchCardBySlug } from "@/lib/api";
import { getAbsoluteAssetUrl, getSiteUrl } from "@/lib/constants";

export const dynamic = "force-dynamic";

interface CardPageProps {
    params: Promise<{ slug: string }>;
}

export async function generateMetadata({
    params,
}: CardPageProps): Promise<Metadata> {
    const { slug } = await params;
    const [card, catalog] = await Promise.all([
        fetchCardBySlug(slug),
        fetchAssetsCatalog(true),
    ]);

    if (!card) {
        return {
            title: "Thiệp không tồn tại",
            description: "Liên kết thiệp chúc Tết không hợp lệ hoặc đã hết hạn.",
        };
    }

    const theme = catalog.themes.find(
        (t) => t.code === card.design_config.theme_id
    );
    const ogImageUrl = theme
        ? getAbsoluteAssetUrl(theme.og_image_path)
        : getAbsoluteAssetUrl("og/tet_do_truyen_thong.png");

    const shortMessage =
        card.message.length > 120
            ? `${card.message.slice(0, 117)}...`
            : card.message;
    const pageUrl = `${getSiteUrl()}/c/${card.slug}`;
    const title = `Bạn nhận được một thiệp chúc Tết từ ${card.sender_name} 🧧`;

    return {
        title,
        description: shortMessage,
        openGraph: {
            type: "website",
            locale: "vi_VN",
            url: pageUrl,
            title,
            description: shortMessage,
            images: [
                {
                    url: ogImageUrl,
                    width: 1200,
                    height: 630,
                    alt: `Thiệp chúc Tết từ ${card.sender_name}`,
                },
            ],
        },
    };
}

export default async function CardViewerPage({ params }: CardPageProps) {
    const { slug } = await params;

    const [card, catalog] = await Promise.all([
        fetchCardBySlug(slug),
        fetchAssetsCatalog(true),
    ]);

    if (!card) {
        notFound();
    }

    return <EnvelopeIntro card={card} catalog={catalog} />;
}