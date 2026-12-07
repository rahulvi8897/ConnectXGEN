import ipaddress

from django.utils import timezone


def get_client_ip(request):
    """Return the best-effort client IP for a request (proxy-aware)."""
    if request is None:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if forwarded:
        candidate = forwarded.split(",")[0].strip()
    else:
        candidate = request.META.get("REMOTE_ADDR", "")
    if not candidate:
        return None
    try:
        return str(ipaddress.ip_address(candidate))
    except ValueError:
        return None


def get_user_agent(request):
    if request is None:
        return ""
    return (request.META.get("HTTP_USER_AGENT", "") or "")[:1000]


def mark_user_active(user):
    """Update the last activity timestamp without touching the session."""
    if user and user.is_authenticated:
        user.last_active_at = timezone.now()
        user.save(update_fields=["last_active_at"])
