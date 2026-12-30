import json
import re
import nh3
from rest_framework.exceptions import ValidationError
from apps.assets.services import get_valid_asset_codes

MAX_NAME_LENGTH = 60
MAX_MESSAGE_LENGTH = 1000
MAX_STICKERS_PER_CARD = 15
MAX_DESIGN_CONFIG_BYTES = 5 * 1024

ALLOWED_FONTS = {"playfair_display", "be_vietnam_pro"}
HEX_COLOR_PATTERN = re.compile(r"^#[0-9A-Fa-f]{6}$")


def sanitize_plain_text(value: str) -> str:
    # Loai bo toan bo the HTML va script de chong XSS
    cleaned = nh3.clean(value, tags=set())
    return cleaned.strip()


def validate_and_sanitize_card_payload(payload: dict) -> dict:
    sender_name = sanitize_plain_text(payload.get("sender_name", ""))
    receiver_name = sanitize_plain_text(payload.get("receiver_name", ""))
    message = sanitize_plain_text(payload.get("message", ""))

    if not sender_name or len(sender_name) > MAX_NAME_LENGTH:
        raise ValidationError({"sender_name": "Tên người gửi phải từ 1 đến 60 ký tự."})

    if not receiver_name or len(receiver_name) > MAX_NAME_LENGTH:
        raise ValidationError({"receiver_name": "Tên người nhận phải từ 1 đến 60 ký tự."})

    if not message or len(message) > MAX_MESSAGE_LENGTH:
        raise ValidationError({"message": f"Lời chúc phải từ 1 đến {MAX_MESSAGE_LENGTH} ký tự."})

    design_config = payload.get("design_config")
    if not isinstance(design_config, dict):
        raise ValidationError({"design_config": "Cấu hình thiết kế không hợp lệ."})

    # Gioi han kich thuoc JSON design_config toi da 5KB
    encoded_size = len(json.dumps(design_config, ensure_ascii=False).encode("utf-8"))
    if encoded_size > MAX_DESIGN_CONFIG_BYTES:
        raise ValidationError({"design_config": "Kích thước cấu hình vượt quá 5KB."})

    valid_codes = get_valid_asset_codes()

    theme_id = str(design_config.get("theme_id", "")).strip()
    if theme_id not in valid_codes["themes"]:
        raise ValidationError({"design_config": "Theme không tồn tại hoặc đã ngừng sử dụng."})

    music_id = str(design_config.get("music_id") or "").strip()
    if music_id and music_id not in valid_codes["music"]:
        raise ValidationError({"design_config": "Nhạc nền không tồn tại."})

    font_family = str(design_config.get("font_family", "playfair_display")).strip()
    if font_family not in ALLOWED_FONTS:
        raise ValidationError({"design_config": "Font chữ không được hỗ trợ."})

    text_color = str(design_config.get("text_color", "#FFF5E1")).strip()
    if not HEX_COLOR_PATTERN.match(text_color):
        raise ValidationError({"design_config": "Mã màu chữ phải có định dạng hex #RRGGBB."})

    raw_stickers = design_config.get("stickers", [])
    if not isinstance(raw_stickers, list):
        raise ValidationError({"design_config": "Danh sách sticker phải là một mảng."})

    if len(raw_stickers) > MAX_STICKERS_PER_CARD:
        raise ValidationError({"design_config": f"Tối đa {MAX_STICKERS_PER_CARD} sticker trên mỗi thiệp."})

    normalized_stickers = []
    for item in raw_stickers:
        if not isinstance(item, dict):
            raise ValidationError({"design_config": "Dữ liệu sticker không hợp lệ."})

        sticker_id = str(item.get("id", "")).strip()
        if sticker_id not in valid_codes["stickers"]:
            raise ValidationError({"design_config": f"Sticker '{sticker_id}' không hợp lệ."})

        try:
            x = float(item.get("x", 50))
            y = float(item.get("y", 50))
            scale = float(item.get("scale", 1.0))
            rotation = float(item.get("rotation", 0))
        except (TypeError, ValueError):
            raise ValidationError({"design_config": "Tọa độ hoặc tỷ lệ sticker phải là số."})

        if not (0 <= x <= 100 and 0 <= y <= 100):
            raise ValidationError({"design_config": "Tọa độ sticker phải nằm trong khoảng 0 đến 100%."})
        if not (0.5 <= scale <= 2.5):
            raise ValidationError({"design_config": "Tỷ lệ thu phóng sticker phải từ 0.5 đến 2.5."})
        if not (-180 <= rotation <= 180):
            raise ValidationError({"design_config": "Góc xoay sticker phải từ -180 đến 180 độ."})

        normalized_stickers.append(
            {
                "id": sticker_id,
                "x": round(x, 2),
                "y": round(y, 2),
                "scale": round(scale, 2),
                "rotation": round(rotation, 1),
            }
        )

    return {
        "sender_name": sender_name,
        "receiver_name": receiver_name,
        "message": message,
        "design_config": {
            "theme_id": theme_id,
            "music_id": music_id,
            "font_family": font_family,
            "text_color": text_color,
            "stickers": normalized_stickers,
        },
    }