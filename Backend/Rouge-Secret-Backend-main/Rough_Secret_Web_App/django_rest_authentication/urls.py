from django.urls import path
from rest_framework_simplejwt.views import (TokenRefreshView, TokenVerifyView)
from datetime import timedelta

from .views import *

app_name = "django_rest_authentication"

urlpatterns = [
    # ========== AUTHENTICATION URLs ==========
    path("login/", LoginView.as_view(), name="login"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("register/", UserRegisterView.as_view(), name="register"),
    path("verify/", UserVerifyView.as_view(), name="verify"),
    path("forgot-password/", ForgotPasswordView.as_view(), name="forgot_password"),
    path("reset-password/", ResetPasswordView.as_view(), name="reset_password"),
    
    # JWT Token URLs
    path("login-jwt/", LoginView.as_view(), name="token_obtain_pair"),
    path("logout-jwt/", LogoutView.as_view(), name="logout"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("token/verify/", TokenVerifyView.as_view(), name="token_verify"),

    # ========== USER MANAGEMENT URLs ==========
    path("profile/", UserProfileView.as_view(), name="profile"),
    path("user/username/<str:username>/", UserByUsernameView.as_view(), name="user_by_username"),
    path("user/id/<int:id>/", UserByIdView.as_view(), name="user_by_id"),
    path("search/", UserSearchView.as_view(), name="user_search"),
    path("recommendations/", UserRecommendationsView.as_view(), name="user_recommendations"),
    
    # ========== WALLET & COINS URLs ==========
    path("wallet/", UserWalletView.as_view(), name="wallet"),
    path("transactions/", CoinTransactionListView.as_view(), name="transactions"),
    path("coin-packages/", CoinPackageListView.as_view(), name="coin_packages"),
    path("send-gift/", SendGiftView.as_view(), name="send_gift"),
    
    # ========== AGE VERIFICATION URLs ==========
    path("age-verification/", AgeVerificationView.as_view(), name="age_verification"),
    path("age-verification/status/", AgeVerificationStatusView.as_view(), name="age_verification_status"),
    
    # ========== USER ANALYTICS URLs ==========
    path("analytics/", UserAnalyticsView.as_view(), name="analytics"),
    path("statistics/", UserStatisticsView.as_view(), name="statistics"),
    
    # ========== FOLLOW SYSTEM URLs ==========
    path("follow/", FollowUserView.as_view(), name="follow_user"),
    path("unfollow/", UnfollowUserView.as_view(), name="unfollow_user"),
    path("followers/", FollowersListView.as_view(), name="followers"),
    path("followers/<int:user_id>/", FollowersListView.as_view(), name="user_followers"),
    path("following/", FollowingListView.as_view(), name="following"),
    path("following/<int:user_id>/", FollowingListView.as_view(), name="user_following"),
    
    # ========== SETTINGS URLs ==========
    path("settings/", UserSettingsView.as_view(), name="settings"),
    path("message-price/", MessagePriceUpdateView.as_view(), name="message_price"),
    
    # ========== ADMIN URLs ==========
    path("admin/users/", AdminUserListView.as_view(), name="admin_users"),
    path("admin/platform-stats/", AdminPlatformStatsView.as_view(), name="admin_platform_stats"),
    path("admin/age-verifications/", AdminAgeVerificationListView.as_view(), name="admin_age_verifications"),
    path("admin/age-verification/<int:pk>/action/", AdminAgeVerificationActionView.as_view(), name="admin_age_verification_action"),
    
    # ========== LEGACY URLs (KEPT FOR COMPATIBILITY) ==========
    path('users/active/', UserListActiveView.as_view(), name='get_users'),
    # path('users/in-active/', UserListInActiveView.as_view(), name='get_users'),
    # path('user/', UserListIdView.as_view(), name='get_user'),
    # path('user/register/', UserRegisterView.as_view(), name='register_user'),
    # path('user/verify/', UserVerifyView.as_view(), name='verify_user'),
    # path('user/<int:id>/update/', UserUpdateView.as_view(), name='update_user'),
    # path('user/<int:id>/delete/', UserDeleteView.as_view(), name='delete_user'),
    # path('user/password-reset/', PasswordResetView.as_view(), name='password-reset'),
    # path('user/password-forgot/', ForgotPassword.as_view(), name='password-forgot'),
    # path("user/role/<int:pk>/", GroupDetailView.as_view(), name="role-detail"),
    # path("user/permissions/", PermissionListView.as_view(), name="permission-list"),
    path("countries/", Countries.as_view(), name="countries"),
    path("regions/", Regions.as_view(), name="regions"),
    path("cities/", Cities.as_view(), name="cities"),
]

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(days=1),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
}

CORS_ALLOW_ALL_ORIGINS = True
CORS_ALLOWED_ORIGINS = [
    'http://127.0.0.1', 
    'http://rouge-secret-frontend.s3-website.eu-north-1.amazonaws.com'
]
CORS_ALLOW_CREDENTIALS = True