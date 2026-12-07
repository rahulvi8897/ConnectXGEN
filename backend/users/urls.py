from django.urls import path

from users import views

app_name = "users"

urlpatterns = [
    path("me/", views.ProfileView.as_view(), name="profile"),
    path("me/avatar/", views.AvatarUploadView.as_view(), name="avatar-upload"),
    path("me/change-password/", views.ChangePasswordView.as_view(), name="change-password"),
    path("me/login-activity/", views.MyLoginActivityView.as_view(), name="login-activity"),
    path("search/", views.UserSearchView.as_view(), name="search"),
]
