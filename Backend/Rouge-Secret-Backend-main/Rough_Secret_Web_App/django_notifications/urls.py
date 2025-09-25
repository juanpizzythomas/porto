from django.urls import path
from .views import *

app_name = "django_notifications"

urlpatterns = [
    # ========== NOTIFICATION URLs ==========
    path("notifications/", NotificationListView.as_view(), name="notifications"),
    path("notifications/<int:pk>/", NotificationDetailView.as_view(), name="notification_detail"),
    path("notifications/mark-read/", NotificationMarkReadView.as_view(), name="notification_mark_read"),
    path("notifications/<int:pk>/delete/", NotificationDeleteView.as_view(), name="notification_delete"),
    path("notifications/unread-count/", NotificationUnreadCountView.as_view(), name="notification_unread_count"),
    
    # ========== NOTIFICATION PREFERENCES URLs ==========
    path("preferences/", NotificationPreferenceView.as_view(), name="preferences"),
    path("preferences/types/", NotificationTypePreferenceView.as_view(), name="type_preferences"),
    
    # ========== NOTIFICATION DELIVERY URLs ==========
    path("delivery-status/", NotificationDeliveryStatusView.as_view(), name="delivery_status"),
    path("retry/", NotificationRetryView.as_view(), name="notification_retry"),
    
    # ========== NOTIFICATION TEMPLATE URLs ==========
    path("admin/templates/", NotificationTemplateListView.as_view(), name="admin_templates"),
    path("admin/templates/create/", NotificationTemplateCreateView.as_view(), name="admin_template_create"),
    path("admin/templates/<int:pk>/update/", NotificationTemplateUpdateView.as_view(), name="admin_template_update"),
    
    # ========== NOTIFICATION CAMPAIGN URLs ==========
    path("admin/campaigns/", NotificationCampaignListView.as_view(), name="admin_campaigns"),
    path("admin/campaigns/create/", NotificationCampaignCreateView.as_view(), name="admin_campaign_create"),
    path("admin/campaigns/<int:pk>/", NotificationCampaignDetailView.as_view(), name="admin_campaign_detail"),
    path("admin/campaigns/send/", NotificationCampaignSendView.as_view(), name="admin_campaign_send"),
    
    # ========== NOTIFICATION SCHEDULE URLs ==========
    path("admin/schedules/", NotificationScheduleListView.as_view(), name="admin_schedules"),
    path("admin/schedules/create/", NotificationScheduleCreateView.as_view(), name="admin_schedule_create"),
    path("admin/schedules/<int:pk>/update/", NotificationScheduleUpdateView.as_view(), name="admin_schedule_update"),
    
    # ========== NOTIFICATION STATISTICS URLs ==========
    path("admin/stats/", NotificationStatsView.as_view(), name="admin_stats"),
    
    # ========== USER NOTIFICATION SETTINGS URLs ==========
    path("user/settings/", UserNotificationSettingsView.as_view(), name="user_settings"),
]