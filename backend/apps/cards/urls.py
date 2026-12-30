from django.urls import path
from .views import CardCreateView, CardDetailView, CardViewCountView

urlpatterns = [
    path("", CardCreateView.as_view(), name="card-create"),
    path("<str:slug>/", CardDetailView.as_view(), name="card-detail"),
    path("<str:slug>/view/", CardViewCountView.as_view(), name="card-view"),
]