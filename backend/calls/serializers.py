from rest_framework import serializers

from calls.models import CallLog
from users.serializers import PublicUserSerializer


class CallLogSerializer(serializers.ModelSerializer):
    caller = PublicUserSerializer(read_only=True)
    callee = PublicUserSerializer(read_only=True)
    other_party = serializers.SerializerMethodField()
    direction = serializers.SerializerMethodField()
    group_name = serializers.CharField(source="group.name", read_only=True, default=None)

    class Meta:
        model = CallLog
        fields = [
            "id",
            "caller",
            "callee",
            "other_party",
            "direction",
            "call_type",
            "status",
            "duration_seconds",
            "created_at",
            "answered_at",
            "ended_at",
            "group_call_id",
            "group_name",
        ]
        read_only_fields = fields

    def get_direction(self, obj):
        request = self.context.get("request")
        if request and obj.caller_id == request.user.id:
            return "outgoing"
        return "incoming"

    def get_other_party(self, obj):
        request = self.context.get("request")
        other = obj.callee if request and obj.caller_id == request.user.id else obj.caller
        return PublicUserSerializer(other, context=self.context).data
