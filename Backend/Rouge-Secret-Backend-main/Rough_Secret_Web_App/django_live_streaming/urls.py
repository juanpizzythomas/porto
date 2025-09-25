from django.urls import path
from .views import *

app_name = "django_live_streaming"

urlpatterns = [
    # ========== STREAM SESSION URLs ==========
    path("streams/", LiveStreamsView.as_view(), name="streams"),
    path("streams/create/", StreamSessionCreateView.as_view(), name="stream_create"),
    path("streams/<int:pk>/", StreamSessionDetailView.as_view(), name="stream_detail"),
    path("streams/search/", StreamSearchView.as_view(), name="stream_search"),
    
    # ========== STREAM INTERACTION URLs ==========
    path("streams/message/", StreamMessageView.as_view(), name="stream_message"),
    path("streams/reaction/", StreamReactionView.as_view(), name="stream_reaction"),
    path("streams/gift/", StreamGiftView.as_view(), name="stream_gift"),
    
    # ========== STREAM WATCHING URLs ==========
    path("streams/watch/", StreamWatchView.as_view(), name="stream_watch"),
    path("streams/stop-watching/", StreamStopWatchingView.as_view(), name="stream_stop_watching"),
    
    # ========== FAN RELATIONSHIP URLs ==========
    path("follow-streamer/", FollowStreamerView.as_view(), name="follow_streamer"),
    path("unfollow-streamer/", UnfollowStreamerView.as_view(), name="unfollow_streamer"),
    path("streamer-fans/", StreamerFansView.as_view(), name="streamer_fans"),
    path("streamer-fans/<int:streamer_id>/", StreamerFansView.as_view(), name="streamer_fans_detail"),
    
    # ========== STREAMER ANALYTICS URLs ==========
    path("streamer/dashboard/", StreamerDashboardView.as_view(), name="streamer_dashboard"),
    path("streamer/earnings/", StreamerEarningsView.as_view(), name="streamer_earnings"),
    
    # ========== STREAMER PAYOUT URLs ==========
    path("streamer/payouts/create/", StreamerPayoutCreateView.as_view(), name="streamer_payout_create"),
    path("streamer/payouts/", StreamerPayoutListView.as_view(), name="streamer_payouts"),
    
    # ========== STREAM MODERATION URLs ==========
    path("streams/moderate/", StreamModerationView.as_view(), name="stream_moderation"),
    path("streams/report/", StreamReportView.as_view(), name="stream_report"),
    
    # ========== ADMIN STREAM MODERATION URLs ==========
    path("admin/stream-reports/", AdminStreamReportsView.as_view(), name="admin_stream_reports"),
    path("admin/stream-reports/<int:pk>/resolve/", AdminResolveReportView.as_view(), name="admin_resolve_report"),
    
    # ========== STREAM STATISTICS URLs ==========
    path("streamer/stats/", StreamStatsView.as_view(), name="stream_stats"),
]