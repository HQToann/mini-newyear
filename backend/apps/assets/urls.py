from django.urls import path
from .views import AssetCatalogView

urlpatterns = [
    path("", AssetCatalogView.as_view(), name="asset-catalog"),
]