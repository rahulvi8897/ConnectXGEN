from django.db.models import Q
from rest_framework import generics

from calls.models import CallLog
from calls.serializers import CallLogSerializer


class CallLogListView(generics.ListAPIView):
    serializer_class = CallLogSerializer

    def get_queryset(self):
        user = self.request.user
        qs = CallLog.objects.filter(Q(caller=user) | Q(callee=user)).select_related("caller", "callee", "group")
        call_filter = self.request.query_params.get("filter")
        if call_filter == "missed":
            qs = qs.filter(Q(callee=user) & Q(status__in=[CallLog.MISSED, CallLog.REJECTED]))
        return qs
