from rest_framework import serializers

from chat.serializers import ParticipantSerializer
from groups.models import Group


class GroupSummarySerializer(serializers.ModelSerializer):
    avatar = serializers.ImageField(read_only=True, use_url=True)
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = ["id", "conversation", "name", "description", "avatar", "member_count"]

    def get_member_count(self, obj):
        return obj.conversation.memberships.filter(has_left=False).count()


class GroupDetailSerializer(serializers.ModelSerializer):
    avatar = serializers.ImageField(read_only=True, use_url=True)
    members = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = ["id", "conversation", "name", "description", "avatar", "created_by", "members", "created_at"]
        read_only_fields = ["id", "conversation", "created_by", "created_at"]

    def get_members(self, obj):
        memberships = obj.conversation.memberships.filter(has_left=False).select_related("user")
        return ParticipantSerializer(memberships, many=True).data


class CreateGroupSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    description = serializers.CharField(max_length=500, required=False, allow_blank=True)
    member_ids = serializers.ListField(child=serializers.IntegerField(), min_length=1)
