import logging

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from authentication.serializers import LoginSerializer, LogoutSerializer, RegisterSerializer
from authentication.services import AuthService
from users.models import LoginActivity
from users.serializers import ProfileSerializer

logger = logging.getLogger("connectxgen")


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data
        user = AuthService.register(
            username=validated["username"],
            email=validated["email"],
            password=validated["password"],
            phone_number=validated.get("phone_number"),
        )
        tokens = AuthService.issue_tokens_for_user(user)
        return Response(
            {
                "user": ProfileSerializer(user, context={"request": request}).data,
                **tokens,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    """Login with username/password, returns tokens, profile and role. Records login activity."""

    permission_classes = [AllowAny]
    serializer_class = LoginSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except Exception:
            AuthService.record_login_activity(
                request,
                username=request.data.get("username", ""),
                success=False,
            )
            raise

        user = getattr(serializer, "user", None)
        AuthService.record_login_activity(request, user=user, success=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class RefreshTokenView(TokenRefreshView):
    """Thin wrapper kept for a consistent /api/auth/ namespace; behavior is SimpleJWT's default."""

    permission_classes = [AllowAny]


class LogoutView(APIView):
    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        AuthService.record_login_activity(
            request,
            user=request.user if request.user.is_authenticated else None,
            action=LoginActivity.ACTION_LOGOUT,
            success=True,
        )
        try:
            AuthService.blacklist_refresh_token(serializer.validated_data["refresh"])
        except TokenError:
            return Response({"success": False, "message": "Invalid or expired token."}, status=status.HTTP_400_BAD_REQUEST)
        logger.info("User %s logged out", request.user.username)
        return Response({"success": True, "message": "Logged out successfully."})
