import logging

from django.db.models import Q
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from users.admin_views import MyLoginActivityView
from users.models import User
from users.serializers import (
    AvatarUploadSerializer,
    ChangePasswordSerializer,
    ProfileSerializer,
    UserSearchSerializer,
)
from users.services import ProfileService

logger = logging.getLogger("connectxgen")


class ProfileView(generics.RetrieveUpdateAPIView):
    """GET/PATCH the authenticated user's own profile."""

    serializer_class = ProfileSerializer

    def get_object(self):
        return self.request.user


class AvatarUploadView(APIView):
    def post(self, request):
        serializer = AvatarUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = ProfileService.update_avatar(request.user, serializer.validated_data["avatar"])
        logger.info("Avatar updated for user %s", user.username)
        return Response(ProfileSerializer(user, context={"request": request}).data)


class ChangePasswordView(APIView):
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ProfileService.change_password(
            request.user,
            serializer.validated_data["old_password"],
            serializer.validated_data["new_password"],
        )
        logger.info("Password changed for user %s", request.user.username)
        return Response({"success": True, "message": "Password updated successfully."})


class UserSearchView(generics.ListAPIView):
    """Search users by username, first/last name for starting new chats or adding contacts."""

    serializer_class = UserSearchSerializer

    def get_queryset(self):
        query = self.request.query_params.get("q", "").strip()
        qs = User.objects.exclude(pk=self.request.user.pk)
        if query:
            qs = qs.filter(
                Q(username__icontains=query)
                | Q(first_name__icontains=query)
                | Q(last_name__icontains=query)
                | Q(email__icontains=query)
            )
        return qs.order_by("username")[:50]
