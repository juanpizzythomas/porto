import os
import uuid
import hashlib
import random
import string
from datetime import datetime, timedelta
from django.utils import timezone
from django.db import transaction
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.conf import settings
from django.core.cache import cache
from django.db.models import Q, Count, Sum, Avg
from django.contrib.auth import get_user_model

UserModel = get_user_model()


# ========== FILE UPLOAD UTILITIES ==========

def user_profile_picture_path(instance, filename):
    """Generate file path for user profile pictures"""
    ext = filename.split('.')[-1]
    filename = f"profile_{timezone.now().strftime('%Y%m%d%H%M%S')}.{ext}"
    return os.path.join('users', f"{instance.email.replace('@', '_at_').replace('.', '_dot_')}", 'profile_pictures', filename)


def user_stream_recordings_path(instance, filename):
    """Generate file path for user stream recordings"""
    ext = filename.split('.')[-1]
    filename = f"stream_{timezone.now().strftime('%Y%m%d%H%M%S')}.{ext}"
    return os.path.join('users', f"{instance.streamer.email.replace('@', '_at_').replace('.', '_dot_')}", 'stream_recordings', filename)


def group_image_upload_path(instance, filename):
    """Generate file path for group images"""
    ext = filename.split('.')[-1]
    filename = f"group_{timezone.now().strftime('%Y%m%d%H%M%S')}.{ext}"
    return os.path.join('groups', f"{instance.id}", filename)


def chat_file_upload_path(instance, filename):
    """Generate file path for chat files"""
    ext = filename.split('.')[-1]
    filename = f"chat_{timezone.now().strftime('%Y%m%d%H%M%S')}.{ext}"
    return os.path.join('chat', f"{instance.sender.id if instance.sender else 'unknown'}", filename)


# ========== PASSWORD & SECURITY UTILITIES ==========

def generate_secure_password(length=12):
    """Generate a secure random password"""
    characters = string.ascii_letters + string.digits + "!@#$%^&*"
    password = ''.join(random.choice(characters) for _ in range(length))
    return password


def generate_otp_code(length=6):
    """Generate a numeric OTP code"""
    return ''.join(random.choice(string.digits) for _ in range(length))


def hash_sensitive_data(data):
    """Hash sensitive data for storage"""
    return hashlib.sha256(data.encode()).hexdigest()


def verify_hash(data, hashed_data):
    """Verify hashed data"""
    return hash_sensitive_data(data) == hashed_data


# ========== EMAIL UTILITIES ==========

def send_verification_email(user, code):
    """Send email verification code"""
    subject = "Verify Your Email - RougeSecret"
    html_message = render_to_string("auth/email_verification.html", {
        'user': user,
        'code': code,
        'expiry_hours': 24
    })
    
    try:
        send_mail(
            subject=subject,
            message=f"Your verification code is: {code}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=html_message,
            fail_silently=False
        )
        return True
    except Exception as e:
        print(f"Email sending failed: {e}")
        return False


def send_password_reset_email(user, reset_url):
    """Send password reset email"""
    subject = "Reset Your Password - RougeSecret"
    html_message = render_to_string("auth/password_reset.html", {
        'user': user,
        'reset_url': reset_url,
        'expiry_hours': 1
    })
    
    try:
        send_mail(
            subject=subject,
            message=f"Click here to reset your password: {reset_url}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=html_message,
            fail_silently=False
        )
        return True
    except Exception as e:
        print(f"Email sending failed: {e}")
        return False


# ========== WALLET & COINS UTILITIES ==========

def get_or_create_user_wallet(user):
    """Get or create user wallet"""
    from .models import UserWallet
    
    wallet, created = UserWallet.objects.get_or_create(user=user)
    return wallet


def add_coins_to_wallet(user, amount, transaction_type, description="", related_user=None, related_post=None, related_stream=None):
    """Add coins to user wallet and create transaction record"""
    from .models import UserWallet, CoinTransaction
    
    with transaction.atomic():
        wallet = get_or_create_user_wallet(user)
        wallet.balance += amount
        wallet.total_earned += amount if amount > 0 else 0
        wallet.total_spent += abs(amount) if amount < 0 else 0
        wallet.save()
        
        # Create transaction record
        coin_transaction = CoinTransaction.objects.create(
            user=user,
            transaction_type=transaction_type,
            amount=amount,
            balance_after=wallet.balance,
            description=description,
            related_user=related_user,
            related_post=related_post,
            related_stream=related_stream
        )
        
        return wallet, coin_transaction


