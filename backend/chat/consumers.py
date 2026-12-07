import logging

from asgiref.sync import sync_to_async
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

logger = logging.getLogger("connectxgen")

GROUP_CALL_MAX_PARTICIPANTS = 4  # including the initiator
GROUP_CALL_ROSTER_TTL = 60 * 60 * 4  # 4 hours; safety net if a call is never properly torn down


class ChatConsumer(AsyncJsonWebsocketConsumer):
    """Single per-user WebSocket connection multiplexing:
    - presence (online/offline broadcast to contacts)
    - typing indicators
    - conversation room join/leave
    - real-time message/edit/delete/reaction/read/pin events (server -> client)
    - personal notifications
    """

    async def connect(self):
        self.user = self.scope["user"]
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return

        self.joined_conversations = set()
        self.personal_group = f"user_{self.user.id}"

        await self.channel_layer.group_add(self.personal_group, self.channel_name)
        await self.accept()
        await self.set_online(True)
        await self.broadcast_presence(True)
        await self.auto_join_conversations()

    async def disconnect(self, close_code):
        if getattr(self, "user", None) and self.user.is_authenticated:
            await self.channel_layer.group_discard(self.personal_group, self.channel_name)
            for conversation_id in getattr(self, "joined_conversations", set()):
                await self.channel_layer.group_discard(f"conversation_{conversation_id}", self.channel_name)
            await self.set_online(False)
            await self.broadcast_presence(False)

    # ------------------------------------------------------------------
    # Inbound client events
    # ------------------------------------------------------------------
    async def receive_json(self, content, **kwargs):
        event_type = content.get("type")
        handler = {
            "join_conversation": self.handle_join_conversation,
            "leave_conversation": self.handle_leave_conversation,
            "typing": self.handle_typing,
            "ping": self.handle_ping,
            "call_invite": self.handle_call_invite,
            "call_answer": self.handle_call_answer,
            "call_ice_candidate": self.handle_call_ice_candidate,
            "call_reject": self.handle_call_reject,
            "call_end": self.handle_call_end,
            "call_renegotiate_offer": self.handle_renegotiate_offer,
            "call_renegotiate_answer": self.handle_renegotiate_answer,
            "group_call_invite": self.handle_group_call_invite,
            "call_join": self.handle_call_join,
            "call_leave": self.handle_call_leave,
            "mesh_offer": self.handle_mesh_offer,
            "mesh_answer": self.handle_mesh_answer,
        }.get(event_type)

        if not handler:
            await self.send_json({"type": "error", "message": f"Unknown event type: {event_type}"})
            return
        await handler(content)

    async def handle_join_conversation(self, content):
        conversation_id = content.get("conversation_id")
        is_member = await self.is_participant(conversation_id)
        if not is_member:
            await self.send_json({"type": "error", "message": "Not a participant of this conversation."})
            return
        await self.channel_layer.group_add(f"conversation_{conversation_id}", self.channel_name)
        self.joined_conversations.add(conversation_id)
        await self.send_json({"type": "joined_conversation", "conversation_id": conversation_id})

    async def handle_leave_conversation(self, content):
        conversation_id = content.get("conversation_id")
        await self.channel_layer.group_discard(f"conversation_{conversation_id}", self.channel_name)
        self.joined_conversations.discard(conversation_id)

    async def handle_typing(self, content):
        conversation_id = content.get("conversation_id")
        is_typing = content.get("is_typing", True)
        await self.channel_layer.group_send(
            f"conversation_{conversation_id}",
            {
                "type": "user.typing",
                "conversation_id": conversation_id,
                "user_id": self.user.id,
                "username": self.user.username,
                "is_typing": is_typing,
            },
        )

    async def handle_ping(self, content):
        await self.send_json({"type": "pong"})

    # ------------------------------------------------------------------
    # WebRTC call signaling (relayed peer-to-peer via each user's personal group)
    # ------------------------------------------------------------------
    async def handle_call_invite(self, content):
        target_user_id = content.get("target_user_id")
        call_id = content.get("call_id")
        call_type = content.get("call_type", "audio")
        await self.create_call_log(call_id, target_user_id, call_type)
        target_online = await self.is_user_online(target_user_id)
        if not target_online:
            await self.send_json({"type": "call_unavailable", "call_id": call_id, "target_user_id": target_user_id})
            return
        await self.channel_layer.group_send(
            f"user_{target_user_id}",
            {
                "type": "call.invite",
                "call_id": call_id,
                "call_type": call_type,
                "offer": content.get("offer"),
                "from_user": {
                    "id": self.user.id,
                    "username": self.user.username,
                    "avatar": await self.get_user_avatar_url(),
                },
            },
        )

    async def handle_call_answer(self, content):
        target_user_id = content.get("target_user_id")
        await self.mark_call_answered(content.get("call_id"))
        await self.channel_layer.group_send(
            f"user_{target_user_id}",
            {
                "type": "call.answer",
                "call_id": content.get("call_id"),
                "answer": content.get("answer"),
                "from_user_id": self.user.id,
            },
        )

    async def handle_call_ice_candidate(self, content):
        target_user_id = content.get("target_user_id")
        await self.channel_layer.group_send(
            f"user_{target_user_id}",
            {
                "type": "call.ice_candidate",
                "call_id": content.get("call_id"),
                "candidate": content.get("candidate"),
                "from_user_id": self.user.id,
            },
        )

    async def handle_call_reject(self, content):
        target_user_id = content.get("target_user_id")
        await self.mark_call_rejected(content.get("call_id"))
        await self.channel_layer.group_send(
            f"user_{target_user_id}",
            {"type": "call.reject", "call_id": content.get("call_id"), "from_user_id": self.user.id},
        )

    async def handle_call_end(self, content):
        target_user_id = content.get("target_user_id")
        await self.mark_call_ended(content.get("call_id"))
        await self.channel_layer.group_send(
            f"user_{target_user_id}",
            {"type": "call.end", "call_id": content.get("call_id"), "from_user_id": self.user.id},
        )

    # ------------------------------------------------------------------
    # Group call signaling (mesh: every pair of participants opens its own direct
    # peer connection, reusing call_ice_candidate/call_reject/call_end above for the
    # per-pair parts). A group call is identified by a `group_call_id` chosen by the
    # initiator; each pairwise link within it gets its own deterministic `call_id` of
    # the form "<group_call_id>__<sorted user id pair>" so both sides compute the same
    # id independently without an extra round trip.
    # ------------------------------------------------------------------
    async def handle_group_call_invite(self, content):
        group_id = content.get("group_id")
        group_call_id = content.get("call_id")
        call_type = content.get("call_type", "audio")

        group_name, member_ids = await self.get_group_call_targets(group_id)
        if group_name is None:
            await self.send_json({"type": "error", "message": "Not a member of this group."})
            return

        avatar_url = await self.get_user_avatar_url()
        for member_id in member_ids:
            pairwise_call_id = self.pairwise_call_id(group_call_id, self.user.id, member_id)
            await self.create_call_log(
                pairwise_call_id, member_id, call_type, group_call_id=group_call_id, group_id=group_id
            )
            await self.channel_layer.group_send(
                f"user_{member_id}",
                {
                    "type": "call.invite",
                    "call_id": pairwise_call_id,
                    "call_type": call_type,
                    "offer": None,
                    "group_call_id": group_call_id,
                    "group_id": group_id,
                    "group_name": group_name,
                    "from_user": {
                        "id": self.user.id,
                        "username": self.user.username,
                        "avatar": avatar_url,
                    },
                },
            )

    async def handle_call_join(self, content):
        group_call_id = content.get("group_call_id")
        avatar_url = await self.get_user_avatar_url()
        me = {"id": self.user.id, "username": self.user.username, "avatar": avatar_url}

        existing = await self.get_group_roster(group_call_id)
        await self.add_to_group_roster(group_call_id, me)

        await self.send_json(
            {"type": "group_call_roster", "group_call_id": group_call_id, "participants": existing}
        )
        for participant in existing:
            await self.channel_layer.group_send(
                f"user_{participant['id']}",
                {"type": "call.peer_joined", "group_call_id": group_call_id, "peer": me},
            )

    async def handle_call_leave(self, content):
        group_call_id = content.get("group_call_id")
        await self.remove_from_group_roster(group_call_id, self.user.id)

    async def handle_mesh_offer(self, content):
        target_user_id = content.get("target_user_id")
        await self.channel_layer.group_send(
            f"user_{target_user_id}",
            {
                "type": "call.mesh_offer",
                "group_call_id": content.get("group_call_id"),
                "call_id": content.get("call_id"),
                "offer": content.get("offer"),
                "from_user": {
                    "id": self.user.id,
                    "username": self.user.username,
                    "avatar": await self.get_user_avatar_url(),
                },
            },
        )

    async def handle_mesh_answer(self, content):
        target_user_id = content.get("target_user_id")
        await self.mark_call_answered(content.get("call_id"))
        await self.channel_layer.group_send(
            f"user_{target_user_id}",
            {
                "type": "call.mesh_answer",
                "group_call_id": content.get("group_call_id"),
                "call_id": content.get("call_id"),
                "answer": content.get("answer"),
                "from_user_id": self.user.id,
            },
        )

    @staticmethod
    def pairwise_call_id(group_call_id, user_id_a, user_id_b):
        pair = "-".join(str(x) for x in sorted([user_id_a, user_id_b]))
        return f"{group_call_id}__{pair}"

    # ------------------------------------------------------------------
    # Mid-call renegotiation (e.g. adding a screen-share video track to what was an
    # audio-only connection). Pure relay, reusable for both 1:1 and group mesh links.
    # ------------------------------------------------------------------
    async def handle_renegotiate_offer(self, content):
        target_user_id = content.get("target_user_id")
        await self.channel_layer.group_send(
            f"user_{target_user_id}",
            {
                "type": "call.renegotiate_offer",
                "call_id": content.get("call_id"),
                "offer": content.get("offer"),
                "from_user_id": self.user.id,
            },
        )

    async def handle_renegotiate_answer(self, content):
        target_user_id = content.get("target_user_id")
        await self.channel_layer.group_send(
            f"user_{target_user_id}",
            {
                "type": "call.renegotiate_answer",
                "call_id": content.get("call_id"),
                "answer": content.get("answer"),
                "from_user_id": self.user.id,
            },
        )

    # ------------------------------------------------------------------
    # Outbound group-send handlers (channel layer "type" -> method, dots -> underscores)
    # ------------------------------------------------------------------
    async def chat_message(self, event):
        await self.send_json({"type": "chat_message", "message": event["message"]})

    async def message_edited(self, event):
        await self.send_json({"type": "message_edited", "message": event["message"]})

    async def message_deleted(self, event):
        await self.send_json({"type": "message_deleted", "message_id": event["message_id"]})

    async def message_reaction(self, event):
        await self.send_json(
            {
                "type": "message_reaction",
                "message_id": event["message_id"],
                "user_id": event["user_id"],
                "emoji": event["emoji"],
            }
        )

    async def message_pinned(self, event):
        await self.send_json({"type": "message_pinned", "message_id": event["message_id"], "pinned": event["pinned"]})

    async def message_read(self, event):
        await self.send_json(
            {"type": "message_read", "message_ids": event["message_ids"], "reader_id": event["reader_id"]}
        )

    async def user_typing(self, event):
        if event["user_id"] == self.user.id:
            return
        await self.send_json(
            {
                "type": "typing",
                "conversation_id": event["conversation_id"],
                "user_id": event["user_id"],
                "username": event["username"],
                "is_typing": event["is_typing"],
            }
        )

    async def user_presence(self, event):
        if event["user_id"] == self.user.id:
            return
        await self.send_json(
            {"type": "presence", "user_id": event["user_id"], "is_online": event["is_online"]}
        )

    async def notification_message(self, event):
        await self.send_json({"type": "notification", "notification": event["notification"]})

    async def call_invite(self, event):
        await self.send_json(
            {
                "type": "call_incoming",
                "call_id": event["call_id"],
                "call_type": event["call_type"],
                "offer": event["offer"],
                "from_user": event["from_user"],
                "group_call_id": event.get("group_call_id"),
                "group_id": event.get("group_id"),
                "group_name": event.get("group_name"),
            }
        )

    async def call_answer(self, event):
        await self.send_json(
            {"type": "call_answered", "call_id": event["call_id"], "answer": event["answer"], "from_user_id": event["from_user_id"]}
        )

    async def call_ice_candidate(self, event):
        await self.send_json(
            {
                "type": "call_ice_candidate",
                "call_id": event["call_id"],
                "candidate": event["candidate"],
                "from_user_id": event["from_user_id"],
            }
        )

    async def call_reject(self, event):
        await self.send_json({"type": "call_rejected", "call_id": event["call_id"], "from_user_id": event["from_user_id"]})

    async def call_end(self, event):
        await self.send_json({"type": "call_ended", "call_id": event["call_id"], "from_user_id": event["from_user_id"]})

    async def call_peer_joined(self, event):
        await self.send_json(
            {"type": "group_call_peer_joined", "group_call_id": event["group_call_id"], "peer": event["peer"]}
        )

    async def call_mesh_offer(self, event):
        await self.send_json(
            {
                "type": "group_call_offer",
                "group_call_id": event["group_call_id"],
                "call_id": event["call_id"],
                "offer": event["offer"],
                "from_user": event["from_user"],
            }
        )

    async def call_mesh_answer(self, event):
        await self.send_json(
            {
                "type": "group_call_answer",
                "group_call_id": event["group_call_id"],
                "call_id": event["call_id"],
                "answer": event["answer"],
                "from_user_id": event["from_user_id"],
            }
        )

    async def call_renegotiate_offer(self, event):
        await self.send_json(
            {
                "type": "call_renegotiate_offer",
                "call_id": event["call_id"],
                "offer": event["offer"],
                "from_user_id": event["from_user_id"],
            }
        )

    async def call_renegotiate_answer(self, event):
        await self.send_json(
            {
                "type": "call_renegotiate_answer",
                "call_id": event["call_id"],
                "answer": event["answer"],
                "from_user_id": event["from_user_id"],
            }
        )

    # ------------------------------------------------------------------
    # DB helpers
    # ------------------------------------------------------------------
    @database_sync_to_async
    def is_participant(self, conversation_id):
        from chat.models import Participant

        return Participant.objects.filter(
            conversation_id=conversation_id, user=self.user, has_left=False
        ).exists()

    @database_sync_to_async
    def set_online(self, is_online):
        from django.utils import timezone

        self.user.is_online = is_online
        if not is_online:
            self.user.last_seen = timezone.now()
            self.user.save(update_fields=["is_online", "last_seen"])
        else:
            self.user.save(update_fields=["is_online"])

    @database_sync_to_async
    def is_user_online(self, user_id):
        from users.models import User

        return User.objects.filter(pk=user_id, is_online=True).exists()

    @database_sync_to_async
    def create_call_log(self, call_id, callee_id, call_type, group_call_id=None, group_id=None):
        from calls.models import CallLog

        if not call_id or not callee_id:
            return
        CallLog.objects.get_or_create(
            call_id=call_id,
            defaults={
                "caller": self.user,
                "callee_id": callee_id,
                "call_type": call_type,
                "group_call_id": group_call_id,
                "group_id": group_id,
            },
        )

    @database_sync_to_async
    def get_group_call_targets(self, group_id):
        """Returns (group_name, member_ids) for an active group the caller belongs to,
        capped so caller + members stays within GROUP_CALL_MAX_PARTICIPANTS.
        (None, []) if the caller isn't an active member.
        """
        from groups.models import Group

        try:
            group = Group.objects.select_related("conversation").get(pk=group_id)
        except Group.DoesNotExist:
            return None, []

        member_ids = list(
            group.conversation.memberships.filter(has_left=False)
            .exclude(user_id=self.user.id)
            .order_by("user__username")
            .values_list("user_id", flat=True)
        )
        if not group.conversation.memberships.filter(user_id=self.user.id, has_left=False).exists():
            return None, []
        return group.name, member_ids[: GROUP_CALL_MAX_PARTICIPANTS - 1]

    @database_sync_to_async
    def mark_call_answered(self, call_id):
        from django.utils import timezone

        from calls.models import CallLog

        CallLog.objects.filter(call_id=call_id).update(status=CallLog.ANSWERED, answered_at=timezone.now())

    @database_sync_to_async
    def mark_call_rejected(self, call_id):
        from calls.models import CallLog

        CallLog.objects.filter(call_id=call_id, status=CallLog.MISSED).update(status=CallLog.REJECTED)

    @database_sync_to_async
    def mark_call_ended(self, call_id):
        from django.utils import timezone

        from calls.models import CallLog

        try:
            log = CallLog.objects.get(call_id=call_id)
        except CallLog.DoesNotExist:
            return
        if log.ended_at:
            return
        now = timezone.now()
        log.ended_at = now
        if log.status == CallLog.ANSWERED and log.answered_at:
            log.duration_seconds = max(0, int((now - log.answered_at).total_seconds()))
        log.save(update_fields=["ended_at", "duration_seconds"])

    @database_sync_to_async
    def get_user_avatar_url(self):
        if not self.user.avatar:
            return None
        headers = dict(self.scope.get("headers") or [])
        host = headers.get(b"host", b"127.0.0.1:8000").decode()
        scheme = "https" if self.scope.get("scheme") == "wss" else "http"
        return f"{scheme}://{host}{self.user.avatar.url}"

    @staticmethod
    def _group_roster_cache_key(group_call_id):
        return f"group_call_roster:{group_call_id}"

    @sync_to_async
    def get_group_roster(self, group_call_id):
        from django.core.cache import cache

        return cache.get(self._group_roster_cache_key(group_call_id), [])

    @sync_to_async
    def add_to_group_roster(self, group_call_id, participant):
        from django.core.cache import cache

        key = self._group_roster_cache_key(group_call_id)
        roster = cache.get(key, [])
        roster = [p for p in roster if p["id"] != participant["id"]] + [participant]
        cache.set(key, roster, GROUP_CALL_ROSTER_TTL)

    @sync_to_async
    def remove_from_group_roster(self, group_call_id, user_id):
        from django.core.cache import cache

        key = self._group_roster_cache_key(group_call_id)
        roster = [p for p in cache.get(key, []) if p["id"] != user_id]
        if roster:
            cache.set(key, roster, GROUP_CALL_ROSTER_TTL)
        else:
            cache.delete(key)

    @database_sync_to_async
    def get_contact_ids(self):
        from chat.models import Participant

        conversation_ids = Participant.objects.filter(user=self.user).values_list("conversation_id", flat=True)
        return list(
            Participant.objects.filter(conversation_id__in=conversation_ids)
            .exclude(user=self.user)
            .values_list("user_id", flat=True)
            .distinct()
        )

    @database_sync_to_async
    def get_active_conversation_ids(self):
        from chat.models import Participant

        return list(
            Participant.objects.filter(user=self.user, has_left=False).values_list("conversation_id", flat=True)
        )

    async def auto_join_conversations(self):
        conversation_ids = await self.get_active_conversation_ids()
        for conversation_id in conversation_ids:
            await self.channel_layer.group_add(f"conversation_{conversation_id}", self.channel_name)
            self.joined_conversations.add(str(conversation_id))

    async def broadcast_presence(self, is_online):
        contact_ids = await self.get_contact_ids()
        for contact_id in contact_ids:
            await self.channel_layer.group_send(
                f"user_{contact_id}",
                {"type": "user.presence", "user_id": self.user.id, "is_online": is_online},
            )
