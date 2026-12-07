from django.conf import settings
from django.db import models

from common.models import BaseModel


class Contact(BaseModel):
    """A saved contact relationship: `user` has saved `contact_user` as a contact."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="contacts", on_delete=models.CASCADE)
    contact_user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="contacted_by", on_delete=models.CASCADE)
    nickname = models.CharField(max_length=100, blank=True)
    is_favorite = models.BooleanField(default=False)

    class Meta:
        unique_together = ("user", "contact_user")
        indexes = [models.Index(fields=["user", "is_favorite"])]

    def __str__(self):
        return f"{self.user} -> {self.contact_user}"


class BlockedUser(BaseModel):
    """`user` has blocked `blocked_user`."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="blocked_users", on_delete=models.CASCADE)
    blocked_user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="blocked_by", on_delete=models.CASCADE)

    class Meta:
        unique_together = ("user", "blocked_user")

    def __str__(self):
        return f"{self.user} blocked {self.blocked_user}"
