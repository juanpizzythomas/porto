from datetime import timedelta, date

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import Group, Permission
from django.contrib.auth.password_validation import validate_password
from django.core.validators import validate_email
from django.db import transaction
from cities_light.models import Country, Region, City
from phonenumber_field.serializerfields import PhoneNumberField
from phonenumber_field.validators import validate_international_phonenumber
from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from rest_framework_simplejwt.tokens import RefreshToken
from urllib3 import request
from django.utils import timezone

from .models import (
    UserModel, UserSettings, FollowRelationship, UserWallet, CoinTransaction, 
    CoinPackage, AgeVerification, UserAnalytics, UserCode, GoogleCredentials
)
from .utils import generate_secure_password


class GroupSerializer(serializers.ModelSerializer):

    class Meta:
        model = Group
        fields = ['id', 'name']

class PermissionSerializer(serializers.ModelSerializer):

    class Meta:
        model = Permission
        fields = ["id", "name", "codename"]


class UserSerializer(serializers.ModelSerializer):

    phone = PhoneNumberField(required=False, allow_null=True, allow_blank=True)
    password = serializers.CharField(write_only=True, required=False)
    # Remove SerializerMethodField for images, use ImageField directly for upload/update
    profile_picture = serializers.ImageField(required=False, allow_null=True)
    cover_picture = serializers.ImageField(required=False, allow_null=True)
    bio = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    location = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    website = serializers.URLField(required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = UserModel
        fields = [
            'id', 'first_name', 'last_name', 'username', 'email', 'password', 'phone', 'gender', 'date_of_birth',
            'is_active', 'profile_picture', 'cover_picture', 'city', 'zip_code', 'state', 'country', 'is_verified',
            'is_profile_complete', 'groups', 'bio', 'location', 'website', 'is_age_verified', 'age_verification_date',
            'show_nsfw_content', 'content_preferences', 'hidden_regions', 'message_price'
        ]
        read_only_fields = ['is_verified', 'is_age_verified', 'age_verification_date']

    # Remove get_profile_picture and get_cover_picture methods

    def to_representation(self, instance):
        """Show group names in groups field and return absolute URLs for images."""
        rep = super().to_representation(instance)
        rep['groups'] = list(instance.groups.values_list('name', flat=True)) if instance.groups.exists() else []
        request = self.context.get('request')
        # Return absolute URLs for images if present
        if instance.profile_picture:
            if request:
                rep['profile_picture'] = request.build_absolute_uri(instance.profile_picture.url)
            else:
                rep['profile_picture'] = instance.profile_picture.url
        else:
            rep['profile_picture'] = None
        if instance.cover_picture:
            if request:
                rep['cover_picture'] = request.build_absolute_uri(instance.cover_picture.url)
            else:
                rep['cover_picture'] = instance.cover_picture.url
        else:
            rep['cover_picture'] = None
        return rep

    def get_permissions(self, instance):
        if not isinstance(instance, UserModel):
            return []
        user_permissions = set(instance.user_permissions.values_list("codename", flat=True) or [])
        group_permissions = set(instance.groups.values_list("permissions__codename", flat=True) or [])
        return list(user_permissions.union(group_permissions))

    def validate(self, data):
        """Validates user input based on various constraints."""
        email = data.get("email", "").strip().lower()
        if email:
            try:
                validate_email(email)
            except ValidationError as e:
                raise serializers.ValidationError(f"Enter a valid email address. {e.detail}")
            if UserModel.objects.filter(email=email).exclude(id=self.instance.id if self.instance else None).exists():
                raise serializers.ValidationError("A user with this email already exists.")

        phone = data.get("phone")
        if phone:
            try:
                validate_international_phonenumber(phone)
            except ValidationError as e:
                raise serializers.ValidationError(f"Enter a valid phone number. {e.detail}")
            if UserModel.objects.filter(phone=phone).exclude(id=self.instance.id if self.instance else None).exists():
                raise serializers.ValidationError("A user with this phone number already exists.")

        gender = data.get("gender")
        valid_genders = {"male", "female", "trans", "other"}
        if gender and gender not in valid_genders:
            raise serializers.ValidationError("Invalid gender choice.")

        dob = data.get("date_of_birth")
        if dob:
            if dob > date.today():
                raise serializers.ValidationError("Date of birth cannot be in the future.")
            min_age_date = date.today() - timedelta(days=18 * 365)
            if dob > min_age_date:
                raise serializers.ValidationError("User must be at least 18 years old.")

        password = data.get("password")
        if password:
            try:
                validate_password(password)
            except ValidationError as e:
                raise serializers.ValidationError(e.detail)

        for field in ["city", "state", "zip_code"]:
            value = data.get(field)
            if value and not value.replace("", "").isalnum():
                raise serializers.ValidationError(f"Invalid characters in {field}.")

        return data

    def create(self, validated_data):
        group_names = validated_data.pop("groups", [])
        password = validated_data.pop("password", None) or generate_secure_password()
        validated_data["email"] = validated_data.get("email", "").lower().strip()

        with transaction.atomic():
            user = UserModel.objects.create_user(**validated_data, password=password)
            
            if group_names:
                existing_groups = Group.objects.filter(name__in=group_names)
                existing_group_names = set(existing_groups.values_list("name", flat=True))
                missing_group_names = set(group_names) - existing_group_names

                new_groups = [Group.objects.create(name=name) for name in missing_group_names]
                all_groups = list(existing_groups) + new_groups

                user.groups.set(all_groups)
            else:
                default_group, _ = Group.objects.get_or_create(name="User")
                user.groups.add(default_group)

        return user

    def update(self, instance, validated_data):
        """Updates user details efficiently, handling password and group updates securely."""
        password = validated_data.pop('password', None)
        group_names = validated_data.pop('groups', None)

        if password:
            instance.set_password(password)

        updated_fields = []
        for field, value in validated_data.items():
            if getattr(instance, field) != value:
                setattr(instance, field, value)
                updated_fields.append(field)

        if updated_fields:
            instance.save(update_fields=updated_fields)

        if group_names is not None:
            existing_groups = Group.objects.filter(name__in=group_names)
            existing_group_names = set(existing_groups.values_list("name", flat=True))
            missing_group_names = set(group_names) - existing_group_names

            new_groups = [Group.objects.create(name=name) for name in missing_group_names]
            all_groups = list(existing_groups) + new_groups

            instance.groups.set(all_groups)

        return instance

    @staticmethod
    def get_tokens(user):
        refresh = RefreshToken.for_user(user)
        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
        }


