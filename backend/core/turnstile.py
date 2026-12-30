import requests
from django.conf import settings
from rest_framework.exceptions import ValidationError

TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


def verify_turnstile_token(token: str, remote_ip: str | None = None) -> None:
    if not settings.TURNSTILE_ENABLED:
        return

    clean_token = (token or "").strip()
    if not clean_token:
        raise ValidationError(
            {"turnstile_token": "Vui lòng hoàn tất xác thực bảo mật trước khi tạo thiệp."}
        )

    secret_key = settings.TURNSTILE_SECRET_KEY
    if not secret_key:
        raise ValidationError(
            {"turnstile_token": "Hệ thống chưa cấu hình khóa xác thực Turnstile."}
        )

    payload = {
        "secret": secret_key,
        "response": clean_token,
    }
    if remote_ip:
        payload["remoteip"] = remote_ip

    try:
        response = requests.post(TURNSTILE_VERIFY_URL, data=payload, timeout=5)
        response.raise_for_status()
        result = response.json()
    except (requests.RequestException, ValueError):
        raise ValidationError(
            {"turnstile_token": "Không thể kết nối xác thực bảo mật, vui lòng thử lại."}
        )

    if not result.get("success"):
        raise ValidationError(
            {"turnstile_token": "Xác thực chống bot không hợp lệ hoặc đã hết hạn."}
        )