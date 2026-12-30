from rest_framework.response import Response
from rest_framework.views import APIView
from .services import get_active_assets_catalog


class AssetCatalogView(APIView):
    def get(self, _request):
        catalog = get_active_assets_catalog()
        return Response(catalog)