class FollowRelationshipSerializer(serializers.ModelSerializer):

    follower = serializers.PrimaryKeyRelatedField(queryset=UserModel.objects.all())
    followed = serializers.PrimaryKeyRelatedField(queryset=UserModel.objects.all())

    class Meta:
        model = FollowRelationship
        fields = ['id', 'follower', 'followed', 'created_at', 'is_active']
        read_only_fields = ['id', 'created_at']

    def validate(self, attrs):
        follower = attrs.get('follower')
        followed = attrs.get('followed')

        if follower == followed:
            raise serializers.ValidationError("Users cannot follow themselves.")

        if FollowRelationship.objects.filter(follower=follower, followed=followed).exists():
            raise serializers.ValidationError("This follow relationship already exists.")

        return attrs


class LoginSerializer(serializers.Serializer):

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        email = data.get('email', '').strip().lower()
        password = data.get('password')

        if email and password:
            try:
                user = UserModel.objects.get(email=email)
                if user.check_password(password):
                    if not user.is_active:
                        raise serializers.ValidationError("User account is disabled.")
                    data['user'] = user
                else:
                    raise serializers.ValidationError("Invalid email or password.")
            except UserModel.DoesNotExist:
                raise serializers.ValidationError("Invalid email or password.")
        else:
            raise serializers.ValidationError("Must include email and password.")

        return data

    @staticmethod
    def get_user_permissions(user):
        user_permissions = set(user.user_permissions.values_list("codename", flat=True) or [])
        group_permissions = set(user.groups.values_list("permissions__codename", flat=True) or [])
        return list(user_permissions.union(group_permissions))

class SettingsSerializer(serializers.ModelSerializer):

    class Meta:
        model = UserSettings
        fields = "__all__"

#______________________________________________________________________________________________________________________
class CountrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Country
        fields = ['id', 'name', 'code2']

class RegionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Region
        fields = ['id', 'name', 'country']

class CitySerializer(serializers.ModelSerializer):
    class Meta:
        model = City
        fields = ['id', 'name', 'region', 'country']


# ========== WALLET & COINS SERIALIZERS ==========

class UserWalletSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = UserWallet
        fields = ['id', 'user', 'balance', 'total_earned', 'total_spent', 'created_at', 'updated_at']
        read_only_fields = ['id', 'user', 'total_earned', 'total_spent', 'created_at', 'updated_at']


class CoinTransactionSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    related_user = UserSerializer(read_only=True)
    
    class Meta:
        model = CoinTransaction
        fields = [
            'id', 'user', 'transaction_type', 'amount', 'balance_after', 'description',
            'related_user', 'related_post', 'related_stream', 'created_at'
        ]
        read_only_fields = ['id', 'user', 'balance_after', 'created_at']


class CoinPackageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CoinPackage
        fields = ['id', 'name', 'coins_amount', 'price_usd', 'is_active', 'is_featured', 'created_at']
        read_only_fields = ['id', 'created_at']


