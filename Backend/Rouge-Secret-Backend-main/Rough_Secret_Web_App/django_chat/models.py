from django.db import models
from django.utils import timezone
from .utils import save_file, chat_file_upload_path, group_image_upload_path


# Group Type
GROUP_TYPES = (
    ('public', 'Public'),
    ('private', 'Private'),
    ('chat', 'Chat')
)

# ========== GROUP MODELS ==========

class GroupDetail(models.Model):

    name = models.CharField(max_length=255)
    created_by = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.SET_NULL, null=True, related_name='created_groups')
    type = models.CharField(max_length=10, choices=GROUP_TYPES, default='private')
    group_image = models.FileField(upload_to=group_image_upload_path, null=True, blank=True)
    about = models.TextField(blank=True, null=True, help_text="Group description")
    cover_photo = models.FileField(upload_to=group_image_upload_path, null=True, blank=True, help_text="Group cover photo")

    is_active = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'group_detail'

    def __str__(self):
        return self.name

class GroupMembership(models.Model):

    group = models.ForeignKey(GroupDetail, on_delete=models.CASCADE, related_name='memberships')
    member = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE)
    joined_at = models.DateTimeField(default=timezone.now)

    is_active = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('group', 'member')
        db_table = 'group_membership'

    def __str__(self):
        return f"{self.member.get_full_name()} in {self.group.name}"

# ========== MESSAGE MODELS ==========

class Message(models.Model):

    group = models.ForeignKey(GroupDetail, on_delete=models.CASCADE, null=True, blank=True, related_name='messages')
    sender = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.SET_NULL, null=True, related_name='sent_messages')
    recipient = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.SET_NULL, null=True, blank=True, related_name='received_messages')

    content = models.TextField(blank=True, null=True)
    file = models.FileField(upload_to=chat_file_upload_path, null=True, blank=True)
    type = models.CharField(max_length=10, choices=GROUP_TYPES)
    language = models.CharField(max_length=10, default='en')
    reel_id = models.IntegerField(null=True, blank=True)
    video_type = models.CharField(max_length=100, null=True, blank=True)

    has_media = models.BooleanField(default=False)
    is_active = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'messages'

    def __str__(self):
        return f"Message by {self.sender} - {self.content[:30]}"

    def get_status_for(self, user):
        return self.read_by.filter(reader=user).first().read if self.read_by.filter(reader=user).exists() else False

class MessageReadStatus(models.Model):

    message = models.ForeignKey(Message, on_delete=models.CASCADE, related_name="read_by")
    reader = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE)

    read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'message_read_status'
        unique_together = ('message', 'reader')

    def __str__(self):
        return f"{self.reader.get_full_name()} read: {self.read}"

# ========== USER STATE MODELS ==========

class UserActivity(models.Model):

    profile = models.OneToOneField('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='activity')
    connected_with = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.SET_NULL, null=True, blank=True, related_name='connected_users')

    last_seen = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'user_activity'

    def __str__(self):
        return f"{self.profile.get_full_name()} last seen: {self.last_seen}"

class MutedUser(models.Model):

    muted_by = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name="muted_by")
    muted_user = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name="muted_user")

    muted_on = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'muted_users'
        unique_together = ('muted_by', 'muted_user')

    def __str__(self):
        return f"{self.muted_by.get_full_name()} muted {self.muted_user.get_full_name()}"

# ========== CALLER LOGS ==========
class CallLogs(models.Model):

    caller = models.ForeignKey('django_rest_authentication.UserModel', related_name='outgoing_calls', on_delete=models.CASCADE)
    receiver = models.ForeignKey('django_rest_authentication.UserModel', related_name='incoming_calls', on_delete=models.CASCADE)
    room = models.CharField(max_length=255)

    start_time = models.DateTimeField(auto_now_add=True)
    end_time = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Caller {self.caller} - Receiver {self.receiver} - Room {self.room}"

# ========== VIDEO CALL SYSTEM ==========

