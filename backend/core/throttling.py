from rest_framework.throttling import SimpleRateThrottle


def get_client_ip(request) -> str:
    # Uu tien IP goc do Cloudflare truyen xuong qua header CF-Connecting-IP
    cf_ip = request.META.get("HTTP_CF_CONNECTING_IP", "").strip()
    if cf_ip:
        return cf_ip

    # Du phong lay IP dau tien tu X-Forwarded-For khi chay sau Reverse Proxy
    forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if forwarded_for:
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip

    return request.META.get("REMOTE_ADDR", "").strip()


class RealIPRateThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        ident = get_client_ip(request)
        if not ident:
            return None
        return self.cache_format % {"scope": self.scope, "ident": ident}


class CardCreateRateThrottle(RealIPRateThrottle):
    scope = "card_create"


class CardViewRateThrottle(RealIPRateThrottle):
    scope = "card_view"