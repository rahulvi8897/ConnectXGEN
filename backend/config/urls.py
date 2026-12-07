"""
URL configuration for ConnectXGEN.
"""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.contrib.staticfiles.urls import staticfiles_urlpatterns
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("authentication.urls")),
    path("api/admin/", include("users.admin_urls")),
    path("api/users/", include("users.urls")),
    path("api/chat/", include("chat.urls")),
    path("api/groups/", include("groups.urls")),
    path("api/contacts/", include("contacts.urls")),
    path("api/notifications/", include("notifications.urls")),
    path("api/status/", include("statuses.urls")),
    path("api/calls/", include("calls.urls")),
]

if settings.DEBUG:
    # Daphne (unlike `manage.py runserver`) doesn't auto-serve static/media files,
    # so wire them up explicitly for local dev.
    urlpatterns += staticfiles_urlpatterns()
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
