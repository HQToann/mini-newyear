from django.core.management.base import BaseCommand
from apps.assets.models import MusicTrack, Sticker, Theme
from apps.assets.services import invalidate_assets_cache


class Command(BaseCommand):
    help = "Nap du lieu mau Theme, Sticker va Nhac Tet vao co so du lieu."

    def handle(self, *args, **options):
        themes = [
            {
                "code": "tet_do_truyen_thong",
                "name": "Đỏ Truyền Thống",
                "bg_path": "themes/tet_do_truyen_thong.svg",
                "og_image_path": "og/tet_do_truyen_thong.png",
                "default_text_color": "#FFF5E1",
                "sort_order": 1,
            },
            {
                "code": "mai_vang_phu_quy",
                "name": "Mai Vàng Phú Quý",
                "bg_path": "themes/mai_vang_phu_quy.svg",
                "og_image_path": "og/mai_vang_phu_quy.png",
                "default_text_color": "#4A1515",
                "sort_order": 2,
            },
        ]
        for item in themes:
            Theme.objects.update_or_create(code=item["code"], defaults=item)

        stickers = [
            {
                "code": "stk_hoa_dao_01",
                "name": "Hoa Đào",
                "category": "sticker",
                "image_path": "stickers/stk_hoa_dao_01.svg",
                "sort_order": 1,
            },
            {
                "code": "stk_hoa_mai_01",
                "name": "Hoa Mai",
                "category": "sticker",
                "image_path": "stickers/stk_hoa_mai_01.svg",
                "sort_order": 2,
            },
            {
                "code": "charm_li_xi_02",
                "name": "Bao Lì Xì",
                "category": "charm",
                "image_path": "stickers/charm_li_xi_02.svg",
                "sort_order": 3,
            },
            {
                "code": "charm_den_long_01",
                "name": "Đèn Lồng",
                "category": "charm",
                "image_path": "stickers/charm_den_long_01.svg",
                "sort_order": 4,
            },
        ]
        for item in stickers:
            Sticker.objects.update_or_create(code=item["code"], defaults=item)

        music_tracks = [
            {
                "code": "ngay_xuan_long_phung_sum_vay",
                "title": "Ngày Xuân Long Phụng Sum Vầy",
                "artist": "Nhạc Xuân Hòa Tấu",
                "audio_path": "music/ngay_xuan_long_phung_sum_vay.mp3",
                "duration_seconds": 120,
                "sort_order": 1,
            },
            {
                "code": "chuc_tet_an_khang",
                "title": "Chúc Tết An Khang",
                "artist": "Nhạc Xuân Cổ Truyền",
                "audio_path": "music/chuc_tet_an_khang.mp3",
                "duration_seconds": 95,
                "sort_order": 2,
            },
        ]
        for item in music_tracks:
            MusicTrack.objects.update_or_create(code=item["code"], defaults=item)

        invalidate_assets_cache()
        self.stdout.write(self.style.SUCCESS("Da nap xong danh muc asset mau."))