import logging

from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from chat.models import Conversation, Message, PinnedMessage, StarredMessage
from chat.serializers import (
    ConversationSerializer,
    MessageSerializer,
    SendMessageSerializer,
)
from chat.services import ConversationService, MessageService
from common.pagination import MessageCursorPagination
from users.models import User

logger = logging.getLogger("connectxgen")


class ConversationListView(generics.ListAPIView):
    serializer_class = ConversationSerializer

    def get_queryset(self):
        archived = self.request.query_params.get("archived", "false").lower() == "true"
        return ConversationService.list_for_user(self.request.user, archived=archived)


class StartDirectConversationView(APIView):
    def post(self, request):
        other_user = get_object_or_404(User, pk=request.data.get("user_id"))
        conversation = ConversationService.get_or_create_direct(request.user, other_user)
        return Response(
            ConversationSerializer(conversation, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class ConversationMuteView(APIView):
    def post(self, request, pk):
        muted = request.data.get("muted", True)
        ConversationService.set_muted(request.user, pk, muted)
        return Response({"success": True, "muted": muted})


class ConversationPreferencesView(APIView):
    def post(self, request, pk):
        membership = ConversationService.update_preferences(
            request.user,
            pk,
            is_muted=request.data.get("is_muted"),
            is_pinned=request.data.get("is_pinned"),
            is_archived=request.data.get("is_archived"),
            is_favorite=request.data.get("is_favorite"),
            disappearing_seconds=request.data.get("disappearing_seconds"),
        )
        conversation = membership.conversation
        return Response(ConversationSerializer(conversation, context={"request": request}).data)


class ConversationMarkUnreadView(APIView):
    def post(self, request, pk):
        membership = ConversationService.mark_unread(request.user, pk)
        return Response(ConversationSerializer(membership.conversation, context={"request": request}).data)


class ConversationClearView(APIView):
    def post(self, request, pk):
        cleared = ConversationService.clear_for_user(request.user, pk)
        return Response({"success": True, "cleared": cleared})


class MessageListCreateView(generics.ListCreateAPIView):
    serializer_class = MessageSerializer
    pagination_class = MessageCursorPagination

    def get_conversation(self):
        return get_object_or_404(Conversation, pk=self.kwargs["conversation_id"])

    def get_queryset(self):
        conversation = self.get_conversation()
        ConversationService.require_participant(conversation, self.request.user)
        qs = conversation.messages.exclude(deleted_for__user=self.request.user)
        if conversation.disappearing_seconds:
            from django.utils import timezone

            cutoff = timezone.now() - timezone.timedelta(seconds=conversation.disappearing_seconds)
            qs = qs.filter(created_at__gte=cutoff)
        return (
            qs.select_related("sender", "reply_to", "reply_to__sender")
            .prefetch_related("reactions", "statuses", "stars", "pins", "viewed_by")
            .order_by("-created_at")
        )

    def create(self, request, *args, **kwargs):
        conversation = self.get_conversation()
        serializer = SendMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = MessageService.send_message(
            request.user,
            conversation,
            content=serializer.validated_data.get("content", ""),
            message_type=serializer.validated_data.get("message_type", Message.TEXT),
            file=serializer.validated_data.get("file"),
            reply_to_id=serializer.validated_data.get("reply_to_id"),
            is_view_once=serializer.validated_data.get("is_view_once", False),
        )
        return Response(
            MessageSerializer(message, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class MessageEditView(APIView):
    def patch(self, request, pk):
        message = MessageService.edit_message(request.user, pk, request.data.get("content", ""))
        return Response(MessageSerializer(message, context={"request": request}).data)


class MessageDeleteForEveryoneView(APIView):
    def post(self, request, pk):
        message = MessageService.delete_for_everyone(request.user, pk)
        return Response(MessageSerializer(message, context={"request": request}).data)


class MessageDeleteForMeView(APIView):
    def post(self, request, pk):
        MessageService.delete_for_me(request.user, pk)
        return Response({"success": True})


class MessageReactView(APIView):
    def post(self, request, pk):
        MessageService.toggle_reaction(request.user, pk, request.data.get("emoji", "👍"))
        message = get_object_or_404(Message, pk=pk)
        return Response(MessageSerializer(message, context={"request": request}).data)


class MessagePinView(APIView):
    def post(self, request, pk):
        pinned = MessageService.toggle_pin(request.user, pk)
        return Response({"success": True, "pinned": pinned})


class MessageStarView(APIView):
    def post(self, request, pk):
        starred = MessageService.toggle_star(request.user, pk)
        return Response({"success": True, "starred": starred})


class MessageForwardView(APIView):
    def post(self, request, pk):
        forwarded = MessageService.forward_message(request.user, pk, request.data.get("conversation_ids", []))
        return Response(
            MessageSerializer(forwarded, many=True, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class MessageMarkReadView(APIView):
    def post(self, request, conversation_id):
        conversation = get_object_or_404(Conversation, pk=conversation_id)
        message_ids = MessageService.mark_read(
            request.user, conversation, request.data.get("up_to_message_id")
        )
        return Response({"success": True, "message_ids": message_ids})


class MessageMarkDeliveredView(APIView):
    def post(self, request):
        MessageService.mark_delivered(request.user, request.data.get("message_ids", []))
        return Response({"success": True})


class MessageMarkViewedView(APIView):
    def post(self, request, pk):
        message = MessageService.mark_viewed_once(request.user, pk)
        return Response(MessageSerializer(message, context={"request": request}).data)


class MessageSearchView(generics.ListAPIView):
    serializer_class = MessageSerializer

    def get_queryset(self):
        conversation = get_object_or_404(Conversation, pk=self.kwargs["conversation_id"])
        query = self.request.query_params.get("q", "")
        return MessageService.search_messages(self.request.user, conversation, query)


class GlobalMessageSearchView(generics.ListAPIView):
    serializer_class = MessageSerializer

    def get_queryset(self):
        query = self.request.query_params.get("q", "").strip()
        if not query:
            return Message.objects.none()
        conversation_ids = [c.id for c in ConversationService.list_for_user(self.request.user)]
        return (
            Message.objects.filter(
                conversation_id__in=conversation_ids,
                content__icontains=query,
                is_deleted_for_everyone=False,
            )
            .exclude(deleted_for__user=self.request.user)
            .select_related("sender", "conversation")
            .prefetch_related("reactions", "statuses", "stars", "pins", "viewed_by")
            .order_by("-created_at")[:100]
        )


class StarredMessageListView(generics.ListAPIView):
    serializer_class = MessageSerializer

    def get_queryset(self):
        message_ids = StarredMessage.objects.filter(user=self.request.user).values_list("message_id", flat=True)
        return Message.objects.filter(id__in=message_ids).order_by("-created_at")


class PinnedMessageListView(generics.ListAPIView):
    serializer_class = MessageSerializer

    def get_queryset(self):
        conversation = get_object_or_404(Conversation, pk=self.kwargs["conversation_id"])
        ConversationService.require_participant(conversation, self.request.user)
        message_ids = PinnedMessage.objects.filter(conversation=conversation).values_list("message_id", flat=True)
        return Message.objects.filter(id__in=message_ids).order_by("-created_at")
