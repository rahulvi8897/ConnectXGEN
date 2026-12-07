from django.utils import timezone
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication


class TrackedJWTAuthentication(JWTAuthentication):
    """JWT auth that enforces account suspension and keeps `last_active_at` fresh."""

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is None:
            return None
        user, token = result
        if getattr(user, "is_suspended", False):
            raise AuthenticationFailed("This account is suspended. Contact an administrator.")
        now = timezone.now()
        if not user.last_active_at or (now - user.last_active_at).total_seconds() > 60:
            user.last_active_at = now
            user.save(update_fields=["last_active_at"])
        return user, token
