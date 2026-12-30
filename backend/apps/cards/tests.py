from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient


class CardApiTests(TestCase):
    def setUp(self):
        cache.clear()
        call_command("seed_assets")
        self.client = APIClient()

    def test_create_and_get_card_sanitizes_xss_and_hides_id(self):
        payload = {
            "sender_name": "<script>alert(1)</script>Minh",
            "receiver_name": "<b>Bố Mẹ</b>",
            "message": "Chúc mừng năm mới!<img src=x onerror=alert(1)>",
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