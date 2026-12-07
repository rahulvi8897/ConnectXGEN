from django.urls import path

from contacts import views

app_name = "contacts"

urlpatterns = [
    path("", views.ContactListCreateView.as_view(), name="list-create"),
    path("<uuid:pk>/", views.ContactDetailView.as_view(), name="detail"),
    path("<uuid:pk>/favorite/", views.ToggleFavoriteView.as_view(), name="toggle-favorite"),
    path("blocked/", views.BlockedUserListView.as_view(), name="blocked-list"),
    path("block/", views.BlockUserView.as_view(), name="block"),
    path("unblock/<int:user_id>/", views.UnblockUserView.as_view(), name="unblock"),
]
