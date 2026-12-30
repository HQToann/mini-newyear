from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from .serializers import CardCreateSerializer
from .services import create_card, get_card_by_slug, increment_card_view


class CardCreateView(APIView):
    def post(self, request):
        serializer = CardCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        card = create_card(serializer.validated_data)
        return Response(
            {
                "slug": card.slug,
                "share_url": f"/c/{card.slug}",
            },
            status=status.HTTP_201_CREATED,
        )


class CardDetailView(APIView):
    def get(self, _request, slug: str):
        card_data = get_card_by_slug(slug)
        return Response(card_data)


class CardViewCountView(APIView):
    def post(self, _request, slug: str):
        views = increment_card_view(slug)
        return Response({"views": views})