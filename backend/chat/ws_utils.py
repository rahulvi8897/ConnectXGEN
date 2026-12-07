def _absolute_media_url(url):
    from django.conf import settings

    if not url:
        return None
    return f"{settings.BACKEND_BASE_URL}{url}"


def serialize_user_brief(user):
    if not user:
        return None
    return {
        "id": user.id,
        "username": user.username,
        "avatar": _absolute_media_url(user.avatar.url) if user.avatar else None,
    }


def serialize_message_for_ws(message):
    """Plain-dict serialization used for WebSocket broadcasts (no request/context needed)."""
    return {
        "id": str(message.id),
        "conversation_id": str(message.conversation_id),
        "sender": serialize_user_brief(message.sender),
        "message_type": message.message_type,
        "content": message.content,
        "file": _absolute_media_url(message.file.url) if message.file else None,
        "file_name": message.file_name,
        "file_size": message.file_size,
        "reply_to_id": str(message.reply_to_id) if message.reply_to_id else None,
        "is_forwarded": message.is_forwarded,
        "is_edited": message.is_edited,
        "is_deleted_for_everyone": message.is_deleted_for_everyone,
        "is_view_once": message.is_view_once,
        "created_at": message.created_at.isoformat(),
    }
