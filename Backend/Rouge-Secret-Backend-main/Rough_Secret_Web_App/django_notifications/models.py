from django.db import models
from django.utils import timezone

# Predefined types for notifications
NOTIFICATION_TYPES = (
    ('message', 'Message'),
    ('profile', 'Profile'),
    ('request', 'Request'),
    ('join_group', 'Join Group'),
    ('group_request', 'Group Request'),
    ('other', 'Other'),
    ('post', 'Post'),
    ('comment', 'Comment'),
    ('birthday', 'Birthday'),
    ('post_request', 'Post Request'),
    ('group_invite', 'Group Invite'),
    ('questionnaire', 'Questionnaire'),
)

class NotificationType(models.Model):

    type_name = models.CharField(max_length=30, unique=True)
    title = models.CharField(max_length=100, blank=True, null=True)
    message = models.CharField(max_length=255, blank=True, null=True)
    content = models.JSONField(blank=True, null=True)

    class Meta:
        verbose_name = "Notification Type"
        verbose_name_plural = "Notification Types"

    def __str__(self):
        return self.type_name


class AdminNotification(models.Model):

    sender = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name="admin_notifications")
    created_on = models.DateTimeField(default=timezone.now)

    class Meta:
        verbose_name = "Admin Notification"
        verbose_name_plural = "Admin Notifications"

    def __str__(self):
        return f"AdminNotification by {self.sender.get_full_name()} at {self.created_on}"


class Notification(models.Model):

    receiver = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name="notifications_received")
    sender = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, null=True, blank=True, default=None,
        related_name="notifications_sent")
    type = models.ForeignKey(NotificationType, on_delete=models.SET_NULL, null=True, blank=True, related_name="notifications")

    title = models.CharField(max_length=255, blank=True, null=True)
    message = models.TextField()
    action_required = models.BooleanField(default=False)
    content = models.JSONField(blank=True, null=True)
    is_read = models.BooleanField(default=False)
    created_on = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-created_on']
        verbose_name = "Notification"
        verbose_name_plural = "Notifications"

    def __str__(self):
        return f"To {self.receiver.get_full_name()}: {self.message[:30]}"


class AdminNotificationMapping(models.Model):

    admin_notification = models.ForeignKey(AdminNotification, on_delete=models.CASCADE, related_name="mappings")
    notification = models.ForeignKey(Notification, on_delete=models.CASCADE, related_name="admin_mappings")
    is_sent = models.BooleanField(default=False)

    class Meta:
        verbose_name = "Admin Notification Mapping"
        verbose_name_plural = "Admin Notification Mappings"
        unique_together = ('admin_notification', 'notification')

    def __str__(self):
        return f"AdminNotif {self.admin_notification_id} -> Notif {self.notification_id}"


# ========== NOTIFICATION PREFERENCES ==========

class NotificationPreference(models.Model):
    user = models.OneToOneField('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='notification_preferences')
    
    # General notification settings
    email_notifications = models.BooleanField(default=True)
    push_notifications = models.BooleanField(default=True)
    sms_notifications = models.BooleanField(default=False)
    in_app_notifications = models.BooleanField(default=True)
    
    # Type-specific preferences
    type_preferences = models.JSONField(default=dict)  # Store preferences for each notification type
    
    # Quiet hours
    quiet_hours_enabled = models.BooleanField(default=False)
    quiet_hours_start = models.TimeField(null=True, blank=True)
    quiet_hours_end = models.TimeField(null=True, blank=True)
    
    # Frequency settings
    digest_frequency = models.CharField(max_length=20, choices=[
        ('immediate', 'Immediate'),
        ('hourly', 'Hourly'),
        ('daily', 'Daily'),
        ('weekly', 'Weekly'),
    ], default='immediate')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Preferences for {self.user.username}"


# ========== NOTIFICATION DELIVERY ==========

class NotificationDelivery(models.Model):
    DELIVERY_STATUS = [
        ('pending', 'Pending'),
        ('sent', 'Sent'),
        ('delivered', 'Delivered'),
        ('failed', 'Failed'),
        ('bounced', 'Bounced'),
    ]
    
    DELIVERY_CHANNELS = [
        ('email', 'Email'),
        ('push', 'Push Notification'),
        ('sms', 'SMS'),
        ('in_app', 'In-App'),
    ]
    
    notification = models.ForeignKey(Notification, on_delete=models.CASCADE, related_name='deliveries')
    channel = models.CharField(max_length=20, choices=DELIVERY_CHANNELS)
    status = models.CharField(max_length=20, choices=DELIVERY_STATUS, default='pending')
    
    # Delivery details
    sent_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    failed_at = models.DateTimeField(null=True, blank=True)
    
    # Error tracking
    error_message = models.TextField(blank=True)
    retry_count = models.PositiveIntegerField(default=0)
    max_retries = models.PositiveIntegerField(default=3)
    
    # External service details
    external_id = models.CharField(max_length=255, blank=True)
    external_response = models.JSONField(default=dict)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ('notification', 'channel')
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.notification} via {self.channel} ({self.status})"


