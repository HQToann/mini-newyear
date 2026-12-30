from datetime import timedelta
from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from django_redis import get_redis_connection
from apps.cards.models import Card

VIEW_KEY_PREFIX = "card:views:"
DELETE_BATCH_SIZE = 1000


class Command(BaseCommand):
    help = "Dong bo luot xem tu Redis ve PostgreSQL va xoa thiep qua han."

    def add_arguments(self, parser):
        parser.add_argument(
            "--flush-views",
            action="store_true",
            help="Dong bo bo dem view tu Redis vao bang cards.",
        )
        parser.add_argument(
            "--cleanup-days",
            type=int,
            default=0,
            help="Xoa cac thiep cu hon so ngay chi dinh (mac dinh 0 la bo qua).",
        )

    def handle(self, *args, **options):
        if options["flush_views"]:
            flushed_count = self._flush_redis_views()
            self.stdout.write(
                self.style.SUCCESS(f"Da dong bo luot xem cho {flushed_count} thiep.")
            )

        cleanup_days = options["cleanup_days"]
        if cleanup_days > 0:
            deleted_count = self._cleanup_old_cards(cleanup_days)
            self.stdout.write(
                self.style.SUCCESS(f"Da xoa {deleted_count} thiep cu hon {cleanup_days} ngay.")
            )

    def _flush_redis_views(self) -> int:
        redis_conn = get_redis_connection("default")
        updated = 0

        for raw_key in redis_conn.scan_iter(match=f"{VIEW_KEY_PREFIX}*", count=200):
            key = raw_key.decode("utf-8") if isinstance(raw_key, bytes) else raw_key
            slug = key.removeprefix(VIEW_KEY_PREFIX)

            # Lay va xoa atomically tren Redis 7 de tranh mat du lieu giua chừng
            raw_delta = redis_conn.getdel(key)
            if not raw_delta:
                continue

            delta = int(raw_delta)
            if delta > 0:
                Card.objects.filter(slug=slug).update(view_count=F("view_count") + delta)
                updated += 1

        return updated

    def _cleanup_old_cards(self, retention_days: int) -> int:
        cutoff = timezone.now() - timedelta(days=retention_days)
        total_deleted = 0

        # Xoa theo tung lo nho de tranh khoa bang PostgreSQL qua lau
        while True:
            batch_ids = list(
                Card.objects.filter(created_at__lt=cutoff)
                .values_list("id", flat=True)[:DELETE_BATCH_SIZE]
            )
            if not batch_ids:
                break

            with transaction.atomic():
                deleted, _ = Card.objects.filter(id__in=batch_ids).delete()
                total_deleted += deleted

        return total_deleted