class CoinPurchaseSerializer(serializers.ModelSerializer):
    package = CoinPackageSerializer(read_only=True)
    
    class Meta:
        model = CoinTransaction
        fields = ['id', 'package', 'coins_amount', 'amount', 'transaction_type', 'created_at']
        read_only_fields = ['id', 'created_at']


# ========== AGE VERIFICATION SERIALIZERS ==========

class AgeVerificationSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    verified_by = UserSerializer(read_only=True)
    document_image = serializers.ImageField(required=True)
    
    class Meta:
        model = AgeVerification
        fields = [
            'id', 'user', 'document_type', 'document_image', 'verification_status',
            'verified_by', 'verified_at', 'rejection_reason', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'verification_status', 'verified_by', 'verified_at', 'created_at', 'updated_at']
    
    def validate_document_type(self, value):
        valid_types = ['id', 'passport', 'drivers_license', 'birth_certificate']
        if value not in valid_types:
            raise serializers.ValidationError("Invalid document type.")
        return value


class AgeVerificationAdminSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    verified_by = UserSerializer(read_only=True)
    
    class Meta:
        model = AgeVerification
        fields = [
            'id', 'user', 'document_type', 'document_image', 'verification_status',
            'verified_by', 'verified_at', 'rejection_reason', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'document_type', 'document_image', 'created_at', 'updated_at']
    
    def update(self, instance, validated_data):
        if 'verification_status' in validated_data:
            if validated_data['verification_status'] == 'approved':
                validated_data['verified_at'] = timezone.now()
                validated_data['verified_by'] = self.context['request'].user
                # Update user's age verification status
                instance.user.is_age_verified = True
                instance.user.age_verification_date = timezone.now()
                instance.user.save(update_fields=['is_age_verified', 'age_verification_date'])
        
        return super().update(instance, validated_data)


# ========== USER ANALYTICS SERIALIZERS ==========

class UserAnalyticsSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = UserAnalytics
        fields = [
            'id', 'user', 'profile_views', 'followers_count', 'following_count',
            'posts_count', 'stories_count', 'streams_count', 'total_likes_received',
            'total_comments_received', 'total_gifts_received', 'total_earnings',
            'monthly_earnings', 'last_updated'
        ]
        read_only_fields = ['id', 'user', 'last_updated']


# ========== OTP & VERIFICATION SERIALIZERS ==========

class UserCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserCode
        fields = ['id', 'user', 'code']
        read_only_fields = ['id', 'user']


class OTPVerificationSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField(max_length=6)
    
    def validate(self, data):
        email = data.get('email')
        code = data.get('code')
        
        try:
            user = UserModel.objects.get(email=email)
            user_code = UserCode.objects.filter(user=user, code=code).first()
            
            if not user_code:
                raise serializers.ValidationError("Invalid verification code.")
            
            data['user'] = user
            data['user_code'] = user_code
            return data
        except UserModel.DoesNotExist:
            raise serializers.ValidationError("User not found.")


class GoogleCredentialsSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = GoogleCredentials
        fields = ['id', 'user', 'google_user_id', 'access_token', 'refresh_token', 'expires_at']
        read_only_fields = ['id', 'user', 'google_user_id']


# ========== ENHANCED USER SERIALIZERS ==========

class UserProfileSerializer(serializers.ModelSerializer):
    """Detailed user profile serializer with wallet and analytics"""
    wallet = UserWalletSerializer(read_only=True)
    analytics = UserAnalyticsSerializer(read_only=True)
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    
    class Meta:
        model = UserModel
        fields = [
            'id', 'first_name', 'last_name', 'username', 'email', 'phone', 'gender', 
            'date_of_birth', 'profile_picture', 'cover_picture', 'bio', 'location', 
            'website', 'is_verified', 'is_age_verified', 'show_nsfw_content', 
            'wallet', 'analytics', 'followers_count', 'following_count'
        ]
        read_only_fields = ['id', 'is_verified', 'is_age_verified']
    
    def get_followers_count(self, obj):
        return obj.followed_set.filter(is_active=True).count()
    
    def get_following_count(self, obj):
        return obj.following_set.filter(is_active=True).count()


class UserSearchSerializer(serializers.ModelSerializer):
    """Lightweight serializer for user search results"""
    followers_count = serializers.SerializerMethodField()
    
    class Meta:
        model = UserModel
        fields = [
            'id', 'username', 'first_name', 'last_name', 'profile_picture', 
            'is_verified', 'followers_count'
        ]
    
    def get_followers_count(self, obj):
        return obj.followed_set.filter(is_active=True).count()


class UserSettingsUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating user settings"""
    
    class Meta:
        model = UserSettings
        fields = [
            'is_payment_req', 'is_verification_req', 'profile_visibility',
            'email_notifications', 'push_notifications', 'sms_notifications'
        ]
