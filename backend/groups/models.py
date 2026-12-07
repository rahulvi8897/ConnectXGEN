from django.conf import settings
from django.db import models

from chat.models import Conversation
from common.models import BaseModel


def group_avatar_upload_path(instance, filename):
    return f"group_avatars/{instance.pk}/{filename}"


class Group(BaseModel):
    """Group-specific metadata layered on top of a `chat.Conversation` of type GROUP."""

    conversation = models.OneToOneField(Conversation, related_name="group_profile", on_delete=models.CASCADE)
    name = models.CharField(max_length=150)
    description = models.CharField(max_length=500, blank=True)
    avatar = models.ImageField(upload_to=group_avatar_upload_path, null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, related_name="created_groups", on_delete=models.SET_NULL, null=True
    )

    def __str__(self):
        return self.name
