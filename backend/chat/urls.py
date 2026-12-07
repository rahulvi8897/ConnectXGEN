from django.urls import path

from chat import views

app_name = "chat"

urlpatterns = [
    path("conversations/", views.ConversationListView.as_view(), name="conversation-list"),
    path("conversations/direct/", views.StartDirectConversationView.as_view(), name="conversation-direct"),
    path("conversations/<uuid:pk>/mute/", views.ConversationMuteView.as_view(), name="conversation-mute"),
    path("conversations/<uuid:pk>/preferences/", views.ConversationPreferencesView.as_view(), name="conversation-preferences"),
    path("conversations/<uuid:pk>/mark-unread/", views.ConversationMarkUnreadView.as_view(), name="conversation-mark-unread"),
    path("conversations/<uuid:pk>/clear/", views.ConversationClearView.as_view(), name="conversation-clear"),
    path(
        "conversations/<uuid:conversation_id>/messages/",
        views.MessageListCreateView.as_view(),
        name="message-list-create",
    ),
    path(
        "conversations/<uuid:conversation_id>/messages/search/",
        views.MessageSearchView.as_view(),
        name="message-search",
    ),
    path(
        "conversations/<uuid:conversation_id>/messages/read/",
        views.MessageMarkReadView.as_view(),
        name="message-mark-read",
    ),
    path(
        "conversations/<uuid:conversation_id>/pinned/",
        views.PinnedMessageListView.as_view(),
        name="pinned-list",
    ),
    path("messages/delivered/", views.MessageMarkDeliveredView.as_view(), name="message-mark-delivered"),
    path("messages/starred/", views.StarredMessageListView.as_view(), name="message-starred-list"),
    path("messages/search/", views.GlobalMessageSearchView.as_view(), name="message-global-search"),
    path("messages/<uuid:pk>/viewed/", views.MessageMarkViewedView.as_view(), name="message-mark-viewed"),
    path("messages/<uuid:pk>/", views.MessageEditView.as_view(), name="message-edit"),
    path("messages/<uuid:pk>/delete-for-everyone/", views.MessageDeleteForEveryoneView.as_view(), name="message-delete-everyone"),
    path("messages/<uuid:pk>/delete-for-me/", views.MessageDeleteForMeView.as_view(), name="message-delete-me"),
    path("messages/<uuid:pk>/react/", views.MessageReactView.as_view(), name="message-react"),
    path("messages/<uuid:pk>/pin/", views.MessagePinView.as_view(), name="message-pin"),
    path("messages/<uuid:pk>/star/", views.MessageStarView.as_view(), name="message-star"),
    path("messages/<uuid:pk>/forward/", views.MessageForwardView.as_view(), name="message-forward"),
]
