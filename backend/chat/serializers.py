from rest_framework import serializers

from chat.models import Conversation, Message, MessageStatus, Participant
from users.serializers import PublicUserSerializer


class ReplyPreviewSerializer(serializers.ModelSerializer):
    sender = PublicUserSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ["id", "sender", "message_type", "content", "is_deleted_for_everyone"]


class ReactionSummarySerializer(serializers.Serializer):
    emoji = serializers.CharField()
    count = serializers.IntegerField()
    reacted_by_me = serializers.BooleanField()


class MessageSerializer(serializers.ModelSerializer):
    sender = PublicUserSerializer(read_only=True)
    reply_to = ReplyPreviewSerializer(read_only=True)
    file = serializers.SerializerMethodField()
    reactions = serializers.SerializerMethodField()
    delivery_status = serializers.SerializerMethodField()
    is_starred = serializers.SerializerMethodField()
    is_pinned = serializers.SerializerMethodField()
    viewed_by_me = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            "id",
            "conversation",
            "sender",
            "message_type",
            "content",
            "file",
            "file_name",
            "file_size",
            "reply_to",
            "is_forwarded",
            "forwarded_from_sender_name",
            "is_edited",
            "edited_at",
            "is_deleted_for_everyone",
            "is_view_once",
            "viewed_by_me",
            "reactions",
            "delivery_status",
            "is_starred",
            "is_pinned",
            "created_at",
        ]
        read_only_fields = fields

    def get_file(self, obj):
        if not obj.file:
            return None
        request = self.context.get("request")
        me = request.user if request else None
        if obj.is_view_once and me and obj.sender_id != me.id and obj.viewed_by.filter(pk=me.pk).exists():
            return None
        url = obj.file.url
        if request:
            return request.build_absolute_uri(url)
        return url

    def get_viewed_by_me(self, obj):
        request = self.context.get("request")
        if not request:
            return False
        return obj.viewed_by.filter(pk=request.user.pk).exists()

    def get_reactions(self, obj):
        request = self.context.get("request")
        me = request.user if request else None
        grouped = {}
        for reaction in obj.reactions.all():
            grouped.setdefault(reaction.emoji, {"emoji": reaction.emoji, "count": 0, "reacted_by_me": False})
            grouped[reaction.emoji]["count"] += 1
            if me and reaction.user_id == me.id:
                grouped[reaction.emoji]["reacted_by_me"] = True
        return list(grouped.values())

    def get_delivery_status(self, obj):
        statuses = list(obj.statuses.all())
        if not statuses:
            return Message.SENT if obj.sender_id else None
        if all(s.status == MessageStatus.READ for s in statuses):
            return MessageStatus.READ
        if all(s.status in (MessageStatus.DELIVERED, MessageStatus.READ) for s in statuses):
            return MessageStatus.DELIVERED
        return MessageStatus.SENT

    def get_is_starred(self, obj):
        request = self.context.get("request")
        if not request:
            return False
        return obj.stars.filter(user=request.user).exists()

    def get_is_pinned(self, obj):
        return obj.pins.exists()


class SendMessageSerializer(serializers.Serializer):
    content = serializers.CharField(required=False, allow_blank=True, default="")
    message_type = serializers.ChoiceField(choices=Message.TYPE_CHOICES, default=Message.TEXT)
    file = serializers.FileField(required=False)
    reply_to_id = serializers.UUIDField(required=False, allow_null=True)
    is_view_once = serializers.BooleanField(required=False, default=False)

    def validate(self, attrs):
        if not attrs.get("content") and not attrs.get("file"):
            raise serializers.ValidationError("A message must have text content or an attached file.")
        return attrs


class ParticipantSerializer(serializers.ModelSerializer):
    user = PublicUserSerializer(read_only=True)

    class Meta:
        model = Participant
        fields = [
            "id",
            "user",
            "is_admin",
            "joined_at",
            "is_muted",
            "muted_until",
            "is_pinned",
            "is_archived",
            "is_favorite",
            "has_left",
        ]


class ConversationSerializer(serializers.ModelSerializer):
    other_participant = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    is_muted = serializers.SerializerMethodField()
    is_pinned = serializers.SerializerMethodField()
    is_archived = serializers.SerializerMethodField()
    is_favorite = serializers.SerializerMethodField()
    group = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            "id",
            "conversation_type",
            "other_participant",
            "group",
            "last_message",
            "last_message_at",
            "unread_count",
            "is_muted",
            "is_pinned",
            "is_archived",
            "is_favorite",
            "disappearing_seconds",
            "created_at",
        ]

    def _my_membership(self, obj):
        request = self.context.get("request")
        if not request:
            return None
        return next((m for m in obj.memberships.all() if m.user_id == request.user.id), None)

    def get_other_participant(self, obj):
        if obj.conversation_type != Conversation.DIRECT:
            return None
        request = self.context.get("request")
        other = next(
            (m.user for m in obj.memberships.all() if request and m.user_id != request.user.id),
            None,
        )
        return PublicUserSerializer(other).data if other else None

    def _visible_messages(self, obj):
        qs = obj.messages.all()
        if obj.disappearing_seconds:
            from django.utils import timezone

            cutoff = timezone.now() - timezone.timedelta(seconds=obj.disappearing_seconds)
            qs = qs.filter(created_at__gte=cutoff)
        return qs

    def get_last_message(self, obj):
        last = self._visible_messages(obj).order_by("-created_at").first()
        if not last:
            return None
        return MessageSerializer(last, context=self.context).data

    def get_unread_count(self, obj):
        membership = self._my_membership(obj)
        if not membership:
            return 0
        qs = self._visible_messages(obj)
        if membership.last_read_message:
            qs = qs.filter(created_at__gt=membership.last_read_message.created_at)
        request = self.context.get("request")
        if request:
            qs = qs.exclude(sender=request.user)
        return qs.count()

    def get_is_muted(self, obj):
        membership = self._my_membership(obj)
        return bool(membership and membership.is_muted)

    def get_is_pinned(self, obj):
        membership = self._my_membership(obj)
        return bool(membership and membership.is_pinned)

    def get_is_archived(self, obj):
        membership = self._my_membership(obj)
        return bool(membership and membership.is_archived)

    def get_is_favorite(self, obj):
        membership = self._my_membership(obj)
        return bool(membership and membership.is_favorite)

    def get_group(self, obj):
        group = getattr(obj, "group_profile", None)
        if not group:
            return None
        from groups.serializers import GroupSummarySerializer

        return GroupSummarySerializer(group, context=self.context).data
