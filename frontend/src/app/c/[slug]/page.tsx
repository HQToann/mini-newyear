import { notFound } from "next/navigation";
import { EnvelopeIntro } from "@/components/EnvelopeIntro";
import { fetchAssetsCatalog, fetchCardBySlug } from "@/lib/api";

export const dynamic = "force-dynamic";

interface CardPageProps {
    params: Promise<{ slug: string }>;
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