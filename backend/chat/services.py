import logging

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone

from common.exceptions import ServiceException
from common.validators import get_media_type
from chat.models import (
    Conversation,
    Message,
    MessageDeleteFor,
    MessageReaction,
    MessageStatus,
    Participant,
    PinnedMessage,
    StarredMessage,
)
from chat.ws_utils import serialize_message_for_ws

logger = logging.getLogger("connectxgen")


def broadcast_to_conversation(conversation_id, event_type, payload):
    channel_layer = get_channel_layer()
    if not channel_layer:
        return
    try:
        async_to_sync(channel_layer.group_send)(
            f"conversation_{conversation_id}", {"type": event_type, **payload}
        )
    except Exception:
        logger.exception("Failed to broadcast %s to conversation %s", event_type, conversation_id)


class ConversationService:
    @staticmethod
    @transaction.atomic
    def get_or_create_direct(user, other_user):
        if user.pk == other_user.pk:
            raise ServiceException("Cannot start a conversation with yourself.", code="invalid_conversation")

        existing = (
            Conversation.objects.filter(conversation_type=Conversation.DIRECT, participants=user)
            .filter(participants=other_user)
            .first()
        )
        if existing:
            return existing

        conversation = Conversation.objects.create(conversation_type=Conversation.DIRECT, created_by=user)
        Participant.objects.bulk_create(
            [
                Participant(conversation=conversation, user=user, is_admin=True),
                Participant(conversation=conversation, user=other_user, is_admin=True),
            ]
        )
        return conversation

    @staticmethod
    def list_for_user(user, archived=False):
        memberships = Participant.objects.filter(
            user=user, has_left=False, is_archived=archived
        ).values_list("conversation_id", "is_pinned")
        membership_map = {str(cid): pinned for cid, pinned in memberships}
        qs = (
            Conversation.objects.filter(id__in=membership_map.keys(), is_active=True)
            .prefetch_related("memberships__user", "messages")
            .distinct()
        )
        return sorted(
            qs,
            key=lambda c: (
                0 if membership_map.get(str(c.id)) else 1,
                -((c.last_message_at or c.created_at).timestamp()),
            ),
        )

    @staticmethod
    def require_participant(conversation, user):
        membership = Participant.objects.filter(conversation=conversation, user=user, has_left=False).first()
        if not membership:
            raise ServiceException("You are not a participant of this conversation.", code="forbidden", http_status=403)
        return membership

    @staticmethod
    def set_muted(user, conversation_id, muted, muted_until=None):
        membership = get_object_or_404(Participant, conversation_id=conversation_id, user=user)
        membership.is_muted = muted
        membership.muted_until = muted_until
        membership.save(update_fields=["is_muted", "muted_until"])
        return membership

    @staticmethod
    def update_preferences(user, conversation_id, **changes):
        membership = get_object_or_404(Participant, conversation_id=conversation_id, user=user)
        allowed = {"is_muted", "is_pinned", "is_archived", "is_favorite"}
        updates = {k: v for k, v in changes.items() if k in allowed and v is not None}
        if "disappearing_seconds" in changes and changes["disappearing_seconds"] is not None:
            conversation = membership.conversation
            conversation.disappearing_seconds = int(changes["disappearing_seconds"])
            conversation.save(update_fields=["disappearing_seconds"])
        if updates:
            for field, value in updates.items():
                setattr(membership, field, value)
            membership.save(update_fields=list(updates.keys()))
        return membership

    @staticmethod
    def mark_unread(user, conversation_id):
        membership = get_object_or_404(Participant, conversation_id=conversation_id, user=user)
        last = membership.conversation.messages.order_by("-created_at").first()
        if last:
            previous = (
                membership.conversation.messages.filter(created_at__lt=last.created_at)
                .order_by("-created_at")
                .first()
            )
            membership.last_read_message = previous
            membership.save(update_fields=["last_read_message"])
        return membership

    @staticmethod
    def clear_for_user(user, conversation_id):
        conversation = get_object_or_404(Conversation, pk=conversation_id)
        ConversationService.require_participant(conversation, user)
        existing = set(
            MessageDeleteFor.objects.filter(user=user, message__conversation=conversation).values_list(
                "message_id", flat=True
            )
        )
        to_create = [
            MessageDeleteFor(message_id=mid, user=user)
            for mid in conversation.messages.values_list("id", flat=True)
            if mid not in existing
        ]
        MessageDeleteFor.objects.bulk_create(to_create, ignore_conflicts=True)
        return len(to_create)


