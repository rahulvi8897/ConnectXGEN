import logging

from django.shortcuts import get_object_or_404
from django.utils import timezone

from statuses.models import StatusUpdate, StatusView

logger = logging.getLogger("connectxgen")


class StatusService:
    @staticmethod
    def active_queryset():
        return StatusUpdate.objects.filter(expires_at__gt=timezone.now()).select_related("user")

    @staticmethod
    def feed_for(user):
        """Active statuses from the user's contacts plus their own, newest first."""
        from contacts.models import Contact

        contact_ids = list(Contact.objects.filter(user=user).values_list("contact_user_id", flat=True))
        return StatusService.active_queryset().filter(user_id__in=contact_ids + [user.pk])

    @staticmethod
    def create(user, status_type, text="", image=None, background_color=""):
        status_update = StatusUpdate.objects.create(
            user=user,
            status_type=status_type,
            text=text,
            image=image,
            background_color=background_color or "#0B8C7E",
        )
        logger.info("%s posted a %s status", user.username, status_type)
        return status_update

    @staticmethod
    def mark_viewed(user, status_id):
        status_update = get_object_or_404(StatusService.active_queryset(), pk=status_id)
        if status_update.user_id != user.pk:
            StatusView.objects.get_or_create(status_update=status_update, viewer=user)
        return status_update

    @staticmethod
    def delete(user, status_id):
        status_update = get_object_or_404(StatusUpdate, pk=status_id, user=user)
        status_update.delete()
