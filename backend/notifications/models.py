from django.conf import settings
from django.db import models

from chat.models import Conversation
from common.models import BaseModel


class Notification(BaseModel):
    NEW_MESSAGE = "new_message"
    ADDED_TO_GROUP = "added_to_group"
    GROUP_UPDATE = "group_update"
    MENTION = "mention"
    TYPE_CHOICES = [
        (NEW_MESSAGE, "New Message"),
        (ADDED_TO_GROUP, "Added to Group"),
        (GROUP_UPDATE, "Group Update"),
        (MENTION, "Mention"),
    ]

    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="notifications", on_delete=models.CASCADE)
    notification_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default=NEW_MESSAGE)
    title = models.CharField(max_length=150)
    body = models.CharField(max_length=300, blank=True)
    conversation = models.ForeignKey(
        Conversation, null=True, blank=True, related_name="notifications", on_delete=models.CASCADE
    )
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [models.Index(fields=["recipient", "is_read"])]

    def __str__(self):
        return f"{self.notification_type} -> {self.recipient}"
