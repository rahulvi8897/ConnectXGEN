from rest_framework import serializers

from users.models import AuditLog, LoginActivity, User


class AdminUserSerializer(serializers.ModelSerializer):
    avatar = serializers.ImageField(read_only=True, use_url=True)
    is_admin_role = serializers.BooleanField(read_only=True)
    conversation_count = serializers.SerializerMethodField()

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
            "role",
            "is_admin_role",
            "is_suspended",
            "is_active",
            "is_online",
            "is_staff",
            "is_superuser",
            "last_login",
            "last_login_ip",
            "last_active_at",
            "date_joined",
            "conversation_count",
        ]
        read_only_fields = fields

    def get_conversation_count(self, obj):
        return obj.conversations.count() if hasattr(obj, "conversations") else 0


class AdminUserUpdateSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=User.ROLE_CHOICES, required=False)
    is_suspended = serializers.BooleanField(required=False)
    is_active = serializers.BooleanField(required=False)

    def validate_role(self, value):
        request = self.context.get("request")
        actor = request.user if request else None
        if actor and value == User.ROLE_OWNER and not actor.is_superuser:
            raise serializers.ValidationError("Only a superuser can grant the owner role.")
        return value


class LoginActivitySerializer(serializers.ModelSerializer):
    user = AdminUserSerializer(read_only=True)
    role = serializers.SerializerMethodField()

    def get_role(self, obj):
        return obj.user.role if obj.user else None

    class Meta:
        model = LoginActivity
        fields = [
            "id",
            "user",
            "username",
            "role",
            "action",
            "success",
            "ip_address",
            "user_agent",
            "created_at",
        ]
        read_only_fields = fields


class AuditLogSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source="actor.username", read_only=True, default=None)
    actor_role = serializers.CharField(source="actor.role", read_only=True, default=None)

    class Meta:
        model = AuditLog
        fields = [
            "id",
            "actor",
            "actor_username",
            "actor_role",
            "action",
            "target_type",
            "target_id",
            "method",
            "path",
            "status_code",
            "ip_address",
            "metadata",
            "created_at",
        ]
        read_only_fields = fields
