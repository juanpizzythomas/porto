from django.urls import path
from .views import (
    SwipeView, MatchListView, DatingPreferencesView, UserLocationView,
    UserDiscoveryView, BoostView, DatingAnalyticsView, RewindView, SuperLikeStatusView
)

urlpatterns = [
    path('swipe/', SwipeView.as_view(), name='swipe'),
    path('matches/', MatchListView.as_view(), name='matches'),
    path('preferences/', DatingPreferencesView.as_view(), name='dating-preferences'),
    path('location/', UserLocationView.as_view(), name='user-location'),
    path('discovery/', UserDiscoveryView.as_view(), name='user-discovery'),
    path('boost/', BoostView.as_view(), name='boost'),
    path('analytics/', DatingAnalyticsView.as_view(), name='dating-analytics'),
    path('rewind/', RewindView.as_view(), name='rewind'),
    path('super-like-status/', SuperLikeStatusView.as_view(), name='super-like-status'),
] 