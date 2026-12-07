import logging

from django.shortcuts import get_object_or_404

from common.exceptions import ServiceException
from contacts.models import BlockedUser, Contact
from users.models import User

logger = logging.getLogger("connectxgen")


class ContactService:
    @staticmethod
    def add_contact(user, contact_user_id, nickname=""):
        if user.pk == contact_user_id:
            raise ServiceException("You cannot add yourself as a contact.", code="invalid_contact")
        contact_user = get_object_or_404(User, pk=contact_user_id)
        contact, created = Contact.objects.get_or_create(
            user=user, contact_user=contact_user, defaults={"nickname": nickname}
        )
        if not created and nickname:
            contact.nickname = nickname
            contact.save(update_fields=["nickname"])
        return contact

    @staticmethod
    def toggle_favorite(user, contact_id):
        contact = get_object_or_404(Contact, pk=contact_id, user=user)
        contact.is_favorite = not contact.is_favorite
        contact.save(update_fields=["is_favorite"])
        return contact

    @staticmethod
    def remove_contact(user, contact_id):
        contact = get_object_or_404(Contact, pk=contact_id, user=user)
        contact.delete()


class BlockService:
    @staticmethod
    def block_user(user, target_user_id):
        if user.pk == target_user_id:
            raise ServiceException("You cannot block yourself.", code="invalid_block")
        target_user = get_object_or_404(User, pk=target_user_id)
        blocked, _ = BlockedUser.objects.get_or_create(user=user, blocked_user=target_user)
        logger.info("%s blocked %s", user.username, target_user.username)
        return blocked

    @staticmethod
    def unblock_user(user, target_user_id):
        BlockedUser.objects.filter(user=user, blocked_user_id=target_user_id).delete()
        logger.info("%s unblocked user id %s", user.username, target_user_id)

    @staticmethod
    def is_blocked(user_a, user_b):
        return BlockedUser.objects.filter(
            user__in=[user_a, user_b], blocked_user__in=[user_a, user_b]
        ).exists()
