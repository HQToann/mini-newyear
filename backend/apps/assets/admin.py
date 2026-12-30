from django.contrib import admin
from .models import MusicTrack, Sticker, Theme
from .services import invalidate_assets_cache


class CacheInvalidatingAdmin(admin.ModelAdmin):
    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        invalidate_assets_cache()

    def delete_model(self, request, obj):
        super().delete_model(request, obj)
        invalidate_assets_cache()


admin.site.register(Theme, CacheInvalidatingAdmin)
admin.site.register(Sticker, CacheInvalidatingAdmin)
admin.site.register(MusicTrack, CacheInvalidatingAdmin)