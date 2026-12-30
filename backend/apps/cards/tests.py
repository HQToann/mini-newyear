from datetime import timedelta
from unittest.mock import Mock, patch
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient
from apps.cards.models import Card


class CardApiTests(TestCase):
    def setUp(self):
        cache.clear()
        call_command("seed_assets")
        self.client = APIClient()

    def _valid_payload(self, turnstile_token: str = "") -> dict:
        return {
            "sender_name": "Minh",
            "receiver_name": "Lan",
            "message": "Chúc mừng năm mới!",
            "turnstile_token": turnstile_token,
            "design_config": {
                "theme_id": "tet_do_truyen_thong",
                "music_id": "ngay_xuan_long_phung_sum_vay",
                "font_family": "playfair_display",
                "text_color": "#FFF5E1",
                "stickers": [
                    {"id": "stk_hoa_dao_01", "x": 15.5, "y": 20.0, "scale": 1.2, "rotation": -15}
                ],
            },
        }

    def test_create_and_get_card_sanitizes_xss_and_hides_id(self):
        payload = self._valid_payload()
        payload["sender_name"] = "<script>alert(1)</script>Minh"
        payload["receiver_name"] = "<b>Bố Mẹ</b>"
        payload["message"] = "Chúc mừng năm mới!<img src=x onerror=alert(1)>"

        create_res = self.client.post("/api/v1/cards/", payload, format="json")
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        slug = create_res.data["slug"]
        self.assertEqual(len(slug), 12)

        detail_res = self.client.get(f"/api/v1/cards/{slug}/")
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertNotIn("id", detail_res.data)
        self.assertEqual(detail_res.data["sender_name"], "Minh")
        self.assertEqual(detail_res.data["receiver_name"], "Bố Mẹ")
        self.assertEqual(detail_res.data["message"], "Chúc mừng năm mới!")

    def test_reject_invalid_theme_or_too_many_stickers(self):
        bad_theme_payload = {
            "sender_name": "An",
            "receiver_name": "Bình",
            "message": "Vạn sự như ý",
            "design_config": {"theme_id": "theme_khong_ton_tai"},
        }
        res_theme = self.client.post("/api/v1/cards/", bad_theme_payload, format="json")
        self.assertEqual(res_theme.status_code, status.HTTP_400_BAD_REQUEST)

        too_many_stickers = [
            {"id": "stk_hoa_dao_01", "x": 10, "y": 10} for _ in range(16)
        ]
        res_stickers = self.client.post(
            "/api/v1/cards/",
            {
                "sender_name": "An",
                "receiver_name": "Bình",
                "message": "An khang thịnh vượng",
                "design_config": {
                    "theme_id": "tet_do_truyen_thong",
                    "stickers": too_many_stickers,
                },
            },
            format="json",
        )
        self.assertEqual(res_stickers.status_code, status.HTTP_400_BAD_REQUEST)

    @override_settings(TURNSTILE_ENABLED=True, TURNSTILE_SECRET_KEY="test-secret")
    @patch("core.turnstile.requests.post")
    def test_turnstile_verification_enforced_when_enabled(self, mock_post):
        # Thieu token bi tu choi ngay
        res_missing = self.client.post(
            "/api/v1/cards/", self._valid_payload(""), format="json"
        )
        self.assertEqual(res_missing.status_code, status.HTTP_400_BAD_REQUEST)

        # Token gia mao bi tu choi
        fail_response = Mock()
        fail_response.json.return_value = {"success": False}
        fail_response.raise_for_status.return_value = None
        mock_post.return_value = fail_response

        res_invalid = self.client.post(
            "/api/v1/cards/", self._valid_payload("bad-token"), format="json"
        )
        self.assertEqual(res_invalid.status_code, status.HTTP_400_BAD_REQUEST)

        # Token hop le duoc tao thiep
        ok_response = Mock()
        ok_response.json.return_value = {"success": True}
        ok_response.raise_for_status.return_value = None
        mock_post.return_value = ok_response

        res_valid = self.client.post(
            "/api/v1/cards/", self._valid_payload("valid-token"), format="json"
        )
        self.assertEqual(res_valid.status_code, status.HTTP_201_CREATED)

    def test_rate_limit_uses_cf_connecting_ip_and_view_counter_increments(self):
        # Gui 5 lan tu cung 1 IP thanh cong, lan thu 6 bi chan 429
        last_slug = ""
        for _ in range(5):
            res = self.client.post(
                "/api/v1/cards/",
                self._valid_payload(),
                format="json",
                HTTP_CF_CONNECTING_IP="203.0.113.10",
            )
            self.assertEqual(res.status_code, status.HTTP_201_CREATED)
            last_slug = res.data["slug"]

        blocked_res = self.client.post(
            "/api/v1/cards/",
            self._valid_payload(),
            format="json",
            HTTP_CF_CONNECTING_IP="203.0.113.10",
        )
        self.assertEqual(blocked_res.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

        # IP khac van tao duoc binh thuong
        other_ip_res = self.client.post(
            "/api/v1/cards/",
            self._valid_payload(),
            format="json",
            HTTP_CF_CONNECTING_IP="203.0.113.11",
        )
        self.assertEqual(other_ip_res.status_code, status.HTTP_201_CREATED)

        # Kiem tra bo dem view Redis tang theo tung lan goi
        v1 = self.client.post(f"/api/v1/cards/{last_slug}/view/")
        v2 = self.client.post(f"/api/v1/cards/{last_slug}/view/")
        self.assertEqual(v1.status_code, status.HTTP_200_OK)
        self.assertEqual(v2.data["views"], v1.data["views"] + 1)
    
    def test_maintain_cards_flushes_views_and_cleans_up_expired_cards(self):
        res = self.client.post("/api/v1/cards/", self._valid_payload(), format="json")
        slug = res.data["slug"]

        self.client.post(f"/api/v1/cards/{slug}/view/")
        self.client.post(f"/api/v1/cards/{slug}/view/")
        call_command("maintain_cards", flush_views=True)

        card = Card.objects.get(slug=slug)
        self.assertEqual(card.view_count, 2)

        # Lui created_at ve 91 ngay truoc de kiem tra don dep
        Card.objects.filter(pk=card.pk).update(
            created_at=timezone.now() - timedelta(days=91)
        )
        call_command("maintain_cards", cleanup_days=90)
        self.assertFalse(Card.objects.filter(slug=slug).exists())