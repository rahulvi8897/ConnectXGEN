from django.contrib import admin

from chat.models import (
    Conversation,
    Message,
    MessageReaction,
    MessageStatus,
    Participant,
    PinnedMessage,
    StarredMessage,
)


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ["id", "conversation_type", "created_by", "last_message_at", "is_active"]
    list_filter = ["conversation_type", "is_active"]


@admin.register(Participant)
class ParticipantAdmin(admin.ModelAdmin):
    list_display = ["conversation", "user", "is_admin", "is_muted", "has_left"]


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ["id", "conversation", "sender", "message_type", "created_at", "is_deleted_for_everyone"]
    list_filter = ["message_type", "is_deleted_for_everyone"]
    search_fields = ["content"]


admin.site.register(MessageStatus)
admin.site.register(MessageReaction)
admin.site.register(PinnedMessage)
admin.site.register(StarredMessage)
