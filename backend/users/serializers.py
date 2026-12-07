from django.contrib.auth import password_validation
from rest_framework import serializers

from users.models import User


class PublicUserSerializer(serializers.ModelSerializer):
    """Minimal, safe-to-share representation of a user (used in chats, contacts, search)."""

    avatar = serializers.ImageField(read_only=True, use_url=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "avatar",
            "about",
            "is_online",
            "last_seen",
        ]
        read_only_fields = fields


class ProfileSerializer(serializers.ModelSerializer):
    """Full profile serializer for the authenticated user (self view/update)."""

    avatar = serializers.ImageField(read_only=True, use_url=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "phone_number",
            "avatar",
            "about",
            "is_online",
            "last_seen",
            "date_joined",
            "role",
            "is_suspended",
            "is_staff",
            "is_superuser",
            "last_login_ip",
            "last_active_at",
        ]
        read_only_fields = [
            "id",
            "email",
            "is_online",
            "last_seen",
            "date_joined",
            "avatar",
            "role",
            "is_suspended",
            "is_staff",
            "is_superuser",
            "last_login_ip",
            "last_active_at",
        ]


class AvatarUploadSerializer(serializers.Serializer):
    avatar = serializers.ImageField(required=True)


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)

    def validate_new_password(self, value):
        password_validation.validate_password(value)
        return value


class UserSearchSerializer(serializers.ModelSerializer):
    avatar = serializers.ImageField(read_only=True, use_url=True)
    is_blocked = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name", "avatar", "about", "is_online", "is_blocked"]

    def get_is_blocked(self, obj):
        request = self.context.get("request")
        if not request:
            return False
        from contacts.models import BlockedUser

        return BlockedUser.objects.filter(user=request.user, blocked_user=obj).exists()
