from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from users.models import AuditLog, LoginActivity, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = [
        "username",
        "email",
        "role",
        "phone_number",
        "is_online",
        "is_suspended",
        "last_seen",
        "last_login_ip",
    ]
    list_filter = ["role", "is_suspended", "is_staff", "is_superuser", "is_online"]
    search_fields = ["username", "email", "phone_number", "last_login_ip"]
    fieldsets = BaseUserAdmin.fieldsets + (
        (
            "ConnectXGEN Profile",
            {
                "fields": (
                    "phone_number",
                    "avatar",
                    "about",
                    "is_online",
                    "last_seen",
                    "role",
                    "is_suspended",
                    "last_login_ip",
                    "last_active_at",
                )
            },
        ),
    )


@admin.register(LoginActivity)
class LoginActivityAdmin(admin.ModelAdmin):
    list_display = ["username", "action", "success", "ip_address", "created_at"]
    list_filter = ["action", "success"]
    search_fields = ["username", "ip_address"]
    readonly_fields = ["created_at"]


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ["action", "actor", "target_type", "target_id", "method", "status_code", "created_at"]
    list_filter = ["action", "method", "status_code"]
    search_fields = ["action", "path", "target_id", "actor__username"]
    readonly_fields = ["created_at"]
