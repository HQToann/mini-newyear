import type {
    AssetsCatalog,
    CardCreatePayload,
    CardCreateResponse,
    CardDetail,
} from "@/types/card";

function getApiBaseUrl(isServer: boolean): string {
    if (isServer) {
        return (
            process.env.INTERNAL_API_URL || "http://backend:8000/api/v1"
        ).replace(/\/+$/, "");
    }
    return (process.env.NEXT_PUBLIC_API_URL || "/api/v1").replace(/\/+$/, "");
}

export async function fetchAssetsCatalog(
    isServer = false
): Promise<AssetsCatalog> {
    const baseUrl = getApiBaseUrl(isServer);
    const res = await fetch(`${baseUrl}/assets/`, {
        cache: "no-store",
    });

    if (!res.ok) {
        throw new Error("Không thể tải danh mục tài nguyên thiệp.");
    }

    return res.json();
}

export async function createCard(
    payload: CardCreatePayload
): Promise<CardCreateResponse> {
    const baseUrl = getApiBaseUrl(false);
    const res = await fetch(`${baseUrl}/cards/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        const firstError =
            typeof errorBody === "object" && errorBody !== null
                ? Object.values(errorBody).flat()[0]
                : null;
        throw new Error(
            typeof firstError === "string"
                ? firstError
                : "Không thể tạo thiệp, vui lòng kiểm tra lại thông tin."
        );
    }

    return res.json();
}

export async function fetchCardBySlug(
    slug: string
): Promise<CardDetail | null> {
    const baseUrl = getApiBaseUrl(true);
    const res = await fetch(`${baseUrl}/cards/${encodeURIComponent(slug)}/`, {
        cache: "no-store",
    });

    if (res.status === 404) {
        return null;
    }

    if (!res.ok) {
        throw new Error("Không thể tải thông tin thiệp.");
    }

    return res.json();
}

export async function trackCardView(slug: string): Promise<void> {
    const baseUrl = getApiBaseUrl(false);
    try {
        await fetch(`${baseUrl}/cards/${encodeURIComponent(slug)}/view/`, {
            method: "POST",
        });
    } catch {
        // Bo qua loi thong ke luot xem de khong anh huong trai nghiem nguoi dung
    }
}