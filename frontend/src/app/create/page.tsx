import { EditorPanel } from "@/components/EditorPanel";
import { fetchAssetsCatalog } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function CreateCardPage() {
    const catalog = await fetchAssetsCatalog(true);

    return (
        <main className="min-h-[100dvh] bg-red-950">
            <EditorPanel catalog={catalog} />
        </main>
    );
}