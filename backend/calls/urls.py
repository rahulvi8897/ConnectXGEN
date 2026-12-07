from django.urls import path

from calls import views

app_name = "calls"

urlpatterns = [
    path("", views.CallLogListView.as_view(), name="list"),
]
