from django.contrib.auth import password_validation
from django.utils import timezone

from common.exceptions import ServiceException


class ProfileService:
    """Business logic for reading/mutating a user's own profile."""

    @staticmethod
    def update_avatar(user, avatar_file):
        user.avatar = avatar_file
        user.save(update_fields=["avatar"])
        return user

    @staticmethod
    def change_password(user, old_password, new_password):
        if not user.check_password(old_password):
            raise ServiceException("Old password is incorrect.", code="invalid_old_password")
        password_validation.validate_password(new_password, user=user)
        user.set_password(new_password)
        user.save(update_fields=["password"])
        return user

    @staticmethod
    def mark_online(user):
        user.is_online = True
        user.save(update_fields=["is_online"])

    @staticmethod
    def mark_offline(user):
        user.is_online = False
        user.last_seen = timezone.now()
        user.save(update_fields=["is_online", "last_seen"])
