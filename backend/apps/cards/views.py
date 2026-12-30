from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from core.throttling import CardCreateRateThrottle, CardViewRateThrottle, get_client_ip
from core.turnstile import verify_turnstile_token
from .serializers import CardCreateSerializer
from .services import create_card, get_card_by_slug, increment_card_view


class CardCreateView(APIView):
    throttle_classes = [CardCreateRateThrottle]

    def post(self, request):
        serializer = CardCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = serializer.validated_data.get("turnstile_token", "")
        verify_turnstile_token(token, remote_ip=get_client_ip(request))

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
    throttle_classes = [CardViewRateThrottle]

    def post(self, _request, slug: str):
        views = increment_card_view(slug)
        return Response({"views": views})