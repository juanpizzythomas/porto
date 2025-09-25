from django.db.models import Q, F
from django.utils import timezone
from datetime import timedelta
from django_rest_authentication.models import UserModel
from .models import Swipe, Match, DatingPreferences, UserLocation, Boost
import math

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two points using Haversine formula"""
    R = 6371  # Earth's radius in kilometers
    
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    distance = R * c
    
    return round(distance, 1)

def get_user_age(user):
    """Calculate user age from date of birth"""
    if user.date_of_birth:
        today = timezone.now().date()
        return today.year - user.date_of_birth.year - ((today.month, today.day) < (user.date_of_birth.month, user.date_of_birth.day))
    return None

def check_mutual_match(user1, user2):
    """Check if two users have mutually liked each other"""
    try:
        swipe1 = Swipe.objects.get(swiper=user1, swiped_on=user2, action='like')
        swipe2 = Swipe.objects.get(swiper=user2, swiped_on=user1, action='like')
        return True
    except Swipe.DoesNotExist:
        return False

def create_match_if_mutual(user1, user2):
    """Create a match if both users have liked each other"""
    try:
        # Check if both users have liked each other
        swipe1 = Swipe.objects.get(swiper=user1, swiped_on=user2, action='like')
        swipe2 = Swipe.objects.get(swiper=user2, swiped_on=user1, action='like')
        
        # Create match if it doesn't exist
        match, created = Match.objects.get_or_create(
            user1=min(user1, user2, key=lambda x: x.id),
            user2=max(user1, user2, key=lambda x: x.id)
        )
        return match, created
    except Swipe.DoesNotExist:
        return None, False

def get_discovery_users(user, limit=20):
    """Get users for discovery based on preferences and filters"""
    # Get user preferences
    try:
        prefs = user.dating_preferences
    except DatingPreferences.DoesNotExist:
        # Return random users if no preferences set
        return UserModel.objects.filter(is_active=True).exclude(id=user.id)[:limit]
    
    # Base queryset
    queryset = UserModel.objects.filter(is_active=True).exclude(id=user.id)
    
    # Filter by gender preference
    if prefs.interested_in:
        queryset = queryset.filter(gender__in=prefs.interested_in)
    
    # Filter by age range
    if prefs.age_min and prefs.age_max:
        min_date = timezone.now().date() - timedelta(days=prefs.age_max*365)
        max_date = timezone.now().date() - timedelta(days=prefs.age_min*365)
        queryset = queryset.filter(date_of_birth__range=[min_date, max_date])
    
    # Filter by distance if user has location
    if hasattr(user, 'geo_location') and user.geo_location:
        user_lat = user.geo_location.latitude
        user_lon = user.geo_location.longitude
        
        # Get users with locations within distance
        nearby_users = []
        for potential_user in queryset:
            if hasattr(potential_user, 'geo_location') and potential_user.geo_location:
                distance = calculate_distance(
                    user_lat, user_lon,
                    potential_user.geo_location.latitude,
                    potential_user.geo_location.longitude
                )
                if distance <= prefs.distance_max:
                    nearby_users.append(potential_user.id)
        
        queryset = queryset.filter(id__in=nearby_users)
    
    # Exclude users already swiped on
    swiped_user_ids = Swipe.objects.filter(swiper=user).values_list('swiped_on_id', flat=True)
    queryset = queryset.exclude(id__in=swiped_user_ids)
    
    # Exclude users who have passed on current user
    passed_by_user_ids = Swipe.objects.filter(swiped_on=user, action='pass').values_list('swiper_id', flat=True)
    queryset = queryset.exclude(id__in=passed_by_user_ids)
    
    return queryset[:limit]

def calculate_compatibility_score(user1, user2):
    """Calculate compatibility score between two users"""
    score = 0
    
    # Get preferences
    try:
        prefs1 = user1.dating_preferences
        prefs2 = user2.dating_preferences
    except DatingPreferences.DoesNotExist:
        return 0
    
    # Age compatibility
    age1 = get_user_age(user1)
    age2 = get_user_age(user2)
    
    if age1 and age2:
        if prefs1.age_min <= age2 <= prefs1.age_max:
            score += 30
        if prefs2.age_min <= age1 <= prefs2.age_max:
            score += 30
    
    # Gender compatibility
    if user2.gender in prefs1.interested_in:
        score += 25
    if user1.gender in prefs2.interested_in:
        score += 25
    
    # Distance compatibility
    if hasattr(user1, 'geo_location') and user1.geo_location and hasattr(user2, 'geo_location') and user2.geo_location:
        distance = calculate_distance(
            user1.geo_location.latitude, user1.geo_location.longitude,
            user2.geo_location.latitude, user2.geo_location.longitude
        )
        if distance <= prefs1.distance_max:
            score += 25
        if distance <= prefs2.distance_max:
            score += 25
    
    # Interest overlap
    common_interests = set(prefs1.interests) & set(prefs2.interests)
    score += len(common_interests) * 5
    
    return min(score, 100)

def get_user_boosts(user):
    """Get active boosts for a user"""
    return Boost.objects.filter(user=user, is_active=True, expires_at__gt=timezone.now())

def can_use_super_like(user):
    """Check if user can use super like (free daily or paid)"""
    # Check if user has active super like boost
    active_super_likes = Boost.objects.filter(
        user=user, 
        boost_type='super_like',
        is_active=True,
        expires_at__gt=timezone.now()
    )
    
    if active_super_likes.exists():
        return True
    
    # Check daily free super like (implement your logic here)
    today = timezone.now().date()
    today_super_likes = Swipe.objects.filter(
        swiper=user,
        action='super_like',
        created_at__date=today
    ).count()
    
    return today_super_likes < 1  # 1 free super like per day

def update_dating_analytics(user):
    """Update dating analytics for a user"""
    from .models import DatingAnalytics
    
    analytics, created = DatingAnalytics.objects.get_or_create(user=user)
    
    # Update swipe counts
    analytics.total_swipes_given = Swipe.objects.filter(swiper=user).count()
    analytics.total_swipes_received = Swipe.objects.filter(swiped_on=user).count()
    
    # Update match count
    analytics.total_matches = Match.objects.filter(
        Q(user1=user) | Q(user2=user),
        is_active=True
    ).count()
    
    # Calculate match rate
    if analytics.total_swipes_given > 0:
        analytics.average_match_rate = (analytics.total_matches / analytics.total_swipes_given) * 100
    
    analytics.save()
    return analytics 