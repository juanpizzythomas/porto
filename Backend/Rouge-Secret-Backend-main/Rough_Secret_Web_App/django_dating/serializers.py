from rest_framework import serializers
from django_rest_authentication.models import UserModel
from .models import DatingPreferences, Swipe, Match, UserLocation, Boost, DatingAnalytics
from django_rest_authentication.serializers import UserSerializer
from django.utils import timezone
from datetime import timedelta
import math

class DatingPreferencesSerializer(serializers.ModelSerializer):
    class Meta:
        model = DatingPreferences
        fields = ['age_min', 'age_max', 'distance_max', 'interested_in', 
                 'relationship_goals', 'deal_breakers', 'interests']
    
    def validate(self, data):
        if data.get('age_min', 18) > data.get('age_max', 99):
            raise serializers.ValidationError("Minimum age cannot be greater than maximum age")
        if data.get('distance_max', 50) > 1000:
            raise serializers.ValidationError("Maximum distance cannot exceed 1000 km")
        return data

class UserLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserLocation
        fields = ['latitude', 'longitude', 'is_visible']
    
    def validate_latitude(self, value):
        if value < -90 or value > 90:
            raise serializers.ValidationError("Latitude must be between -90 and 90")
        return value
    
    def validate_longitude(self, value):
        if value < -180 or value > 180:
            raise serializers.ValidationError("Longitude must be between -180 and 180")
        return value

class SwipeSerializer(serializers.ModelSerializer):
    swiped_on_username = serializers.CharField(write_only=True)
    
    class Meta:
        model = Swipe
        fields = ['swiped_on_username', 'action']
        read_only_fields = ['swiper']
    
    def validate_action(self, value):
        valid_actions = ['like', 'pass', 'super_like']
        if value not in valid_actions:
            raise serializers.ValidationError(f"Action must be one of: {valid_actions}")
        return value
    
    def validate(self, data):
        swiped_on_username = data.get('swiped_on_username')
        try:
            swiped_on_user = UserModel.objects.get(username=swiped_on_username)
            data['swiped_on'] = swiped_on_user
        except UserModel.DoesNotExist:
            raise serializers.ValidationError("User not found")
        
        if data['swiped_on'].id == self.context['request'].user.id:
            raise serializers.ValidationError("Cannot swipe on yourself")
        
        return data

class MatchSerializer(serializers.ModelSerializer):
    user1_data = UserSerializer(source='user1', read_only=True)
    user2_data = UserSerializer(source='user2', read_only=True)
    
    class Meta:
        model = Match
        fields = ['id', 'user1_data', 'user2_data', 'matched_at', 'is_active']

class BoostSerializer(serializers.ModelSerializer):
    class Meta:
        model = Boost
        fields = ['boost_type', 'coins_cost', 'expires_at', 'is_active']
        read_only_fields = ['user', 'expires_at', 'is_active']
    
    def validate_boost_type(self, value):
        valid_types = ['boost', 'super_like', 'rewind']
        if value not in valid_types:
            raise serializers.ValidationError(f"Boost type must be one of: {valid_types}")
        return value

class DatingAnalyticsSerializer(serializers.ModelSerializer):
    class Meta:
        model = DatingAnalytics
        fields = ['total_swipes_given', 'total_swipes_received', 'total_matches', 
                 'total_conversations', 'average_match_rate', 'profile_views', 'last_active']

class UserDiscoverySerializer(serializers.ModelSerializer):
    distance = serializers.SerializerMethodField()
    age = serializers.SerializerMethodField()
    compatibility_score = serializers.SerializerMethodField()
    
    class Meta:
        model = UserModel
        fields = ['id', 'username', 'first_name', 'last_name', 'gender', 'bio', 
                 'profile_picture', 'distance', 'age', 'compatibility_score']
    
    def get_distance(self, obj):
        request_user = self.context.get('request_user')
        if not request_user or not hasattr(request_user, 'geo_location'):
            return None
        
        user_location = obj.geo_location
        if not user_location:
            return None
        
        # Calculate distance using Haversine formula
        lat1, lon1 = request_user.geo_location.latitude, request_user.geo_location.longitude
        lat2, lon2 = user_location.latitude, user_location.longitude
        
        R = 6371  # Earth's radius in kilometers
        
        lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        
        a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
        c = 2 * math.asin(math.sqrt(a))
        distance = R * c
        
        return round(distance, 1)
    
    def get_age(self, obj):
        if obj.date_of_birth:
            today = timezone.now().date()
            return today.year - obj.date_of_birth.year - ((today.month, today.day) < (obj.date_of_birth.month, obj.date_of_birth.day))
        return None
    
    def get_compatibility_score(self, obj):
        request_user = self.context.get('request_user')
        if not request_user or not hasattr(request_user, 'dating_preferences'):
            return 0
        
        score = 0
        user_prefs = request_user.dating_preferences
        
        # Age compatibility
        user_age = self.get_age(obj)
        if user_age and user_prefs.age_min <= user_age <= user_prefs.age_max:
            score += 30
        
        # Gender compatibility
        if obj.gender in user_prefs.interested_in:
            score += 25
        
        # Distance compatibility
        distance = self.get_distance(obj)
        if distance and distance <= user_prefs.distance_max:
            score += 25
        
        # Interest overlap
        if hasattr(obj, 'dating_preferences') and obj.dating_preferences:
            common_interests = set(user_prefs.interests) & set(obj.dating_preferences.interests)
            score += len(common_interests) * 5
        
        return min(score, 100) 