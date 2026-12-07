from django.conf import settings
from django.db import models
from django.utils import timezone

from common.models import BaseModel
from common.validators import validate_file_size


def status_upload_path(instance, filename):
    return f"status/{instance.user_id}/{filename}"


def default_expiry():
    return timezone.now() + timezone.timedelta(hours=24)


class StatusUpdate(BaseModel):
    TEXT = "text"
    IMAGE = "image"
    TYPE_CHOICES = [(TEXT, "Text"), (IMAGE, "Image")]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="status_updates", on_delete=models.CASCADE)
    status_type = models.CharField(max_length=10, choices=TYPE_CHOICES, default=TEXT)
    text = models.CharField(max_length=700, blank=True)
    image = models.ImageField(upload_to=status_upload_path, null=True, blank=True, validators=[validate_file_size])
    background_color = models.CharField(max_length=20, blank=True, default="#0B8C7E")
    expires_at = models.DateTimeField(default=default_expiry)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "expires_at"])]

    def __str__(self):
        return f"{self.user}'s status ({self.status_type})"

    @property
    def is_expired(self):
        return timezone.now() >= self.expires_at


class StatusView(BaseModel):
    status_update = models.ForeignKey(StatusUpdate, related_name="views", on_delete=models.CASCADE)
    viewer = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="status_views", on_delete=models.CASCADE)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("status_update", "viewer")

    def __str__(self):
        return f"{self.viewer} viewed {self.status_update_id}"