# ========== NOTIFICATION TEMPLATES ==========

class NotificationTemplate(models.Model):
    TEMPLATE_TYPES = [
        ('email', 'Email Template'),
        ('push', 'Push Notification Template'),
        ('sms', 'SMS Template'),
        ('in_app', 'In-App Template'),
    ]
    
    name = models.CharField(max_length=100)
    template_type = models.CharField(max_length=20, choices=TEMPLATE_TYPES)
    notification_type = models.ForeignKey(NotificationType, on_delete=models.CASCADE, related_name='templates')
    
    # Template content
    subject = models.CharField(max_length=255, blank=True)  # For email
    title = models.CharField(max_length=255, blank=True)  # For push/in-app
    body = models.TextField()
    
    # Template variables
    variables = models.JSONField(default=list)  # List of available variables
    
    # Settings
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)
    
    # Localization
    language = models.CharField(max_length=10, default='en')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ('template_type', 'notification_type', 'language')
        ordering = ['name']
    
    def __str__(self):
        return f"{self.name} ({self.template_type})"


# ========== NOTIFICATION CAMPAIGNS ==========

class NotificationCampaign(models.Model):
    CAMPAIGN_STATUS = [
        ('draft', 'Draft'),
        ('scheduled', 'Scheduled'),
        ('active', 'Active'),
        ('paused', 'Paused'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=CAMPAIGN_STATUS, default='draft')
    
    # Campaign details
    template = models.ForeignKey(NotificationTemplate, on_delete=models.CASCADE, related_name='campaigns')
    target_audience = models.JSONField(default=dict)  # Criteria for target users
    
    # Scheduling
    scheduled_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    # Statistics
    total_recipients = models.PositiveIntegerField(default=0)
    sent_count = models.PositiveIntegerField(default=0)
    delivered_count = models.PositiveIntegerField(default=0)
    failed_count = models.PositiveIntegerField(default=0)
    
    # Settings
    is_test_mode = models.BooleanField(default=False)
    created_by = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='campaigns_created')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.name} ({self.status})"


# ========== NOTIFICATION SCHEDULES ==========

class NotificationSchedule(models.Model):
    SCHEDULE_TYPES = [
        ('one_time', 'One Time'),
        ('recurring', 'Recurring'),
        ('interval', 'Interval'),
    ]
    
    name = models.CharField(max_length=255)
    schedule_type = models.CharField(max_length=20, choices=SCHEDULE_TYPES)
    is_active = models.BooleanField(default=True)
    
    # Timing details
    start_date = models.DateTimeField()
    end_date = models.DateTimeField(null=True, blank=True)
    
    # Recurring settings
    frequency = models.CharField(max_length=20, choices=[
        ('daily', 'Daily'),
        ('weekly', 'Weekly'),
        ('monthly', 'Monthly'),
        ('yearly', 'Yearly'),
    ], blank=True)
    
    # Interval settings (for interval type)
    interval_minutes = models.PositiveIntegerField(null=True, blank=True)
    
    # Weekday settings (for weekly)
    weekdays = models.JSONField(default=list, blank=True)  # [0,1,2,3,4,5,6] for Monday-Sunday
    
    # Month day settings (for monthly)
    month_day = models.PositiveIntegerField(null=True, blank=True)
    
    # Related objects
    campaign = models.ForeignKey(NotificationCampaign, on_delete=models.CASCADE, related_name='schedules', null=True, blank=True)
    template = models.ForeignKey(NotificationTemplate, on_delete=models.CASCADE, related_name='schedules', null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.name} ({self.schedule_type})"


# ========== NOTIFICATION STATISTICS ==========

class NotificationStats(models.Model):
    STATS_TYPES = [
        ('daily', 'Daily'),
        ('weekly', 'Weekly'),
        ('monthly', 'Monthly'),
    ]
    
    stats_type = models.CharField(max_length=20, choices=STATS_TYPES)
    date = models.DateField()
    
    # Counts
    total_notifications = models.PositiveIntegerField(default=0)
    sent_notifications = models.PositiveIntegerField(default=0)
    delivered_notifications = models.PositiveIntegerField(default=0)
    failed_notifications = models.PositiveIntegerField(default=0)
    
    # Channel breakdown
    email_sent = models.PositiveIntegerField(default=0)
    push_sent = models.PositiveIntegerField(default=0)
    sms_sent = models.PositiveIntegerField(default=0)
    in_app_sent = models.PositiveIntegerField(default=0)
    
    # Type breakdown
    type_breakdown = models.JSONField(default=dict)  # Store counts by notification type
    
    # Performance metrics
    delivery_rate = models.FloatField(default=0.0)
    open_rate = models.FloatField(default=0.0)
    click_rate = models.FloatField(default=0.0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ('stats_type', 'date')
        ordering = ['-date']
    
    def __str__(self):
        return f"{self.stats_type} stats for {self.date}"
