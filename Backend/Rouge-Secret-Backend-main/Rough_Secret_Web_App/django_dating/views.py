from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.db.models import Q
from django.utils import timezone
from datetime import timedelta

from .models import DatingPreferences, Swipe, Match, UserLocation, Boost, DatingAnalytics
from .serializers import (
    DatingPreferencesSerializer, SwipeSerializer, MatchSerializer,
    UserLocationSerializer, BoostSerializer, DatingAnalyticsSerializer,
    UserDiscoverySerializer
)
from .utils import (
    get_discovery_users, create_match_if_mutual, calculate_compatibility_score,
    can_use_super_like, update_dating_analytics, get_user_boosts
)
from django_rest_authentication.models import UserModel
from django_rest_authentication.exceptions import create_200_response, create_400_response, create_201_response

# Create your views here.

class SwipeView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Handle swipe actions (like, pass, super_like)"""
        serializer = SwipeSerializer(data=request.data, context={'request': request})
        
        if not serializer.is_valid():
            return create_400_response("Invalid swipe data", serializer.errors)
        
        # Check if already swiped
        existing_swipe = Swipe.objects.filter(
            swiper=request.user,
            swiped_on=serializer.validated_data['swiped_on']
        ).first()
        
        if existing_swipe:
            return create_400_response("Already swiped on this user")
        
        # Check super like availability
        if serializer.validated_data['action'] == 'super_like':
            if not can_use_super_like(request.user):
                return create_400_response("No super likes available")
        
        # Create swipe
        swipe = Swipe.objects.create(
            swiper=request.user,
            swiped_on=serializer.validated_data['swiped_on'],
            action=serializer.validated_data['action']
        )
        
        # Check for mutual match
        if swipe.action == 'like':
            match, created = create_match_if_mutual(request.user, swipe.swiped_on)
            if created:
                # Update analytics
                update_dating_analytics(request.user)
                update_dating_analytics(swipe.swiped_on)
                
                return create_201_response("It's a match!", {
                    'match_id': match.id,
                    'matched_user': swipe.swiped_on.username
                })
        
        # Update analytics
        update_dating_analytics(request.user)
        
        return create_200_response("Swipe recorded successfully")

class MatchListView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get user's matches"""
        matches = Match.objects.filter(
            Q(user1=request.user) | Q(user2=request.user),
            is_active=True
        ).order_by('-matched_at')
        
        serializer = MatchSerializer(matches, many=True)
        return create_200_response("Matches retrieved successfully", serializer.data)

class DatingPreferencesView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get user's dating preferences"""
        try:
            preferences = request.user.dating_preferences
            serializer = DatingPreferencesSerializer(preferences)
            return create_200_response("Preferences retrieved successfully", serializer.data)
        except DatingPreferences.DoesNotExist:
            return create_400_response("No preferences found")
    
    def post(self, request):
        """Create or update dating preferences"""
        try:
            preferences = request.user.dating_preferences
            serializer = DatingPreferencesSerializer(preferences, data=request.data, partial=True)
        except DatingPreferences.DoesNotExist:
            serializer = DatingPreferencesSerializer(data=request.data)
        
        if not serializer.is_valid():
            return create_400_response("Invalid preferences data", serializer.errors)
        
        preferences = serializer.save(user=request.user)
        return create_200_response("Preferences updated successfully", serializer.data)

class UserLocationView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Update user location"""
        try:
            location = request.user.geo_location
            serializer = UserLocationSerializer(location, data=request.data, partial=True)
        except UserLocation.DoesNotExist:
            serializer = UserLocationSerializer(data=request.data)
        
        if not serializer.is_valid():
            return create_400_response("Invalid location data", serializer.errors)
        
        location = serializer.save(user=request.user)
        return create_200_response("Location updated successfully", serializer.data)

class UserDiscoveryView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get users for discovery/swiping"""
        limit = int(request.GET.get('limit', 20))
        discovery_users = get_discovery_users(request.user, limit)
        
        serializer = UserDiscoverySerializer(
            discovery_users, 
            many=True, 
            context={'request_user': request.user}
        )
        
        return create_200_response("Discovery users retrieved successfully", serializer.data)

class BoostView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get user's active boosts"""
        boosts = get_user_boosts(request.user)
        serializer = BoostSerializer(boosts, many=True)
        return create_200_response("Boosts retrieved successfully", serializer.data)
    
    def post(self, request):
        """Purchase a boost"""
        serializer = BoostSerializer(data=request.data)
        
        if not serializer.is_valid():
            return create_400_response("Invalid boost data", serializer.errors)
        
        boost_type = serializer.validated_data['boost_type']
        coins_cost = serializer.validated_data['coins_cost']
        
        # Check if user has enough coins
        if not hasattr(request.user, 'wallet') or request.user.wallet.balance < coins_cost:
            return create_400_response("Insufficient coins")
        
        # Deduct coins
        request.user.wallet.balance -= coins_cost
        request.user.wallet.save()
        
        # Create boost
        boost = Boost.objects.create(
            user=request.user,
            boost_type=boost_type,
            coins_cost=coins_cost,
            expires_at=timezone.now() + timedelta(hours=30)  # 30 minutes for boost
        )
        
        return create_201_response("Boost purchased successfully", {
            'boost_id': boost.id,
            'expires_at': boost.expires_at
        })

class DatingAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get user's dating analytics"""
        analytics, created = DatingAnalytics.objects.get_or_create(user=request.user)
        
        if not created:
            # Update analytics
            analytics = update_dating_analytics(request.user)
        
        serializer = DatingAnalyticsSerializer(analytics)
        return create_200_response("Analytics retrieved successfully", serializer.data)

class RewindView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Rewind last swipe (requires boost)"""
        # Check if user has rewind boost
        rewind_boosts = Boost.objects.filter(
            user=request.user,
            boost_type='rewind',
            is_active=True,
            expires_at__gt=timezone.now()
        )
        
        if not rewind_boosts.exists():
            return create_400_response("No rewind boost available")
        
        # Get last swipe
        last_swipe = Swipe.objects.filter(swiper=request.user).order_by('-created_at').first()
        
        if not last_swipe:
            return create_400_response("No swipes to rewind")
        
        # Delete the swipe
        last_swipe.delete()
        
        # Use one rewind boost
        rewind_boosts.first().delete()
        
        # Update analytics
        update_dating_analytics(request.user)
        
        return create_200_response("Swipe rewound successfully")

class SuperLikeStatusView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Check super like availability"""
        can_super_like = can_use_super_like(request.user)
        
        # Get today's super like count
        today = timezone.now().date()
        today_super_likes = Swipe.objects.filter(
            swiper=request.user,
            action='super_like',
            created_at__date=today
        ).count()
        
        return create_200_response("Super like status retrieved", {
            'can_use_super_like': can_super_like,
            'today_super_likes_used': today_super_likes,
            'daily_limit': 1
        })
