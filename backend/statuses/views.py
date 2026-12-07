from django.shortcuts import get_object_or_404
from rest_framework import generics, status as http_status
from rest_framework.response import Response
from rest_framework.views import APIView

from statuses.models import StatusUpdate
from statuses.serializers import StatusCreateSerializer, StatusUpdateSerializer, StatusViewerSerializer
from statuses.services import StatusService


class StatusFeedView(generics.ListCreateAPIView):
    def get_queryset(self):
        return StatusService.feed_for(self.request.user)

    def get_serializer_class(self):
        return StatusCreateSerializer if self.request.method == "POST" else StatusUpdateSerializer

    def create(self, request, *args, **kwargs):
        serializer = StatusCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        status_update = StatusService.create(request.user, **serializer.validated_data)
        output = StatusUpdateSerializer(status_update, context={"request": request})
        return Response(output.data, status=http_status.HTTP_201_CREATED)


class StatusDetailView(generics.DestroyAPIView):
    def get_queryset(self):
        return StatusUpdate.objects.filter(user=self.request.user)


class StatusViewView(APIView):
    def post(self, request, pk):
        status_update = StatusService.mark_viewed(request.user, pk)
        serializer = StatusUpdateSerializer(status_update, context={"request": request})
        return Response(serializer.data)


class StatusViewersView(generics.ListAPIView):
    serializer_class = StatusViewerSerializer

    def get_queryset(self):
        status_update = get_object_or_404(StatusUpdate, pk=self.kwargs["pk"], user=self.request.user)
        return status_update.views.select_related("viewer")
