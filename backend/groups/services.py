import logging

from django.db import transaction
from django.shortcuts import get_object_or_404

from chat.models import Conversation, Message, Participant
from common.exceptions import ServiceException
from groups.models import Group
from users.models import User

logger = logging.getLogger("connectxgen")


class GroupService:
    @staticmethod
    def _require_admin(group, user):
        membership = Participant.objects.filter(conversation=group.conversation, user=user, has_left=False).first()
        if not membership or not membership.is_admin:
            raise ServiceException("Only group admins can perform this action.", code="forbidden", http_status=403)
        return membership

    @staticmethod
    def _require_member(group, user):
        membership = Participant.objects.filter(conversation=group.conversation, user=user, has_left=False).first()
        if not membership:
            raise ServiceException("You are not a member of this group.", code="forbidden", http_status=403)
        return membership

    @staticmethod
    @transaction.atomic
    def create_group(creator, name, description, member_ids):
        conversation = Conversation.objects.create(conversation_type=Conversation.GROUP, created_by=creator)
        group = Group.objects.create(
            conversation=conversation, name=name, description=description, created_by=creator
        )
        members = list(User.objects.filter(pk__in=set(member_ids) - {creator.pk}))
        participants = [Participant(conversation=conversation, user=creator, is_admin=True)]
        participants += [Participant(conversation=conversation, user=member) for member in members]
        Participant.objects.bulk_create(participants)
        Message.objects.create(
            conversation=conversation,
            sender=None,
            message_type=Message.SYSTEM,
            content=f"{creator.username} created the group \"{name}\"",
        )

        from notifications.services import NotificationService

        for member in members:
            NotificationService.create_notification(
                member,
                "added_to_group",
                title=name,
                body=f"{creator.username} added you to the group",
                conversation=conversation,
            )
        logger.info("Group '%s' created by %s", name, creator.username)
        return group

    @staticmethod
    def update_group(user, group, *, name=None, description=None):
        GroupService._require_admin(group, user)
        if name is not None:
            group.name = name
        if description is not None:
            group.description = description
        group.save(update_fields=["name", "description"])
        return group

    @staticmethod
    def update_avatar(user, group, avatar_file):
        GroupService._require_admin(group, user)
        group.avatar = avatar_file
        group.save(update_fields=["avatar"])
        return group

    @staticmethod
    def delete_group(user, group):
        GroupService._require_admin(group, user)
        group.conversation.is_active = False
        group.conversation.save(update_fields=["is_active"])

    @staticmethod
    @transaction.atomic
    def add_members(user, group, member_ids):
        GroupService._require_admin(group, user)
        existing_ids = set(
            Participant.objects.filter(conversation=group.conversation).values_list("user_id", flat=True)
        )
        new_ids = set(member_ids) - existing_ids
        members = list(User.objects.filter(pk__in=new_ids))
        Participant.objects.bulk_create(
            [Participant(conversation=group.conversation, user=member) for member in members]
        )

        from notifications.services import NotificationService

        for member in members:
            NotificationService.create_notification(
                member,
                "added_to_group",
                title=group.name,
                body=f"{user.username} added you to the group",
                conversation=group.conversation,
            )
        return group

    @staticmethod
    def remove_member(user, group, member_user_id):
        GroupService._require_admin(group, user)
        membership = get_object_or_404(Participant, conversation=group.conversation, user_id=member_user_id)
        membership.has_left = True
        membership.save(update_fields=["has_left"])

    @staticmethod
    def set_admin(user, group, member_user_id, is_admin):
        GroupService._require_admin(group, user)
        membership = get_object_or_404(Participant, conversation=group.conversation, user_id=member_user_id)
        membership.is_admin = is_admin
        membership.save(update_fields=["is_admin"])
        return membership

    @staticmethod
    def leave_group(user, group):
        membership = GroupService._require_member(group, user)
        membership.has_left = True
        membership.save(update_fields=["has_left"])
        Message.objects.create(
            conversation=group.conversation,
            sender=None,
            message_type=Message.SYSTEM,
            content=f"{user.username} left the group",
        )

    @staticmethod
    def list_for_user(user):
        return Group.objects.filter(
            conversation__memberships__user=user, conversation__memberships__has_left=False
        ).select_related("conversation")