def deduct_coins_from_wallet(user, amount, transaction_type, description="", related_user=None, related_post=None, related_stream=None):
    """Deduct coins from user wallet"""
    wallet = get_or_create_user_wallet(user)
    
    if wallet.balance < amount:
        raise ValueError("Insufficient coins")
    
    return add_coins_to_wallet(user, -amount, transaction_type, description, related_user, related_post, related_stream)


def transfer_coins(from_user, to_user, amount, description="", related_post=None, related_stream=None):
    """Transfer coins between users"""
    with transaction.atomic():
        # Deduct from sender
        deduct_coins_from_wallet(
            from_user, amount, 'gift_sent', 
            f"Gift sent to {to_user.username}", 
            to_user, related_post, related_stream
        )
        
        # Add to receiver
        add_coins_to_wallet(
            to_user, amount, 'gift_received', 
            f"Gift received from {from_user.username}", 
            from_user, related_post, related_stream
        )


def calculate_user_earnings(user, start_date=None, end_date=None):
    """Calculate user earnings for a period"""
    from .models import CoinTransaction
    
    query = CoinTransaction.objects.filter(
        user=user,
        transaction_type__in=['stream_earnings', 'gift_received', 'post_payment'],
        amount__gt=0
    )
    
    if start_date:
        query = query.filter(created_at__gte=start_date)
    if end_date:
        query = query.filter(created_at__lte=end_date)
    
    return query.aggregate(
        total_earnings=Sum('amount'),
        transaction_count=Count('id')
    )


# ========== AGE VERIFICATION UTILITIES ==========

def verify_user_age(user, document_type, document_image):
    """Create age verification request"""
    from .models import AgeVerification
    
    # Check if verification already exists
    existing_verification = AgeVerification.objects.filter(user=user).first()
    if existing_verification:
        if existing_verification.verification_status == 'approved':
            return existing_verification, "User already verified"
        elif existing_verification.verification_status == 'pending':
            return existing_verification, "Verification already pending"
    
    # Create new verification request
    verification = AgeVerification.objects.create(
        user=user,
        document_type=document_type,
        document_image=document_image,
        verification_status='pending'
    )
    
    return verification, "Verification request created"


def approve_age_verification(verification_id, admin_user, rejection_reason=None):
    """Approve or reject age verification"""
    from .models import AgeVerification
    
    try:
        verification = AgeVerification.objects.get(id=verification_id)
        
        if rejection_reason:
            verification.verification_status = 'rejected'
            verification.rejection_reason = rejection_reason
        else:
            verification.verification_status = 'approved'
            verification.verified_by = admin_user
            verification.verified_at = timezone.now()
            
            # Update user's age verification status
            user = verification.user
            user.is_age_verified = True
            user.age_verification_date = timezone.now()
            user.save(update_fields=['is_age_verified', 'age_verification_date'])
        
        verification.save()
        return verification
        
    except AgeVerification.DoesNotExist:
        raise ValueError("Verification request not found")


# ========== USER ANALYTICS UTILITIES ==========

def update_user_analytics(user):
    """Update user analytics"""
    from .models import UserAnalytics, FollowRelationship
    from django_social.models import Post, Story
    from django_live_streaming.models import StreamSession
    
    analytics, created = UserAnalytics.objects.get_or_create(user=user)
    
    # Profile metrics
    analytics.followers_count = FollowRelationship.objects.filter(
        followed=user, is_active=True
    ).count()
    
    analytics.following_count = FollowRelationship.objects.filter(
        follower=user, is_active=True
    ).count()
    
    # Content metrics
    analytics.posts_count = Post.objects.filter(author=user, is_active=True).count()
    analytics.stories_count = Story.objects.filter(author=user, is_active=True).count()
    analytics.streams_count = StreamSession.objects.filter(streamer=user).count()
    
    # Engagement metrics (simplified - would need more complex queries in production)
    analytics.total_likes_received = Post.objects.filter(
        author=user, reaction__like=True
    ).count()
    
    analytics.total_comments_received = Post.objects.filter(
        author=user, comment__isnull=False
    ).count()
    
    # Earnings metrics
    earnings_data = calculate_user_earnings(user)
    analytics.total_earnings = earnings_data['total_earnings'] or 0
    
    # Monthly earnings
    month_start = timezone.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    monthly_earnings = calculate_user_earnings(user, start_date=month_start)
    analytics.monthly_earnings = monthly_earnings['total_earnings'] or 0
    
    # Performance metrics
    if analytics.streams_count > 0:
        analytics.average_stream_duration = analytics.total_stream_time / analytics.streams_count / 60  # in minutes
        analytics.average_viewers_per_stream = analytics.total_viewers / analytics.streams_count
    
    analytics.save()
    return analytics


