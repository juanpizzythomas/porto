from django.db import models
from django.utils import timezone
from .utils import user_stream_recordings_path


class StreamSession(models.Model):

    STREAM_ACCESS_CHOICES = [ ('public', 'Public'), ('fans', 'Fans Only')]

    streamer = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='live_streams')
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    access_type = models.CharField(max_length=10, choices=STREAM_ACCESS_CHOICES, default='public')
    is_live = models.BooleanField(default=True)
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    saved_video = models.FileField(upload_to=user_stream_recordings_path, null=True, blank=True)
    
    # Enhanced analytics
    peak_viewers = models.PositiveIntegerField(default=0)
    total_viewers = models.PositiveIntegerField(default=0)
    total_duration = models.PositiveIntegerField(default=0)  # in seconds
    
    # Earnings tracking
    total_earnings = models.PositiveIntegerField(default=0)  # in coins
    total_gifts_received = models.PositiveIntegerField(default=0)
    
    # Stream quality
    stream_quality = models.CharField(max_length=20, default='720p')
    is_recorded = models.BooleanField(default=False)
    
    # Content filtering
    content_rating = models.CharField(max_length=10, choices=[
        ('general', 'General'),
        ('teen', 'Teen'),
        ('mature', 'Mature'),
        ('nsfw', 'NSFW'),
    ], default='general')
    requires_age_verification = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.streamer.username} - {self.title} ({self.access_type})"

class StreamMessage(models.Model):

    stream = models.ForeignKey(StreamSession, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE)
    message = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)
    
    # Message analytics
    is_paid_message = models.BooleanField(default=False)
    coins_spent = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"{self.sender.username}: {self.message[:30]}"

class StreamReaction(models.Model):

    REACTION_CHOICES = [('like', 'Like'), ('dislike', 'Dislike')]

    stream = models.ForeignKey(StreamSession, on_delete=models.CASCADE, related_name='reactions')
    user = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE)
    reaction = models.CharField(max_length=10, choices=REACTION_CHOICES)
    reacted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('stream', 'user')

    def __str__(self):
        return f"{self.user.username} {self.reaction}d"

class StreamGift(models.Model):

    stream = models.ForeignKey(StreamSession, on_delete=models.CASCADE, related_name='gifts')
    sender = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE)
    amount = models.PositiveIntegerField()
    sent_at = models.DateTimeField(auto_now_add=True)
    
    # Gift details
    gift_type = models.CharField(max_length=50, blank=True)
    message = models.TextField(blank=True)
    
    # Transaction tracking
    transaction_id = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return f"{self.sender.username} sent {self.amount} coins"

class FanRelation(models.Model):

    streamer = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='my_fans')
    fan = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='following_streamers')
    followed_at = models.DateTimeField(auto_now_add=True)
    
    # Fan level
    fan_level = models.PositiveIntegerField(default=1)  # Bronze, Silver, Gold, etc.
    total_support = models.PositiveIntegerField(default=0)  # Total coins spent

    class Meta:
        unique_together = ('streamer', 'fan')

    def __str__(self):
        return f"{self.fan.username} is a fan of {self.streamer.username}"

class StreamWatchSession(models.Model):

    user = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE)
    stream = models.ForeignKey(StreamSession, on_delete=models.CASCADE)
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    coins_deducted = models.PositiveIntegerField(default=0)
    
    # Watch session details
    watch_duration = models.PositiveIntegerField(default=0)  # in seconds
    quality_watched = models.CharField(max_length=20, blank=True)
    
    # Engagement metrics
    messages_sent = models.PositiveIntegerField(default=0)
    reactions_sent = models.PositiveIntegerField(default=0)
    gifts_sent = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"{self.user.username} watched {self.stream.title}"

# ========== STREAMER ANALYTICS & EARNINGS ==========

