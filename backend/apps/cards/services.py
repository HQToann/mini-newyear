from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.http import Http404
from django_redis import get_redis_connection
from nanoid import generate
from .models import Card
from .serializers import CardDetailSerializer
from .validators import validate_and_sanitize_card_payload

SLUG_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-"
SLUG_LENGTH = 12
CARD_CACHE_TTL = 60 * 60 * 24


def _card_cache_key(slug: str) -> str:
    return f"card:detail:v1:{slug}"


def _generate_slug() -> str:
    return generate(SLUG_ALPHABET, SLUG_LENGTH)


def create_card(raw_payload: dict) -> Card:
    cleaned = validate_and_sanitize_card_payload(raw_payload)

    # Thu sinh slug ngau nhien va xu ly truong hop hiem gap trung lap
    for _ in range(5):
        slug = _generate_slug()
        try:
            with transaction.atomic():
                card = Card.objects.create(
                    slug=slug,
                    sender_name=cleaned["sender_name"],
                    receiver_name=cleaned["receiver_name"],
                    message=cleaned["message"],
                    design_config=cleaned["design_config"],
                )
            serialized = CardDetailSerializer(card).data
            cache.set(_card_cache_key(card.slug), serialized, timeout=CARD_CACHE_TTL)
            return card
        except IntegrityError:
            continue

    raise RuntimeError("Không thể sinh mã thiệp duy nhất, vui lòng thử lại.")


def get_card_by_slug(slug: str) -> dict:
    cache_key = _card_cache_key(slug)
    cached_card = cache.get(cache_key)
    if cached_card is not None:
        return cached_card

    try:
        card = Card.objects.get(slug=slug)
    except Card.DoesNotExist:
        raise Http404("Thiệp không tồn tại hoặc đã hết hạn.")

    serialized = CardDetailSerializer(card).data
    cache.set(cache_key, serialized, timeout=CARD_CACHE_TTL)
    return serialized


def increment_card_view(slug: str) -> int:
    # Dam bao thiep ton tai truoc khi tang bo dem tren Redis
    get_card_by_slug(slug)
    redis_conn = get_redis_connection("default")
    return int(redis_conn.incr(f"card:views:{slug}"))