def calculate_engagement_rate(user):
    """Calculate user engagement rate"""
    from django_social.models import Post
    
    total_posts = Post.objects.filter(author=user, is_active=True).count()
    if total_posts == 0:
        return 0
    
    total_engagement = Post.objects.filter(author=user, is_active=True).aggregate(
        total_likes=Count('reaction', filter=Q(reaction__like=True)),
        total_comments=Count('comment'),
        total_shares=Count('reaction', filter=Q(reaction__love=True))
    )
    
    total_engagement_count = (
        total_engagement['total_likes'] + 
        total_engagement['total_comments'] + 
        total_engagement['total_shares']
    )
    
    return (total_engagement_count / total_posts) * 100


# ========== CONTENT FILTERING UTILITIES ==========

def check_content_access(user, content_rating, is_nsfw=False, requires_age_verification=False):
    """Check if user can access content based on age verification"""
    if content_rating in ['mature', 'nsfw'] or is_nsfw or requires_age_verification:
        return user.is_age_verified
    return True


def filter_content_by_user_preferences(user, queryset):
    """Filter content based on user preferences"""
    if not user.show_nsfw_content:
        queryset = queryset.exclude(
            Q(content_rating='nsfw') | Q(is_nsfw=True)
        )
    
    if not user.is_age_verified:
        queryset = queryset.exclude(
            Q(content_rating__in=['mature', 'nsfw']) | 
            Q(is_nsfw=True) | 
            Q(requires_age_verification=True)
        )
    
    return queryset


# ========== CACHE UTILITIES ==========

def get_cached_user_data(user_id, cache_key):
    """Get cached user data"""
    cache_key = f"user_{user_id}_{cache_key}"
    return cache.get(cache_key)


def set_cached_user_data(user_id, cache_key, data, timeout=3600):
    """Set cached user data"""
    cache_key = f"user_{user_id}_{cache_key}"
    cache.set(cache_key, data, timeout)


def invalidate_user_cache(user_id):
    """Invalidate all user-related cache"""
    cache_keys = [
        'profile', 'wallet', 'analytics', 'notifications', 
        'posts', 'stories', 'streams'
    ]
    
    for key in cache_keys:
        cache.delete(f"user_{user_id}_{key}")


# ========== NOTIFICATION UTILITIES ==========

def create_notification(receiver, notification_type, title, message, sender=None, action_required=False, content=None):
    """Create a notification for a user"""
    from django_notifications.models import Notification, NotificationType
    
    try:
        notification_type_obj = NotificationType.objects.get(type_name=notification_type)
    except NotificationType.DoesNotExist:
        notification_type_obj = None
    
    notification = Notification.objects.create(
        receiver=receiver,
        sender=sender,
        type=notification_type_obj,
        title=title,
        message=message,
        action_required=action_required,
        content=content or {}
    )
    
    return notification


def send_bulk_notifications(users, notification_type, title, message, sender=None, action_required=False, content=None):
    """Send notifications to multiple users"""
    from django_notifications.models import Notification, NotificationType
    
    try:
        notification_type_obj = NotificationType.objects.get(type_name=notification_type)
    except NotificationType.DoesNotExist:
        notification_type_obj = None
    
    notifications = []
    for user in users:
        notification = Notification(
            receiver=user,
            sender=sender,
            type=notification_type_obj,
            title=title,
            message=message,
            action_required=action_required,
            content=content or {}
        )
        notifications.append(notification)
    
    Notification.objects.bulk_create(notifications)
    return notifications


# ========== SEARCH & FILTERING UTILITIES ==========

