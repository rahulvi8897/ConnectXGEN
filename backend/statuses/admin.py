from django.contrib import admin

from statuses.models import StatusUpdate, StatusView


@admin.register(StatusUpdate)
class StatusUpdateAdmin(admin.ModelAdmin):
    list_display = ("user", "status_type", "created_at", "expires_at")
    list_filter = ("status_type",)
    search_fields = ("user__username", "text")


@admin.register(StatusView)
class StatusViewAdmin(admin.ModelAdmin):
    list_display = ("status_update", "viewer", "created_at")
