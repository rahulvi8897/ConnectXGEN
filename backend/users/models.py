from django.contrib.auth.models import AbstractUser
from django.db import models


def avatar_upload_path(instance, filename):
    return f"avatars/{instance.pk}/{filename}"


class User(AbstractUser):
    """Custom user model extending Django's AbstractUser with chat-app specific fields."""

    ROLE_OWNER = "owner"
    ROLE_ADMIN = "admin"
    ROLE_MODERATOR = "moderator"
    ROLE_MEMBER = "member"
    ROLE_CHOICES = [
        (ROLE_OWNER, "Owner"),
        (ROLE_ADMIN, "Admin"),
        (ROLE_MODERATOR, "Moderator"),
        (ROLE_MEMBER, "Member"),
    ]

    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=20, unique=True, null=True, blank=True)
    avatar = models.ImageField(upload_to=avatar_upload_path, null=True, blank=True)
    about = models.CharField(max_length=200, blank=True, default="Hey there! I am using ConnectXGEN.")
    is_online = models.BooleanField(default=False)
    last_seen = models.DateTimeField(null=True, blank=True)

    # Role-based access control (RBAC) and account tracking
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default=ROLE_MEMBER)
    is_suspended = models.BooleanField(default=False)
    last_login_ip = models.GenericIPAddressField(null=True, blank=True)
    last_active_at = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = ["email"]

    class Meta:
        indexes = [
            models.Index(fields=["email"]),
            models.Index(fields=["phone_number"]),
            models.Index(fields=["role", "is_suspended"]),
        ]

    @property
    def is_admin_role(self):
        return self.is_superuser or self.is_staff or self.role in (self.ROLE_OWNER, self.ROLE_ADMIN)

    @property
    def can_moderate(self):
        return self.is_admin_role or self.role == self.ROLE_MODERATOR

    def __str__(self):
        return self.username


class LoginActivity(models.Model):
    """Audit trail for every login/logout attempt (successful or failed)."""

    ACTION_LOGIN = "login"
    ACTION_LOGOUT = "logout"
    ACTION_CHOICES = [(ACTION_LOGIN, "Login"), (ACTION_LOGOUT, "Logout")]

    user = models.ForeignKey(
        "users.User", related_name="login_activities", on_delete=models.SET_NULL, null=True, blank=True
    )
    username = models.CharField(max_length=150, blank=True)
    action = models.CharField(max_length=10, choices=ACTION_CHOICES, default=ACTION_LOGIN)
    success = models.BooleanField(default=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "created_at"]),
            models.Index(fields=["created_at"]),
        ]

    def __str__(self):
        return f"{self.action} {self.username or self.user_id} ({'ok' if self.success else 'failed'})"


class AuditLog(models.Model):
    """General-purpose activity log for tracked mutations performed inside the app."""

    actor = models.ForeignKey(
        "users.User", related_name="audit_logs", on_delete=models.SET_NULL, null=True, blank=True
    )
    action = models.CharField(max_length=100)
    target_type = models.CharField(max_length=60, blank=True)
    target_id = models.CharField(max_length=60, blank=True)
    method = models.CharField(max_length=10, blank=True)
    path = models.CharField(max_length=255, blank=True)
    status_code = models.PositiveSmallIntegerField(null=True, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["actor", "created_at"]),
            models.Index(fields=["action", "created_at"]),
        ]

    def __str__(self):
        return f"{self.action} by {self.actor_id} at {self.created_at}"
