from rest_framework import serializers

from contacts.models import BlockedUser, Contact
from users.serializers import PublicUserSerializer


class ContactSerializer(serializers.ModelSerializer):
    contact_user = PublicUserSerializer(read_only=True)
    contact_user_id = serializers.IntegerField(write_only=True, required=False)

    class Meta:
        model = Contact
        fields = ["id", "contact_user", "contact_user_id", "nickname", "is_favorite", "created_at"]
        read_only_fields = ["id", "created_at"]


class BlockedUserSerializer(serializers.ModelSerializer):
    blocked_user = PublicUserSerializer(read_only=True)

    class Meta:
        model = BlockedUser
        fields = ["id", "blocked_user", "created_at"]
        read_only_fields = fields
