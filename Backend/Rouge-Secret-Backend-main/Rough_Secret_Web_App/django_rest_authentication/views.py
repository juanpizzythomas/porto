from rest_framework.generics import ListAPIView, CreateAPIView, UpdateAPIView, get_object_or_404, DestroyAPIView, \
    RetrieveUpdateDestroyAPIView, RetrieveAPIView, RetrieveUpdateAPIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from django.db import transaction
from django.utils import timezone
from django.db.models import Q, Count, Sum
from django.core.paginator import Paginator

from .exceptions import *
from .models import UserCode, UserWallet, CoinTransaction, CoinPackage, AgeVerification, UserAnalytics, UserModel, FollowRelationship, UserSettings
from .serializers import *
from .utils import *


class JWTTokenView(TokenObtainPairView):
    pass


# ========== AUTHENTICATION APIs ==========

class LoginView(APIView):
    permission_classes = []
    authentication_classes = []
    
    @staticmethod
    def post(request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            tokens = UserSerializer.get_tokens(user)
            print(tokens)
            # Update user analytics
            update_user_analytics(user)
            
            return create_200_response("Login successful", {
                'user': UserProfileSerializer(user, context={'request': request}).data,
                'tokens': tokens
            })
        return create_400_response(message=list(serializer.errors.values())[0][0])


class LogoutView(APIView):
    @staticmethod
    def post(request):
        refresh_token = request.data.get("refresh_token")
        if not refresh_token:
            return create_400_response(message="Refresh token is required")
        token = RefreshToken(refresh_token)
        token.blacklist()
        return create_205_response(message="Logout successful")


class UserRegisterView(CreateAPIView):
    serializer_class = UserSerializer
    permission_classes = []
    authentication_classes = []
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def create(self, request, *args, **kwargs):
        with transaction.atomic():
            serializer = self.get_serializer(data=request.data)
            if serializer.is_valid():
                user = serializer.save(is_active=False, is_verified=False)
                
                # Create user wallet
                get_or_create_user_wallet(user)
                
                # Create user analytics
                UserAnalytics.objects.create(user=user)
                
                # Generate and send OTP
                code = generate_otp_code()
                UserCode.objects.create(user=user, code=code)
                send_verification_email(user, code)
                
                return create_200_response("User registered successfully. Please check your email for verification.", {
                    "user_id": user.id,
                    "email": user.email
                })
            return create_400_response(message=list(serializer.errors.values())[0][0])


class UserVerifyView(APIView):
    permission_classes = []
    authentication_classes = []

    def post(self, request):
        serializer = OTPVerificationSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            user_code = serializer.validated_data['user_code']
            
            # Activate user
            user.is_active = True
            user.is_verified = True
            user.save()
            
            # Delete used code
            user_code.delete()
            
            # Generate tokens
            tokens = UserSerializer.get_tokens(user)
            
            return create_200_response("Email verified successfully", {
                'user': UserProfileSerializer(user, context={'request': request}).data,
                'tokens': tokens
            })
        return create_400_response(message="Invalid verification code")


class ForgotPasswordView(APIView):
    permission_classes = []
    authentication_classes = []

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return create_400_response(message="Email is required")
        
        try:
            user = UserModel.objects.get(email=email)
            code = generate_otp_code()
            UserCode.objects.create(user=user, code=code)
            send_verification_email(user, code)
            return create_200_response("Password reset code sent to your email")
        except UserModel.DoesNotExist:
            return create_400_response(message="User not found")


class ResetPasswordView(APIView):
    permission_classes = []
    authentication_classes = []

    def post(self, request):
        email = request.data.get('email')
        code = request.data.get('code')
        new_password = request.data.get('new_password')
        
        if not all([email, code, new_password]):
            return create_400_response(message="Email, code, and new password are required")
        
        try:
            user = UserModel.objects.get(email=email)
            user_code = UserCode.objects.filter(user=user, code=code).first()
            
            if user_code:
                user.set_password(new_password)
                user.save()
                user_code.delete()
                return create_200_response("Password reset successfully")
            else:
                return create_400_response(message="Invalid code")
        except UserModel.DoesNotExist:
            return create_400_response(message="User not found")


# ========== USER MANAGEMENT APIs ==========

class UserProfileView(RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_object(self):
        return self.request.user

    def get(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = self.get_serializer(user)
        return create_200_response("Profile retrieved successfully", serializer.data)

    def patch(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = self.get_serializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            invalidate_user_cache(user.id)
            return create_200_response("Profile updated successfully", serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class UserByUsernameView(RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    lookup_field = 'username'

    def get_queryset(self):
        return UserModel.objects.filter(is_active=True)

    def get(self, request, *args, **kwargs):
        try:
            user = self.get_object()
            serializer = self.get_serializer(user)
            return create_200_response("User profile retrieved successfully", serializer.data)
        except UserModel.DoesNotExist:
            return create_400_response(message="User not found")


class UserByIdView(RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    lookup_field = 'id'

    def get_queryset(self):
        return UserModel.objects.filter(is_active=True)

    def get(self, request, *args, **kwargs):
        try:
            user = self.get_object()
            serializer = self.get_serializer(user)
            return create_200_response("User profile retrieved successfully", serializer.data)
        except UserModel.DoesNotExist:
            return create_400_response(message="User not found")


class UserSearchView(ListAPIView):
    serializer_class = UserSearchSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        query = self.request.query_params.get('q', '')
        gender = self.request.query_params.get('gender')
        location = self.request.query_params.get('location')
        verified_only = self.request.query_params.get('verified_only', 'false').lower() == 'true'
        
        filters = {}
        if gender:
            filters['gender'] = gender
        if verified_only:
            filters['is_verified'] = True
        
        return search_users(query, filters)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True)
        return create_200_response("Users found", {
            'users': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class UserRecommendationsView(ListAPIView):
    serializer_class = UserSearchSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        limit = int(self.request.query_params.get('limit', 10))
        return get_user_recommendations(self.request.user, limit)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Recommendations retrieved", serializer.data)


# ========== WALLET & COINS APIs ==========

class UserWalletView(RetrieveAPIView):
    serializer_class = UserWalletSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_object(self):
        return get_or_create_user_wallet(self.request.user)

    def get(self, request, *args, **kwargs):
        wallet = self.get_object()
        serializer = self.get_serializer(wallet)
        return create_200_response("Wallet retrieved successfully", serializer.data)


class CoinTransactionListView(ListAPIView):
    serializer_class = CoinTransactionSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        transaction_type = self.request.query_params.get('type')
        
        queryset = CoinTransaction.objects.filter(user=user).order_by('-created_at')
        
        if transaction_type:
            queryset = queryset.filter(transaction_type=transaction_type)
        
        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True)
        return create_200_response("Transactions retrieved", {
            'transactions': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class CoinPackageListView(ListAPIView):
    serializer_class = CoinPackageSerializer
    permission_classes = []
    authentication_classes = []

    def get_queryset(self):
        return CoinPackage.objects.filter(is_active=True).order_by('price_usd')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Coin packages retrieved", serializer.data)


class SendGiftView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        recipient_id = request.data.get('recipient_id')
        amount = request.data.get('amount')
        message = request.data.get('message', '')
        
        if not all([recipient_id, amount]):
            return create_400_response(message="Recipient ID and amount are required")
        
        try:
            recipient = UserModel.objects.get(id=recipient_id)
            amount = int(amount)
            
            if amount <= 0:
                return create_400_response(message="Amount must be positive")
            
            # Transfer coins
            transfer_coins(
                from_user=request.user,
                to_user=recipient,
                amount=amount,
                description=f"Gift: {message}" if message else "Gift sent"
            )
            
            return create_200_response("Gift sent successfully")
            
        except UserModel.DoesNotExist:
            return create_400_response(message="Recipient not found")
        except ValueError as e:
            return create_400_response(message=str(e))


# ========== AGE VERIFICATION APIs ==========

class AgeVerificationView(CreateAPIView):
    serializer_class = AgeVerificationSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            # Check if user already has a pending or approved verification
            existing_verification = AgeVerification.objects.filter(user=request.user).first()
            if existing_verification:
                if existing_verification.verification_status == 'approved':
                    return create_400_response(message="You are already age verified")
                elif existing_verification.verification_status == 'pending':
                    return create_400_response(message="Age verification already pending")
            
            verification = serializer.save(user=request.user)
            return create_200_response("Age verification request submitted successfully", 
                                     AgeVerificationSerializer(verification).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class AgeVerificationStatusView(RetrieveAPIView):
    serializer_class = AgeVerificationSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_object(self):
        return AgeVerification.objects.filter(user=self.request.user).first()

    def get(self, request, *args, **kwargs):
        verification = self.get_object()
        if verification:
            serializer = self.get_serializer(verification)
            return create_200_response("Verification status retrieved", serializer.data)
        return create_200_response("No verification request found", None)


class AdminAgeVerificationListView(ListAPIView):
    serializer_class = AgeVerificationAdminSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        status = self.request.query_params.get('status', 'pending')
        return AgeVerification.objects.filter(verification_status=status).order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Age verification requests retrieved", serializer.data)


class AdminAgeVerificationActionView(UpdateAPIView):
    serializer_class = AgeVerificationAdminSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return AgeVerification.objects.filter(verification_status='pending')

    def patch(self, request, *args, **kwargs):
        verification = self.get_object()
        action = request.data.get('action')  # 'approve' or 'reject'
        rejection_reason = request.data.get('rejection_reason', '')
        
        if action == 'approve':
            approve_age_verification(verification.id, request.user)
            return create_200_response("Age verification approved")
        elif action == 'reject':
            approve_age_verification(verification.id, request.user, rejection_reason)
            return create_200_response("Age verification rejected")
        else:
            return create_400_response(message="Invalid action")


# ========== USER ANALYTICS APIs ==========

class UserAnalyticsView(RetrieveAPIView):
    serializer_class = UserAnalyticsSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_object(self):
        analytics, created = UserAnalytics.objects.get_or_create(user=self.request.user)
        if created:
            update_user_analytics(self.request.user)
            analytics.refresh_from_db()
        return analytics

    def get(self, request, *args, **kwargs):
        analytics = self.get_object()
        serializer = self.get_serializer(analytics)
        
        # Add additional stats
        stats = get_user_statistics(request.user)
        
        return create_200_response("Analytics retrieved successfully", {
            'analytics': serializer.data,
            'stats': stats
        })


class UserStatisticsView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        user = request.user
        period = request.query_params.get('period', 'all')  # all, month, week, day
        
        if period == 'month':
            start_date = timezone.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        elif period == 'week':
            start_date = timezone.now() - timezone.timedelta(days=7)
        elif period == 'day':
            start_date = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
        else:
            start_date = None
        
        earnings = calculate_user_earnings(user, start_date)
        engagement_rate = calculate_engagement_rate(user)
        
        return create_200_response("Statistics retrieved", {
            'earnings': earnings,
            'engagement_rate': engagement_rate,
            'period': period
        })


# ========== FOLLOW SYSTEM APIs ==========

class FollowUserView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        user_to_follow_id = request.data.get('user_id')
        
        if not user_to_follow_id:
            return create_400_response(message="User ID is required")
        
        try:
            user_to_follow = UserModel.objects.get(id=user_to_follow_id)
            
            if user_to_follow == request.user:
                return create_400_response(message="You cannot follow yourself")
            
            # Check if already following
            existing_follow = FollowRelationship.objects.filter(
                follower=request.user,
                followed=user_to_follow
            ).first()
            
            if existing_follow:
                if existing_follow.is_active:
                    return create_400_response(message="Already following this user")
                else:
                    existing_follow.is_active = True
                    existing_follow.save()
                    return create_200_response("Started following user")
            
            # Create new follow relationship
            FollowRelationship.objects.create(
                follower=request.user,
                followed=user_to_follow
            )
            
            return create_200_response("Started following user")
            
        except UserModel.DoesNotExist:
            return create_400_response(message="User not found")


class UnfollowUserView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        user_to_unfollow_id = request.data.get('user_id')
        
        if not user_to_unfollow_id:
            return create_400_response(message="User ID is required")
        
        try:
            follow_relationship = FollowRelationship.objects.get(
                follower=request.user,
                followed_id=user_to_unfollow_id,
                is_active=True
            )
            follow_relationship.is_active = False
            follow_relationship.save()
            
            return create_200_response("Unfollowed user")
            
        except FollowRelationship.DoesNotExist:
            return create_400_response(message="Not following this user")


class FollowersListView(ListAPIView):
    serializer_class = UserSearchSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user_id = self.kwargs.get('user_id')
        if user_id:
            user = get_object_or_404(UserModel, id=user_id)
        else:
            user = self.request.user
        
        return UserModel.objects.filter(
            following_set__followed=user,
            following_set__is_active=True
        )

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Followers retrieved", serializer.data)


class FollowingListView(ListAPIView):
    serializer_class = UserSearchSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user_id = self.kwargs.get('user_id')
        if user_id:
            user = get_object_or_404(UserModel, id=user_id)
        else:
            user = self.request.user
        
        return UserModel.objects.filter(
            followed_set__follower=user,
            followed_set__is_active=True
        )

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Following list retrieved", serializer.data)


# ========== SETTINGS APIs ==========

class UserSettingsView(RetrieveUpdateAPIView):
    serializer_class = UserSettingsUpdateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_object(self):
        settings, created = UserSettings.objects.get_or_create(user=self.request.user)
        return settings

    def get(self, request, *args, **kwargs):
        settings = self.get_object()
        serializer = self.get_serializer(settings)
        return create_200_response("Settings retrieved", serializer.data)

    def patch(self, request, *args, **kwargs):
        settings = self.get_object()
        serializer = self.get_serializer(settings, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Settings updated", serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class MessagePriceUpdateView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        message_price = request.data.get('message_price', 0)
        
        if message_price < 0:
            return create_400_response(message="Message price cannot be negative")
        
        if message_price > 10000:  # Limit to 10,000 coins
            return create_400_response(message="Message price cannot exceed 10,000 coins")
        
        user = request.user
        user.message_price = message_price
        user.save()
        
        return create_200_response(
            f"Message price updated to {message_price} coins" if message_price > 0 else "Message price removed",
            {'message_price': message_price}
        )


# ========== ADMIN APIs ==========

class AdminUserListView(ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        queryset = UserModel.objects.all()
        
        # Filters
        is_active = self.request.query_params.get('is_active')
        is_verified = self.request.query_params.get('is_verified')
        is_age_verified = self.request.query_params.get('is_age_verified')
        
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        if is_verified is not None:
            queryset = queryset.filter(is_verified=is_verified.lower() == 'true')
        if is_age_verified is not None:
            queryset = queryset.filter(is_age_verified=is_age_verified.lower() == 'true')
        
        return queryset.order_by('-date_joined')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 50)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True)
        return create_200_response("Users retrieved", {
            'users': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class AdminPlatformStatsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        stats = get_platform_statistics()
        return create_200_response("Platform statistics retrieved", stats)


# ========== LEGACY APIs (KEPT FOR COMPATIBILITY) ==========

class UserListActiveView(ListAPIView):
    serializer_class = UserSerializer
    permission_classes = []
    authentication_classes = []
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_queryset(self):
        return UserModel.objects.filter(is_active=True)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        if serializer:
            return create_200_response(message="Users Fetched Successfully", data=serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class UserUpdateView(UpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = []
    authentication_classes = []
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    lookup_field = "id"

    def get_queryset(self):
        return UserModel.objects.all()

    def update(self, request, *args, **kwargs):
        partial = request.method == "PATCH"
        user_id = self.kwargs.get("id")
        user = get_object_or_404(self.get_queryset(), id=user_id)
        serializer = self.get_serializer(user, data=request.data, partial=partial)
        if serializer.is_valid():
            serializer.save(is_active=True)
            return create_200_response(message="User Updated Successfully", data=serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class Countries(ListAPIView):
    queryset = Country.objects.all()
    serializer_class = CountrySerializer

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        if serializer:
            return create_200_response(message="Countries Fetched Successfully", data=serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class Regions(ListAPIView):
    queryset = Region.objects.all()
    serializer_class = RegionSerializer

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        if serializer:
            return create_200_response(message="Regions Fetched Successfully", data=serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class Cities(ListAPIView):
    queryset = City.objects.all()
    serializer_class = CitySerializer

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        if serializer:
            return create_200_response(message="Cities Fetched Successfully", data=serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])
