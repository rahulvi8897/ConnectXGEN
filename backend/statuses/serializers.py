from rest_framework import serializers

from statuses.models import StatusUpdate, StatusView
from users.serializers import PublicUserSerializer


class StatusViewerSerializer(serializers.ModelSerializer):
    viewer = PublicUserSerializer(read_only=True)

    class Meta:
        model = StatusView
        fields = ["id", "viewer", "created_at"]
        read_only_fields = fields


class StatusUpdateSerializer(serializers.ModelSerializer):
    user = PublicUserSerializer(read_only=True)
    image = serializers.ImageField(read_only=True, use_url=True)
    view_count = serializers.SerializerMethodField()
    viewed_by_me = serializers.SerializerMethodField()

    class Meta:
        model = StatusUpdate
        fields = [
            "id",
            "user",
            "status_type",
            "text",
            "image",
            "background_color",
            "created_at",
            "expires_at",
            "view_count",
            "viewed_by_me",
        ]
        read_only_fields = fields

    def get_view_count(self, obj):
        return obj.views.count()

    def get_viewed_by_me(self, obj):
        request = self.context.get("request")
        if not request:
            return False
        return obj.views.filter(viewer=request.user).exists()


class StatusCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StatusUpdate
        fields = ["status_type", "text", "image", "background_color"]

    def validate(self, attrs):
        status_type = attrs.get("status_type", StatusUpdate.TEXT)
        if status_type == StatusUpdate.IMAGE and not attrs.get("image"):
            raise serializers.ValidationError("An image is required for an image status.")
        if status_type == StatusUpdate.TEXT and not attrs.get("text", "").strip():
            raise serializers.ValidationError("Text is required for a text status.")
        return attrs
