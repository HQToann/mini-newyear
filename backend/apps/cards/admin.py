from django.contrib import admin
from .models import Card


@admin.register(Card)
class CardAdmin(admin.ModelAdmin):
    list_display = ["slug", "sender_name", "receiver_name", "view_count", "created_at"]
    search_fields = ["slug", "sender_name", "receiver_name"]
    readonly_fields = ["slug", "created_at"]