class VideoCall(models.Model):
    CALL_STATUS = (
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
        ('ongoing', 'Ongoing'),
        ('completed', 'Completed'),
        ('missed', 'Missed'),
        ('cancelled', 'Cancelled'),
    )
    
    CALL_TYPES = (
        ('audio', 'Audio Only'),
        ('video', 'Video Call'),
    )
    
    caller = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='video_calls_initiated')
    receiver = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='video_calls_received')
    
    call_type = models.CharField(max_length=10, choices=CALL_TYPES, default='video')
    status = models.CharField(max_length=20, choices=CALL_STATUS, default='pending')
    
    # WebRTC room details
    room_id = models.CharField(max_length=255, unique=True)
    session_id = models.CharField(max_length=255, blank=True)
    
    # Call timing
    requested_at = models.DateTimeField(auto_now_add=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    duration = models.PositiveIntegerField(default=0)  # in seconds
    
    # Payment details
    is_paid_call = models.BooleanField(default=False)
    coins_per_minute = models.PositiveIntegerField(default=0)
    total_coins_charged = models.PositiveIntegerField(default=0)
    
    # Call metadata
    notes = models.TextField(blank=True)
    
    class Meta:
        ordering = ['-requested_at']
    
    def __str__(self):
        return f"{self.caller.username} → {self.receiver.username} ({self.status})"

class CallRequest(models.Model):
    REQUEST_STATUS = (
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
        ('expired', 'Expired'),
    )
    
    requester = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='call_requests_sent')
    recipient = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='call_requests_received')
    
    # Scheduling
    requested_date = models.DateField()
    requested_time = models.TimeField()
    duration_minutes = models.PositiveIntegerField(default=30)
    
    # Call details
    call_type = models.CharField(max_length=10, choices=VideoCall.CALL_TYPES, default='video')
    is_paid_call = models.BooleanField(default=False)
    coins_per_minute = models.PositiveIntegerField(default=0)
    
    # Status
    status = models.CharField(max_length=20, choices=REQUEST_STATUS, default='pending')
    responded_at = models.DateTimeField(null=True, blank=True)
    
    # Metadata
    message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.requester.username} → {self.recipient.username} ({self.status})"

class CallSession(models.Model):
    SESSION_STATUS = (
        ('connecting', 'Connecting'),
        ('connected', 'Connected'),
        ('disconnected', 'Disconnected'),
        ('failed', 'Failed'),
    )
    
    video_call = models.OneToOneField(VideoCall, on_delete=models.CASCADE, related_name='session')
    
    # WebRTC session details
    session_id = models.CharField(max_length=255, unique=True)
    room_id = models.CharField(max_length=255)
    
    # Connection details
    caller_connection_id = models.CharField(max_length=255, blank=True)
    receiver_connection_id = models.CharField(max_length=255, blank=True)
    
    # Session status
    status = models.CharField(max_length=20, choices=SESSION_STATUS, default='connecting')
    
    # Timing
    connected_at = models.DateTimeField(null=True, blank=True)
    disconnected_at = models.DateTimeField(null=True, blank=True)
    
    # Quality metrics
    video_quality = models.CharField(max_length=20, blank=True)
    audio_quality = models.CharField(max_length=20, blank=True)
    
    # Recording (if enabled)
    is_recorded = models.BooleanField(default=False)
    recording_url = models.URLField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Session {self.session_id} - {self.status}"

class CallPayment(models.Model):
    PAYMENT_STATUS = (
        ('pending', 'Pending'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    )
    
    video_call = models.ForeignKey(VideoCall, on_delete=models.CASCADE, related_name='payments')
    payer = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='call_payments_made')
    recipient = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='call_payments_received')
    
    # Payment details
    coins_amount = models.PositiveIntegerField()
    usd_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    
    # Status
    status = models.CharField(max_length=20, choices=PAYMENT_STATUS, default='pending')
    processed_at = models.DateTimeField(null=True, blank=True)
    
    # Transaction details
    transaction_id = models.CharField(max_length=255, blank=True)
    payment_method = models.CharField(max_length=50, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.payer.username} → {self.recipient.username} - {self.coins_amount} coins"

class CallRating(models.Model):
    RATING_CHOICES = [
        (1, '1 - Poor'),
        (2, '2 - Fair'),
        (3, '3 - Good'),
        (4, '4 - Very Good'),
        (5, '5 - Excellent'),
    ]
    
    video_call = models.OneToOneField(VideoCall, on_delete=models.CASCADE, related_name='rating')
    rater = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='call_ratings_given')
    rated_user = models.ForeignKey('django_rest_authentication.UserModel', on_delete=models.CASCADE, related_name='call_ratings_received')
    
    # Rating details
    rating = models.PositiveIntegerField(choices=RATING_CHOICES)
    comment = models.TextField(blank=True)
    
    # Categories
    video_quality_rating = models.PositiveIntegerField(choices=RATING_CHOICES, null=True, blank=True)
    audio_quality_rating = models.PositiveIntegerField(choices=RATING_CHOICES, null=True, blank=True)
    overall_experience_rating = models.PositiveIntegerField(choices=RATING_CHOICES, null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.rater.username} rated {self.rated_user.username} - {self.rating}/5"