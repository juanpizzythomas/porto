from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser, PermissionsMixin
from django.db import models
from phonenumber_field.modelfields import PhoneNumberField
from django.utils import timezone
from datetime import timedelta
import os


def user_profile_picture_path(instance, filename):
    """Generate file path for user profile pictures"""
    ext = filename.split('.')[-1]
    filename = f"profile_{timezone.now().strftime('%Y%m%d%H%M%S')}.{ext}"
    return os.path.join('users', f"{instance.email.replace('@', '_at_').replace('.', '_dot_')}", 'profile_pictures', filename)


class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("The Email field must be set")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        return self.create_user(email, password, **extra_fields)


class UserModel(AbstractUser):
    # Overrides Abstract User
    email = models.EmailField(unique=True)
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    # Additional Fields For Profile
    GENDER_CHOICES = [('male', 'Male'), ('female', 'Female'), ('trans', 'Transgender'), ('other', 'Other')]

    username = models.CharField(max_length=20, blank=True, null=True, unique=True)
    phone = PhoneNumberField(unique=True, blank=True, null=True, default=None)
    gender = models.CharField(max_length=6, choices=GENDER_CHOICES, blank=True, null=True)
    date_of_birth = models.DateField(null=True, blank=True)

    height = models.FloatField(null=True, blank=True)
    weight = models.FloatField(null=True, blank=True)

    zip_code = models.CharField(blank=True, null=True, max_length=50)
    city = models.CharField(blank=True, null=True, max_length=50)
    state = models.CharField(blank=True, null=True, max_length=50)
    country = models.CharField(blank=True, null=True, max_length=50)

    hidden_regions = models.JSONField(default=list)

    bio = models.TextField(blank=True, null=True)
    location = models.CharField(max_length=255, blank=True, null=True)
    website = models.URLField(blank=True, null=True)

    profile_picture = models.ImageField(upload_to=user_profile_picture_path, blank=True, null=True)
    cover_picture = models.ImageField(upload_to=user_profile_picture_path, blank=True, null=True)

    is_verified = models.BooleanField(default=False)
    is_profile_complete = models.BooleanField(default=False)
    
    # Age verification fields
    is_age_verified = models.BooleanField(default=False)
    age_verification_date = models.DateTimeField(null=True, blank=True)
    
    # Content preferences
    show_nsfw_content = models.BooleanField(default=False)
    content_preferences = models.JSONField(default=dict)
    
    # Message pricing
    message_price = models.PositiveIntegerField(default=0, help_text="Coins required to send a message to this user")

    groups = models.ManyToManyField("auth.Group", related_name="custom_user_groups", blank=True)
    user_permissions = models.ManyToManyField("auth.Permission", related_name="custom_user_permissions", blank=True)

    objects = CustomUserManager()

    def __str__(self):
        return f"{self.email} ({self.username}) - Verified: {self.is_verified}"


class UserSettings(models.Model):
    is_payment_req = models.BooleanField(default=False)
    is_verification_req = models.BooleanField(default=False)
    
    # Privacy settings
    profile_visibility = models.CharField(max_length=20, choices=[
        ('public', 'Public'),
        ('friends', 'Friends Only'),
        ('private', 'Private')
    ], default='public')
    
    # Notification preferences
    email_notifications = models.BooleanField(default=True)
    push_notifications = models.BooleanField(default=True)
    sms_notifications = models.BooleanField(default=False)

    user = models.ForeignKey(UserModel, on_delete=models.CASCADE)

    def __str__(self):
        return f"Settings For {self.user.username}"


class UserCode(models.Model):
    user = models.ForeignKey(UserModel, related_name='code', on_delete=models.CASCADE)
    code = models.CharField(null=True, blank=True)


class GoogleCredentials(models.Model):
    user = models.OneToOneField(UserModel, on_delete=models.CASCADE, related_name='google_account')
    google_user_id = models.CharField(max_length=100, unique=True)
    access_token = models.TextField()
    refresh_token = models.TextField(blank=True, null=True)
    expires_at = models.DateTimeField()