class StreamerAnalytics(models.Model):
    streamer = models.OneToOneField('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='streamer_analytics')
    
    # Overall stats
    total_streams = models.PositiveIntegerField(default=0)
    total_stream_time = models.PositiveIntegerField(default=0)  # in seconds
    total_viewers = models.PositiveIntegerField(default=0)
    total_fans = models.PositiveIntegerField(default=0)
    
    # Earnings
    total_earnings = models.PositiveIntegerField(default=0)  # in coins
    monthly_earnings = models.PositiveIntegerField(default=0)
    weekly_earnings = models.PositiveIntegerField(default=0)
    
    # Engagement
    total_gifts_received = models.PositiveIntegerField(default=0)
    total_messages_received = models.PositiveIntegerField(default=0)
    total_reactions_received = models.PositiveIntegerField(default=0)
    
    # Performance metrics
    average_viewers_per_stream = models.FloatField(default=0.0)
    average_stream_duration = models.FloatField(default=0.0)  # in minutes
    engagement_rate = models.FloatField(default=0.0)  # percentage
    
    last_updated = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.streamer.username} Analytics"

class StreamerEarnings(models.Model):
    EARNING_TYPES = [
        ('gifts', 'Gifts'),
        ('paid_messages', 'Paid Messages'),
        ('subscriptions', 'Subscriptions'),
        ('tips', 'Tips'),
        ('bonus', 'Bonus'),
    ]
    
    streamer = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='earnings')
    stream = models.ForeignKey(StreamSession, on_delete=models.CASCADE, null=True, blank=True)
    
    earning_type = models.CharField(max_length=20, choices=EARNING_TYPES)
    coins_amount = models.PositiveIntegerField()
    usd_value = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    
    # Related transaction
    transaction = models.ForeignKey('django_rest_authentication.CoinTransaction', on_delete=models.SET_NULL, null=True, blank=True)
    
    # Payout status
    is_paid_out = models.BooleanField(default=False)
    paid_out_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.streamer.username} - {self.earning_type} - {self.coins_amount} coins"

class StreamerPayout(models.Model):
    PAYOUT_STATUS = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]
    
    streamer = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='payouts')
    
    # Payout details
    coins_amount = models.PositiveIntegerField()
    usd_amount = models.DecimalField(max_digits=10, decimal_places=2)
    payout_method = models.CharField(max_length=50)  # PayPal, bank transfer, etc.
    
    # Status
    status = models.CharField(max_length=20, choices=PAYOUT_STATUS, default='pending')
    requested_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    
    # Transaction details
    transaction_id = models.CharField(max_length=255, blank=True)
    payout_reference = models.CharField(max_length=255, blank=True)
    
    # Included earnings
    included_earnings = models.ManyToManyField(StreamerEarnings, related_name='payouts')
    
    def __str__(self):
        return f"{self.streamer.username} - ${self.usd_amount} ({self.status})"

# ========== STREAM MODERATION ==========

class StreamModeration(models.Model):
    MODERATION_ACTIONS = [
        ('warning', 'Warning'),
        ('timeout', 'Timeout'),
        ('ban', 'Ban'),
        ('mute', 'Mute'),
    ]
    
    stream = models.ForeignKey(StreamSession, on_delete=models.CASCADE, related_name='moderations')
    moderator = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='moderations_given')
    target_user = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='moderations_received')
    
    action = models.CharField(max_length=20, choices=MODERATION_ACTIONS)
    reason = models.TextField()
    duration_minutes = models.PositiveIntegerField(null=True, blank=True)  # for timeouts
    
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    
    is_active = models.BooleanField(default=True)
    
    def __str__(self):
        return f"{self.moderator.username} {self.action} {self.target_user.username}"

class StreamReport(models.Model):
    REPORT_TYPES = [
        ('inappropriate_content', 'Inappropriate Content'),
        ('harassment', 'Harassment'),
        ('spam', 'Spam'),
        ('fake_stream', 'Fake Stream'),
        ('other', 'Other'),
    ]
    
    stream = models.ForeignKey(StreamSession, on_delete=models.CASCADE, related_name='reports')
    reporter = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='stream_reports_made')
    
    report_type = models.CharField(max_length=30, choices=REPORT_TYPES)
    description = models.TextField()
    
    # Status
    is_resolved = models.BooleanField(default=False)
    resolved_by = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.SET_NULL, null=True, blank=True, related_name='reports_resolved')
    resolution_notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    
    def __str__(self):
        return f"Report on {self.stream.title} by {self.reporter.username}"