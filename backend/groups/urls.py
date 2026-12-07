from django.urls import path

from groups import views

app_name = "groups"

urlpatterns = [
    path("", views.GroupListCreateView.as_view(), name="list-create"),
    path("<uuid:pk>/", views.GroupDetailView.as_view(), name="detail"),
    path("<uuid:pk>/avatar/", views.GroupAvatarUploadView.as_view(), name="avatar"),
    path("<uuid:pk>/members/", views.GroupAddMembersView.as_view(), name="add-members"),
    path("<uuid:pk>/members/<int:user_id>/remove/", views.GroupRemoveMemberView.as_view(), name="remove-member"),
    path("<uuid:pk>/members/<int:user_id>/admin/", views.GroupSetAdminView.as_view(), name="set-admin"),
    path("<uuid:pk>/leave/", views.GroupLeaveView.as_view(), name="leave"),
]
