from django.conf import settings
from django.db.models import Count, Q
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from calls.models import CallLog
from chat.models import Conversation, Message
from common.permissions import IsAdminRole
from contacts.models import Contact
from groups.models import Group
from notifications.models import Notification
from statuses.models import StatusUpdate
from users.admin_serializers import (
    AdminUserSerializer,
    AdminUserUpdateSerializer,
    AuditLogSerializer,
    LoginActivitySerializer,
)
from users.models import AuditLog, LoginActivity, User


class AdminOverviewView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        active_since = timezone.now() - timezone.timedelta(minutes=5)
        role_counts = {
            row["role"]: row["count"]
            for row in User.objects.values("role").annotate(count=Count("id"))
        }
        return Response(
            {
                "users": {
                    "total": User.objects.count(),
                    "online": User.objects.filter(is_online=True).count(),
                    "active_recently": User.objects.filter(last_active_at__gte=active_since).count(),
                    "suspended": User.objects.filter(is_suspended=True).count(),
                    "by_role": role_counts,
                },
                "chats": {
                    "conversations": Conversation.objects.count(),
                    "direct": Conversation.objects.filter(conversation_type=Conversation.DIRECT).count(),
                    "groups": Conversation.objects.filter(conversation_type=Conversation.GROUP).count(),
                    "messages": Message.objects.count(),
                },
                "engagement": {
                    "status_updates": StatusUpdate.objects.count(),
                    "calls": CallLog.objects.count(),
                    "contacts": Contact.objects.count(),
                    "notifications": Notification.objects.count(),
                    "groups": Group.objects.count(),
                },
                "security": {
                    "login_success_today": LoginActivity.objects.filter(
                        action=LoginActivity.ACTION_LOGIN,
                        success=True,
                        created_at__date=timezone.localdate(),
                    ).count(),
                    "login_failed_today": LoginActivity.objects.filter(
                        action=LoginActivity.ACTION_LOGIN,
                        success=False,
                        created_at__date=timezone.localdate(),
                    ).count(),
                    "audit_events_today": AuditLog.objects.filter(
                        created_at__date=timezone.localdate()
                    ).count(),
                },
            }
        )


class AdminUserListView(generics.ListAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = AdminUserSerializer

    def get_queryset(self):
        qs = User.objects.all().order_by("-date_joined")
        search = self.request.query_params.get("q", "").strip()
        role = self.request.query_params.get("role", "").strip()
        status_filter = self.request.query_params.get("status", "").strip()
        if search:
            qs = qs.filter(
                Q(username__icontains=search)
                | Q(email__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(phone_number__icontains=search)
            )
        if role:
            qs = qs.filter(role=role)
        if status_filter == "suspended":
            qs = qs.filter(is_suspended=True)
        elif status_filter == "active":
            qs = qs.filter(is_suspended=False, is_active=True)
        return qs


class AdminUserUpdateView(APIView):
    permission_classes = [IsAdminRole]

    def patch(self, request, user_id):
        target = get_object_or_404(User, pk=user_id)
        if target.pk == request.user.pk and request.data.get("is_suspended"):
            return Response({"detail": "You cannot suspend your own account."}, status=status.HTTP_400_BAD_REQUEST)
        if target.role == User.ROLE_OWNER and not request.user.is_superuser:
            return Response(
                {"detail": "Only a superuser can modify an owner account."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = AdminUserUpdateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        changes = serializer.validated_data
        for field, value in changes.items():
            setattr(target, field, value)
        if changes:
            target.save(update_fields=list(changes.keys()))

        AuditLog.objects.create(
            actor=request.user,
            action="admin.user.updated",
            target_type="user",
            target_id=str(target.pk),
            method=request.method,
            path=request.path,
            status_code=200,
            ip_address=request.META.get("REMOTE_ADDR"),
            metadata={"changes": {k: v for k, v in changes.items()}},
        )
        return Response(AdminUserSerializer(target).data)


class AdminLoginActivityView(generics.ListAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = LoginActivitySerializer

    def get_queryset(self):
        qs = LoginActivity.objects.select_related("user").order_by("-created_at")
        search = self.request.query_params.get("q", "").strip()
        success = self.request.query_params.get("success", "").strip()
        action = self.request.query_params.get("action", "").strip()
        if search:
            qs = qs.filter(Q(username__icontains=search) | Q(ip_address__icontains=search))
        if success in ("true", "false"):
            qs = qs.filter(success=success == "true")
        if action:
            qs = qs.filter(action=action)
        return qs


class AdminAuditLogView(generics.ListAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = AuditLogSerializer

    def get_queryset(self):
        qs = AuditLog.objects.select_related("actor").order_by("-created_at")
        search = self.request.query_params.get("q", "").strip()
        action = self.request.query_params.get("action", "").strip()
        if search:
            qs = qs.filter(
                Q(action__icontains=search)
                | Q(path__icontains=search)
                | Q(actor__username__icontains=search)
                | Q(target_id__icontains=search)
            )
        if action:
            qs = qs.filter(action__icontains=action)
        return qs


class MyLoginActivityView(generics.ListAPIView):
    serializer_class = LoginActivitySerializer

    def get_queryset(self):
        return LoginActivity.objects.filter(user=self.request.user).select_related("user").order_by("-created_at")


class ProjectReportDownloadView(APIView):
    """Serve the generated whole-project PDF report."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        report_path = settings.BASE_DIR.parent / "docs" / "ConnectXGEN_Project_Report.pdf"
        if not report_path.exists():
            raise Http404("Project report has not been generated yet.")
        return FileResponse(open(report_path, "rb"), as_attachment=True, filename=report_path.name)
