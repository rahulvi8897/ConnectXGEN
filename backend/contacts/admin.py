from django.contrib import admin

from contacts.models import BlockedUser, Contact


@admin.register(Contact)
class ContactAdmin(admin.ModelAdmin):
    list_display = ["user", "contact_user", "is_favorite", "created_at"]
    search_fields = ["user__username", "contact_user__username"]


@admin.register(BlockedUser)
class BlockedUserAdmin(admin.ModelAdmin):
    list_display = ["user", "blocked_user", "created_at"]
    search_fields = ["user__username", "blocked_user__username"]
