from django.conf import settings
from django.db import models

from common.models import BaseModel
from common.validators import validate_file_size


class Conversation(BaseModel):
    """Container for a thread of messages — either a 1:1 direct chat or a group chat."""

    DIRECT = "direct"
    GROUP = "group"
    TYPE_CHOICES = [(DIRECT, "Direct"), (GROUP, "Group")]

    conversation_type = models.CharField(max_length=10, choices=TYPE_CHOICES, default=DIRECT)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, related_name="created_conversations", on_delete=models.SET_NULL, null=True
    )
    participants = models.ManyToManyField(
        settings.AUTH_USER_MODEL, through="Participant", related_name="conversations"
    )
    last_message_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    # 0 = off. Other values are seconds: 86400 (24h), 604800 (7d), 7776000 (90d)
    disappearing_seconds = models.PositiveIntegerField(default=0)

    class Meta:
        indexes = [models.Index(fields=["conversation_type", "last_message_at"])]

    def __str__(self):
        return f"{self.conversation_type} conversation {self.id}"


class Participant(BaseModel):
    """Membership of a user in a conversation (direct or group)."""

    conversation = models.ForeignKey(Conversation, related_name="memberships", on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="participations", on_delete=models.CASCADE)
    is_admin = models.BooleanField(default=False)
    joined_at = models.DateTimeField(auto_now_add=True)
    is_muted = models.BooleanField(default=False)
    muted_until = models.DateTimeField(null=True, blank=True)
    is_pinned = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)
    is_favorite = models.BooleanField(default=False)
    last_read_message = models.ForeignKey(
        "Message", null=True, blank=True, related_name="+", on_delete=models.SET_NULL
    )
    has_left = models.BooleanField(default=False)

    class Meta:
        unique_together = ("conversation", "user")
        indexes = [models.Index(fields=["user", "has_left"])]

    def __str__(self):
        return f"{self.user} in {self.conversation_id}"


def message_upload_path(instance, filename):
    return f"messages/{instance.conversation_id}/{filename}"


class Message(BaseModel):
    TEXT = "text"
    IMAGE = "image"
    VIDEO = "video"
    AUDIO = "audio"
    VOICE = "voice"
    DOCUMENT = "document"
    SYSTEM = "system"
    TYPE_CHOICES = [
        (TEXT, "Text"),
        (IMAGE, "Image"),
        (VIDEO, "Video"),
        (AUDIO, "Audio"),
        (VOICE, "Voice Note"),
        (DOCUMENT, "Document"),
        (SYSTEM, "System"),
    ]

    conversation = models.ForeignKey(Conversation, related_name="messages", on_delete=models.CASCADE)
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, related_name="sent_messages", on_delete=models.SET_NULL, null=True
    )
    message_type = models.CharField(max_length=10, choices=TYPE_CHOICES, default=TEXT)
    content = models.TextField(blank=True)
    file = models.FileField(upload_to=message_upload_path, null=True, blank=True, validators=[validate_file_size])
    file_name = models.CharField(max_length=255, blank=True)
    file_size = models.PositiveIntegerField(null=True, blank=True)

    reply_to = models.ForeignKey(
        "self", null=True, blank=True, related_name="replies", on_delete=models.SET_NULL
    )
    forwarded_from_sender_name = models.CharField(max_length=150, blank=True)
    is_forwarded = models.BooleanField(default=False)

    is_edited = models.BooleanField(default=False)
    edited_at = models.DateTimeField(null=True, blank=True)

    is_deleted_for_everyone = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)

    is_view_once = models.BooleanField(default=False)
    viewed_by = models.ManyToManyField(
        settings.AUTH_USER_MODEL, related_name="viewed_once_messages", blank=True
    )

    class Meta:
        indexes = [models.Index(fields=["conversation", "created_at"])]
        ordering = ["created_at"]

    def __str__(self):
        return f"Message {self.id} in {self.conversation_id}"


class MessageDeleteFor(BaseModel):
    """Tracks per-user 'delete for me' — the message stays visible to everyone else."""

    message = models.ForeignKey(Message, related_name="deleted_for", on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="hidden_messages", on_delete=models.CASCADE)

    class Meta:
        unique_together = ("message", "user")


class MessageStatus(BaseModel):
    """Per-recipient delivery/read status for a message."""

    SENT = "sent"
    DELIVERED = "delivered"
    READ = "read"
    STATUS_CHOICES = [(SENT, "Sent"), (DELIVERED, "Delivered"), (READ, "Read")]

    message = models.ForeignKey(Message, related_name="statuses", on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="message_statuses", on_delete=models.CASCADE)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=SENT)
    updated_at_ts = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("message", "user")
        indexes = [models.Index(fields=["message", "status"])]


class MessageReaction(BaseModel):
    message = models.ForeignKey(Message, related_name="reactions", on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="message_reactions", on_delete=models.CASCADE)
    emoji = models.CharField(max_length=8)

    class Meta:
        unique_together = ("message", "user")


class PinnedMessage(BaseModel):
    conversation = models.ForeignKey(Conversation, related_name="pinned_messages", on_delete=models.CASCADE)
    message = models.ForeignKey(Message, related_name="pins", on_delete=models.CASCADE)
    pinned_by = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="+", on_delete=models.CASCADE)

    class Meta:
        unique_together = ("conversation", "message")


class StarredMessage(BaseModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="starred_messages", on_delete=models.CASCADE)
    message = models.ForeignKey(Message, related_name="stars", on_delete=models.CASCADE)

    class Meta:
        unique_together = ("user", "message")
