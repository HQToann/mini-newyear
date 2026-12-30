from django.db import models


class Theme(models.Model):
    code = models.CharField(max_length=64, unique=True, db_index=True)
    name = models.CharField(max_length=100)
    bg_path = models.CharField(max_length=255)
    og_image_path = models.CharField(max_length=255)
    default_text_color = models.CharField(max_length=7, default="#FFF5E1")
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "asset_themes"
        ordering = ["sort_order", "id"]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class Sticker(models.Model):
    CATEGORY_CHOICES = [
        ("sticker", "Sticker"),
        ("charm", "Charm"),
    ]

    code = models.CharField(max_length=64, unique=True, db_index=True)
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=32, choices=CATEGORY_CHOICES, default="sticker")
    image_path = models.CharField(max_length=255)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "asset_stickers"
        ordering = ["sort_order", "id"]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class MusicTrack(models.Model):
    code = models.CharField(max_length=64, unique=True, db_index=True)
    title = models.CharField(max_length=120)
    artist = models.CharField(max_length=120, blank=True, default="")
    audio_path = models.CharField(max_length=255)
    duration_seconds = models.PositiveIntegerField(default=0)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "asset_music_tracks"
        ordering = ["sort_order", "id"]

    def __str__(self) -> str:
        return f"{self.code} - {self.title}"