from rest_framework import serializers
from .models import Card


class StickerConfigSerializer(serializers.Serializer):
    id = serializers.CharField(max_length=64)
    x = serializers.FloatField()
    y = serializers.FloatField()
    scale = serializers.FloatField(required=False, default=1.0)
    rotation = serializers.FloatField(required=False, default=0.0)


class DesignConfigSerializer(serializers.Serializer):
    theme_id = serializers.CharField(max_length=64)
    music_id = serializers.CharField(max_length=64, required=False, allow_blank=True, default="")
    font_family = serializers.CharField(max_length=64, required=False, default="playfair_display")
    text_color = serializers.CharField(max_length=7, required=False, default="#FFF5E1")
    stickers = StickerConfigSerializer(many=True, required=False, default=list)


class CardCreateSerializer(serializers.Serializer):
    sender_name = serializers.CharField(max_length=120)
    receiver_name = serializers.CharField(max_length=120)
    message = serializers.CharField(max_length=2000)
    design_config = DesignConfigSerializer()
    turnstile_token = serializers.CharField(
        required=False, allow_blank=True, default="", write_only=True
    )

class CardDetailSerializer(serializers.ModelSerializer):
    # Chi tra ve slug va noi dung thiep, tuyet doi khong tra id noi bo
    class Meta:
        model = Card
        fields = [
            "slug",
            "sender_name",
            "receiver_name",
            "message",
            "design_config",
            "created_at",
        ]