def search_users(query, filters=None):
    """Search users with filters"""
    queryset = UserModel.objects.filter(is_active=True)
    
    if query:
        queryset = queryset.filter(
            Q(username__icontains=query) |
            Q(first_name__icontains=query) |
            Q(last_name__icontains=query) |
            Q(email__icontains=query)
        )
    
    if filters:
        if filters.get('gender'):
            queryset = queryset.filter(gender=filters['gender'])
        
        if filters.get('age_min') or filters.get('age_max'):
            from datetime import date
            today = date.today()
            
            if filters.get('age_min'):
                max_birth_date = today - timedelta(days=filters['age_min'] * 365)
                queryset = queryset.filter(date_of_birth__lte=max_birth_date)
            
            if filters.get('age_max'):
                min_birth_date = today - timedelta(days=filters['age_max'] * 365)
                queryset = queryset.filter(date_of_birth__gte=min_birth_date)
        
        if filters.get('location'):
            queryset = queryset.filter(
                Q(city__icontains=filters['location']) |
                Q(state__icontains=filters['location']) |
                Q(country__icontains=filters['location'])
            )
        
        if filters.get('verified_only'):
            queryset = queryset.filter(is_verified=True)
    
    return queryset.distinct()


def get_user_recommendations(user, limit=10):
    """Get user recommendations based on interests and location"""
    # This is a simplified recommendation system
    # In production, you'd want a more sophisticated algorithm
    
    recommendations = UserModel.objects.filter(
        is_active=True,
        is_verified=True
    ).exclude(id=user.id)
    
    # Filter by location if user has location
    if user.city or user.state or user.country:
        location_filter = Q()
        if user.city:
            location_filter |= Q(city=user.city)
        if user.state:
            location_filter |= Q(state=user.state)
        if user.country:
            location_filter |= Q(country=user.country)
        
        recommendations = recommendations.filter(location_filter)
    
    # Filter by gender preference (simplified)
    if hasattr(user, 'content_preferences') and user.content_preferences:
        gender_preference = user.content_preferences.get('gender_preference')
        if gender_preference:
            recommendations = recommendations.filter(gender=gender_preference)
    
    # Order by verification status and random
    recommendations = recommendations.order_by('-is_verified', '?')[:limit]
    
    return recommendations


# ========== VALIDATION UTILITIES ==========

def validate_phone_number(phone_number):
    """Validate phone number format"""
    import re
    pattern = r'^\+?1?\d{9,15}$'
    return re.match(pattern, str(phone_number)) is not None


def validate_age(birth_date):
    """Validate user age (must be 18+)"""
    from datetime import date
    today = date.today()
    age = today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))
    return age >= 18


def validate_username(username):
    """Validate username format"""
    import re
    pattern = r'^[a-zA-Z0-9_]{3,20}$'
    return re.match(pattern, username) is not None


# ========== STATISTICS UTILITIES ==========

def get_platform_statistics():
    """Get platform-wide statistics"""
    stats = {
        'total_users': UserModel.objects.filter(is_active=True).count(),
        'verified_users': UserModel.objects.filter(is_active=True, is_verified=True).count(),
        'age_verified_users': UserModel.objects.filter(is_active=True, is_age_verified=True).count(),
        'total_posts': 0,  # Would need to import Post model
        'total_streams': 0,  # Would need to import StreamSession model
        'total_transactions': 0,  # Would need to import CoinTransaction model
    }
    
    return stats


def get_user_statistics(user):
    """Get comprehensive user statistics"""
    from .models import UserAnalytics
    
    analytics, created = UserAnalytics.objects.get_or_create(user=user)
    
    if created:
        update_user_analytics(user)
        analytics.refresh_from_db()
    
    stats = {
        'profile_views': analytics.profile_views,
        'followers': analytics.followers_count,
        'following': analytics.following_count,
        'posts': analytics.posts_count,
        'stories': analytics.stories_count,
        'streams': analytics.streams_count,
        'total_likes': analytics.total_likes_received,
        'total_comments': analytics.total_comments_received,
        'total_gifts': analytics.total_gifts_received,
        'total_earnings': analytics.total_earnings,
        'monthly_earnings': analytics.monthly_earnings,
        'engagement_rate': analytics.engagement_rate,
    }
    
    return stats
