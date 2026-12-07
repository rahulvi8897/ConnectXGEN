from django.urls import path

from statuses import views

app_name = "statuses"

urlpatterns = [
    path("", views.StatusFeedView.as_view(), name="feed"),
    path("<uuid:pk>/", views.StatusDetailView.as_view(), name="detail"),
    path("<uuid:pk>/view/", views.StatusViewView.as_view(), name="view"),
    path("<uuid:pk>/viewers/", views.StatusViewersView.as_view(), name="viewers"),
]
