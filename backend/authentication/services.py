import logging

from django.db import transaction
from django.utils import timezone
from rest_framework_simplejwt.tokens import RefreshToken

from common.utils import get_client_ip, get_user_agent
from users.models import LoginActivity, User

logger = logging.getLogger("connectxgen")


class AuthService:
    """Encapsulates registration, token issuance and login activity tracking."""

    @staticmethod
    @transaction.atomic
    def register(*, username, email, password, phone_number=None):
        is_first_user = not User.objects.exists()
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            phone_number=phone_number or None,
            role=User.ROLE_OWNER if is_first_user else User.ROLE_MEMBER,
        )
        logger.info("New user registered: %s", user.username)
        return user

    @staticmethod
    def issue_tokens_for_user(user):
        refresh = RefreshToken.for_user(user)
        return {"refresh": str(refresh), "access": str(refresh.access_token)}

    @staticmethod
    def blacklist_refresh_token(refresh_token: str):
        token = RefreshToken(refresh_token)
        token.blacklist()

    @staticmethod
    def record_login_activity(request, *, user=None, username="", action=LoginActivity.ACTION_LOGIN, success=True):
        """Persist an auditable login/logout record and update account tracking fields."""
        try:
            LoginActivity.objects.create(
                user=user if user and user.is_authenticated else None,
                username=(username or (user.username if user else ""))[:150],
                action=action,
                success=success,
                ip_address=get_client_ip(request),
                user_agent=get_user_agent(request),
            )
            if user and success and action == LoginActivity.ACTION_LOGIN:
                user.last_login_ip = get_client_ip(request)
                user.last_active_at = timezone.now()
                user.save(update_fields=["last_login_ip", "last_active_at"])
        except Exception:  # audit logging must never break authentication
            logger.exception("Failed to record login activity for %s", username or user)
