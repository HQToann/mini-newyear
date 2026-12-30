from django.core.cache import cache
from .models import MusicTrack, Sticker, Theme
from .serializers import MusicTrackSerializer, StickerSerializer, ThemeSerializer

ASSETS_CACHE_KEY = "assets:catalog:v1"
ASSETS_CACHE_TTL = 60 * 60 * 24


def get_active_assets_catalog() -> dict:
    # Uu tien doc danh muc asset tu Redis cache trong 24h
    cached_catalog = cache.get(ASSETS_CACHE_KEY)
    if cached_catalog is not None:
        return cached_catalog

    themes = Theme.objects.filter(is_active=True)
    stickers = Sticker.objects.filter(is_active=True)
    music_tracks = MusicTrack.objects.filter(is_active=True)

    catalog = {
        "themes": ThemeSerializer(themes, many=True).data,
        "stickers": StickerSerializer(stickers, many=True).data,
        "music": MusicTrackSerializer(music_tracks, many=True).data,
    }
    cache.set(ASSETS_CACHE_KEY, catalog, timeout=ASSETS_CACHE_TTL)
    return catalog


def get_valid_asset_codes() -> dict[str, set[str]]:
    # Tra ve tap hop ma code hop le de validate payload tao thiep
    catalog = get_active_assets_catalog()
    return {
        "themes": {item["code"] for item in catalog["themes"]},
        "stickers": {item["code"] for item in catalog["stickers"]},
        "music": {item["code"] for item in catalog["music"]},
    }


def invalidate_assets_cache() -> None:
    cache.delete(ASSETS_CACHE_KEY)