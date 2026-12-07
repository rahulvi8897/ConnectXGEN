from django.conf import settings
from django.db import models

from common.models import BaseModel


class CallLog(BaseModel):
    AUDIO = "audio"
    VIDEO = "video"
    TYPE_CHOICES = [(AUDIO, "Audio"), (VIDEO, "Video")]

    MISSED = "missed"
    ANSWERED = "answered"
    REJECTED = "rejected"
    STATUS_CHOICES = [(MISSED, "Missed"), (ANSWERED, "Answered"), (REJECTED, "Rejected")]

    call_id = models.CharField(max_length=64, unique=True)
    caller = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="calls_made", on_delete=models.CASCADE)
    callee = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="calls_received", on_delete=models.CASCADE)
    call_type = models.CharField(max_length=10, choices=TYPE_CHOICES, default=AUDIO)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=MISSED)
    answered_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.PositiveIntegerField(default=0)

    # Set only for group calls: every pairwise mesh connection created for one group
    # call shares the same group_call_id so the frontend can collapse them into a
    # single "Group call" entry instead of showing N separate rows.
    group_call_id = models.CharField(max_length=64, null=True, blank=True, db_index=True)
    group = models.ForeignKey(
        "groups.Group", null=True, blank=True, on_delete=models.SET_NULL, related_name="call_logs"
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["caller", "created_at"]),
            models.Index(fields=["callee", "created_at"]),
            models.Index(fields=["group_call_id"]),
        ]

    def __str__(self):
        return f"{self.caller} -> {self.callee} ({self.status})"
