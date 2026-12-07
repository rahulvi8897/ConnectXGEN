from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from notifications.models import Notification
from notifications.serializers import NotificationSerializer
from notifications.services import NotificationService


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user)


class NotificationMarkReadView(APIView):
    def post(self, request, pk):
        success = NotificationService.mark_read(request.user, pk)
        return Response({"success": success})


class NotificationMarkAllReadView(APIView):
    def post(self, request):
        count = NotificationService.mark_all_read(request.user)
        return Response({"success": True, "updated": count})


class UnreadNotificationCountView(APIView):
    def get(self, request):
        return Response({"unread_count": NotificationService.unread_count(request.user)})