class MessageService:
    @staticmethod
    @transaction.atomic
    def send_message(
        user,
        conversation,
        *,
        content="",
        message_type=Message.TEXT,
        file=None,
        reply_to_id=None,
        is_view_once=False,
    ):
        ConversationService.require_participant(conversation, user)

        reply_to = None
        if reply_to_id:
            reply_to = get_object_or_404(Message, pk=reply_to_id, conversation=conversation)

        file_name, file_size = "", None
        if file:
            file_name = file.name
            file_size = file.size
            if message_type == Message.TEXT:
                message_type = get_media_type(file_name)

        message = Message.objects.create(
            conversation=conversation,
            sender=user,
            message_type=message_type,
            content=content,
            file=file,
            file_name=file_name,
            file_size=file_size,
            reply_to=reply_to,
            is_view_once=bool(is_view_once and file),
        )

        recipients = list(Participant.objects.filter(conversation=conversation, has_left=False).exclude(user=user))
        MessageStatus.objects.bulk_create(
            [MessageStatus(message=message, user=p.user, status=MessageStatus.SENT) for p in recipients]
        )

        conversation.last_message_at = message.created_at
        conversation.save(update_fields=["last_message_at"])

        broadcast_to_conversation(conversation.id, "chat.message", {"message": serialize_message_for_ws(message)})

        from notifications.services import NotificationService

        preview = content[:100] if content else f"Sent a {message.message_type}"
        for participant in recipients:
            if not participant.is_muted:
                NotificationService.create_notification(
                    participant.user,
                    "new_message",
                    title=user.username,
                    body=preview,
                    conversation=conversation,
                )
        return message

    @staticmethod
    def edit_message(user, message_id, new_content):
        message = get_object_or_404(Message, pk=message_id, sender=user)
        if message.is_deleted_for_everyone:
            raise ServiceException("Cannot edit a deleted message.", code="message_deleted")
        message.content = new_content
        message.is_edited = True
        message.edited_at = timezone.now()
        message.save(update_fields=["content", "is_edited", "edited_at"])
        broadcast_to_conversation(message.conversation_id, "message.edited", {"message": serialize_message_for_ws(message)})
        return message

    @staticmethod
    def delete_for_everyone(user, message_id):
        message = get_object_or_404(Message, pk=message_id, sender=user)
        message.is_deleted_for_everyone = True
        message.deleted_at = timezone.now()
        message.content = ""
        message.file = None
        message.save(update_fields=["is_deleted_for_everyone", "deleted_at", "content", "file"])
        broadcast_to_conversation(
            message.conversation_id, "message.deleted", {"message_id": str(message.id)}
        )
        return message

    @staticmethod
    def delete_for_me(user, message_id):
        message = get_object_or_404(Message, pk=message_id)
        ConversationService.require_participant(message.conversation, user)
        MessageDeleteFor.objects.get_or_create(message=message, user=user)

    @staticmethod
    def mark_delivered(user, message_ids):
        MessageStatus.objects.filter(
            message_id__in=message_ids, user=user, status=MessageStatus.SENT
        ).update(status=MessageStatus.DELIVERED)

    @staticmethod
    def mark_read(user, conversation, up_to_message_id=None):
        qs = MessageStatus.objects.filter(message__conversation=conversation, user=user).exclude(
            status=MessageStatus.READ
        )
        if up_to_message_id:
            qs = qs.filter(message_id__lte=up_to_message_id)
        message_ids = list(qs.values_list("message_id", flat=True))
        qs.update(status=MessageStatus.READ)

        membership = Participant.objects.filter(conversation=conversation, user=user).first()
        if membership and up_to_message_id:
            membership.last_read_message_id = up_to_message_id
            membership.save(update_fields=["last_read_message"])

        if message_ids:
            broadcast_to_conversation(
                conversation.id,
                "message.read",
                {"message_ids": [str(mid) for mid in message_ids], "reader_id": user.id},
            )
        return message_ids

    @staticmethod
    def toggle_reaction(user, message_id, emoji):
        message = get_object_or_404(Message, pk=message_id)
        ConversationService.require_participant(message.conversation, user)
        reaction, created = MessageReaction.objects.get_or_create(
            message=message, user=user, defaults={"emoji": emoji}
        )
        if not created:
            if reaction.emoji == emoji:
                reaction.delete()
                return None
            reaction.emoji = emoji
            reaction.save(update_fields=["emoji"])
        broadcast_to_conversation(
            message.conversation_id,
            "message.reaction",
            {"message_id": str(message.id), "user_id": user.id, "emoji": emoji},
        )
        return reaction

    @staticmethod
    def toggle_pin(user, message_id):
        message = get_object_or_404(Message, pk=message_id)
        ConversationService.require_participant(message.conversation, user)
        pin = PinnedMessage.objects.filter(conversation=message.conversation, message=message).first()
        if pin:
            pin.delete()
            broadcast_to_conversation(message.conversation_id, "message.pinned", {"message_id": str(message.id), "pinned": False})
            return False
        PinnedMessage.objects.create(conversation=message.conversation, message=message, pinned_by=user)
        broadcast_to_conversation(message.conversation_id, "message.pinned", {"message_id": str(message.id), "pinned": True})
        return True

    @staticmethod
    def toggle_star(user, message_id):
        message = get_object_or_404(Message, pk=message_id)
        star = StarredMessage.objects.filter(user=user, message=message).first()
        if star:
            star.delete()
            return False
        StarredMessage.objects.create(user=user, message=message)
        return True

    @staticmethod
    def forward_message(user, message_id, target_conversation_ids):
        original = get_object_or_404(Message, pk=message_id)
        ConversationService.require_participant(original.conversation, user)
        forwarded = []
        for conversation_id in target_conversation_ids:
            conversation = get_object_or_404(Conversation, pk=conversation_id)
            ConversationService.require_participant(conversation, user)
            sender_name = original.sender.username if original.sender else "Unknown"
            new_message = Message.objects.create(
                conversation=conversation,
                sender=user,
                message_type=original.message_type,
                content=original.content,
                file=original.file,
                file_name=original.file_name,
                file_size=original.file_size,
                is_forwarded=True,
                forwarded_from_sender_name=sender_name,
            )
            conversation.last_message_at = new_message.created_at
            conversation.save(update_fields=["last_message_at"])
            recipients = list(Participant.objects.filter(conversation=conversation, has_left=False).exclude(user=user))
            MessageStatus.objects.bulk_create(
                [MessageStatus(message=new_message, user=p.user, status=MessageStatus.SENT) for p in recipients]
            )
            broadcast_to_conversation(
                conversation.id, "chat.message", {"message": serialize_message_for_ws(new_message)}
            )
            from notifications.services import NotificationService

            for participant in recipients:
                if not participant.is_muted:
                    NotificationService.create_notification(
                        participant.user,
                        "new_message",
                        title=user.username,
                        body="Forwarded a message",
                        conversation=conversation,
                    )
            forwarded.append(new_message)
        return forwarded

    @staticmethod
    def mark_viewed_once(user, message_id):
        message = get_object_or_404(Message, pk=message_id, is_view_once=True)
        ConversationService.require_participant(message.conversation, user)
        if user.pk != message.sender_id:
            message.viewed_by.add(user)
        return message

    @staticmethod
    def search_messages(user, conversation, query):
        ConversationService.require_participant(conversation, user)
        qs = conversation.messages.filter(content__icontains=query, is_deleted_for_everyone=False)
        if conversation.disappearing_seconds:
            cutoff = timezone.now() - timezone.timedelta(seconds=conversation.disappearing_seconds)
            qs = qs.filter(created_at__gte=cutoff)
        return qs.order_by("-created_at")
