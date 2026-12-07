import logging

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.utils import timezone

from notifications.models import Notification

logger = logging.getLogger("connectxgen")


class NotificationService:
    @staticmethod
    def create_notification(recipient, notification_type, title, body="", conversation=None):
        notification = Notification.objects.create(
            recipient=recipient,
            notification_type=notification_type,
            title=title,
            body=body,
            conversation=conversation,
        )
        NotificationService._push_realtime(notification)
        return notification

    @staticmethod
    def _push_realtime(notification):
        channel_layer = get_channel_layer()
        if not channel_layer:
            return
        try:
            async_to_sync(channel_layer.group_send)(
                f"user_{notification.recipient_id}",
                {
                    "type": "notification.message",
                    "notification": {
                        "id": str(notification.id),
                        "notification_type": notification.notification_type,
                        "title": notification.title,
                        "body": notification.body,
                        "conversation": str(notification.conversation_id) if notification.conversation_id else None,
                        "created_at": notification.created_at.isoformat(),
                    },
                },
            )
        except Exception:
            logger.exception("Failed to push realtime notification to user %s", notification.recipient_id)

    @staticmethod
    def mark_read(user, notification_id):
        updated = Notification.objects.filter(pk=notification_id, recipient=user).update(
            is_read=True, read_at=timezone.now()
        )
        return updated > 0

    @staticmethod
    def mark_all_read(user):
        return Notification.objects.filter(recipient=user, is_read=False).update(
            is_read=True, read_at=timezone.now()
        )

    @staticmethod
    def unread_count(user):
        return Notification.objects.filter(recipient=user, is_read=False).count()