class FollowRelationship(models.Model):
    follower = models.ForeignKey(UserModel, related_name='following_set', on_delete=models.CASCADE)
    followed = models.ForeignKey(UserModel, related_name='followed_set', on_delete=models.CASCADE)

    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=False)

    class Meta:
        unique_together = ('follower', 'followed')

    def __str__(self):
        return f"{self.follower.username} → {self.followed.username}"


# ========== WALLET & COINS SYSTEM ==========

class UserWallet(models.Model):
    user = models.OneToOneField(UserModel, on_delete=models.CASCADE, related_name='wallet')
    balance = models.PositiveIntegerField(default=0)
    total_earned = models.PositiveIntegerField(default=0)
    total_spent = models.PositiveIntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.user.username} - {self.balance} coins"


class CoinTransaction(models.Model):
    TRANSACTION_TYPES = [
        ('purchase', 'Purchase'),
        ('gift_sent', 'Gift Sent'),
        ('gift_received', 'Gift Received'),
        ('stream_earnings', 'Stream Earnings'),
        ('post_payment', 'Post Payment'),
        ('refund', 'Refund'),
        ('bonus', 'Bonus'),
    ]
    
    user = models.ForeignKey(UserModel, on_delete=models.CASCADE, related_name='coin_transactions')
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES)
    amount = models.IntegerField()  # Positive for credits, negative for debits
    balance_after = models.PositiveIntegerField()
    description = models.TextField(blank=True)
    
    # Related objects (optional)
    related_user = models.ForeignKey(UserModel, on_delete=models.SET_NULL, null=True, blank=True, related_name='related_transactions')
    related_post = models.ForeignKey('django_social.Post', on_delete=models.SET_NULL, null=True, blank=True)
    related_stream = models.ForeignKey('django_live_streaming.StreamSession', on_delete=models.SET_NULL, null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.user.username} - {self.transaction_type} - {self.amount} coins"


class CoinPackage(models.Model):
    name = models.CharField(max_length=100)
    coins_amount = models.PositiveIntegerField()
    price_usd = models.DecimalField(max_digits=10, decimal_places=2)
    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.name} - {self.coins_amount} coins for ${self.price_usd}"


# ========== AGE VERIFICATION SYSTEM ==========

class AgeVerification(models.Model):
    VERIFICATION_STATUS = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    
    user = models.OneToOneField(UserModel, on_delete=models.CASCADE, related_name='age_verification')
    document_type = models.CharField(max_length=50)  # ID, passport, etc.
    document_image = models.ImageField(upload_to='age_verification/')
    verification_status = models.CharField(max_length=20, choices=VERIFICATION_STATUS, default='pending')
    verified_by = models.ForeignKey(UserModel, on_delete=models.SET_NULL, null=True, blank=True, related_name='verifications_processed')
    verified_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.user.username} - {self.verification_status}"


# ========== USER ANALYTICS SYSTEM ==========

class UserAnalytics(models.Model):
    user = models.OneToOneField(UserModel, on_delete=models.CASCADE, related_name='analytics')
    
    # Profile metrics
    profile_views = models.PositiveIntegerField(default=0)
    followers_count = models.PositiveIntegerField(default=0)
    following_count = models.PositiveIntegerField(default=0)
    
    # Content metrics
    posts_count = models.PositiveIntegerField(default=0)
    stories_count = models.PositiveIntegerField(default=0)
    streams_count = models.PositiveIntegerField(default=0)
    
    # Engagement metrics
    total_likes_received = models.PositiveIntegerField(default=0)
    total_comments_received = models.PositiveIntegerField(default=0)
    total_gifts_received = models.PositiveIntegerField(default=0)
    
    # Earnings metrics
    total_earnings = models.PositiveIntegerField(default=0)
    monthly_earnings = models.PositiveIntegerField(default=0)
    
    # Performance metrics
    total_stream_time = models.PositiveIntegerField(default=0)  # in seconds
    total_viewers = models.PositiveIntegerField(default=0)
    average_stream_duration = models.FloatField(default=0)  # in minutes
    average_viewers_per_stream = models.FloatField(default=0)
    engagement_rate = models.FloatField(default=0)  # percentage
    
    last_updated = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.user.username} - Analytics"
