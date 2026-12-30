from rest_framework import serializers
from .models import MusicTrack, Sticker, Theme


class ThemeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Theme
        fields = ["code", "name", "bg_path", "og_image_path", "default_text_color"]


class StickerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sticker
        fields = ["code", "name", "category", "image_path"]


class MusicTrackSerializer(serializers.ModelSerializer):
    class Meta:
        model = MusicTrack
        fields = ["code", "title", "artist", "audio_path", "duration_seconds"]