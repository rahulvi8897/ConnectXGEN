from django.urls import path

from users import admin_views

app_name = "admin_api"

urlpatterns = [
    path("overview/", admin_views.AdminOverviewView.as_view(), name="overview"),
    path("users/", admin_views.AdminUserListView.as_view(), name="user-list"),
    path("users/<int:user_id>/", admin_views.AdminUserUpdateView.as_view(), name="user-update"),
    path("login-activity/", admin_views.AdminLoginActivityView.as_view(), name="login-activity"),
    path("audit-logs/", admin_views.AdminAuditLogView.as_view(), name="audit-logs"),
    path("reports/project.pdf", admin_views.ProjectReportDownloadView.as_view(), name="project-report"),
]
