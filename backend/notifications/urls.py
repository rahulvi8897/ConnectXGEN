from django.urls import path

from notifications import views

app_name = "notifications"

urlpatterns = [
    path("", views.NotificationListView.as_view(), name="list"),
    path("unread-count/", views.UnreadNotificationCountView.as_view(), name="unread-count"),
    path("read-all/", views.NotificationMarkAllReadView.as_view(), name="read-all"),
    path("<uuid:pk>/read/", views.NotificationMarkReadView.as_view(), name="read"),
]
