from django.contrib import admin
from django.core.cache import cache
from django.db import connection
from django.http import JsonResponse
from django.urls import include, path


def health_check(_request):
    # Kiem tra ket noi toi PostgreSQL va Redis
    db_status = "ok"
    redis_status = "ok"

    try:
        connection.ensure_connection()
    except Exception:
        db_status = "error"

    try:
        cache.set("health_ping", "1", timeout=5)
        if cache.get("health_ping") != "1":
            redis_status = "error"
    except Exception:
        redis_status = "error"

    is_healthy = db_status == "ok" and redis_status == "ok"
    status_code = 200 if is_healthy else 503
    return JsonResponse(
        {
            "status": "ok" if is_healthy else "degraded",
            "database": db_status,
            "redis": redis_status,
        },
        status=status_code,
    )


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health_check, name="health-check"),
    path("api/v1/assets/", include("apps.assets.urls")),
    path("api/v1/cards/", include("apps.cards.urls")),
]