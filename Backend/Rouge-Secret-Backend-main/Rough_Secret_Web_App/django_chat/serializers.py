from rest_framework import serializers
from django.utils import timezone
from django.db import transaction
from django_rest_authentication.serializers import UserSerializer

from .models import (
    GroupDetail, GroupMembership, Message, MessageReadStatus, UserActivity,
    MutedUser, CallLogs, VideoCall, CallRequest, CallSession, CallPayment, CallRating
)


# ========== GROUP SERIALIZERS ==========

class GroupDetailSerializer(serializers.ModelSerializer):
    created_by = UserSerializer(read_only=True)
    total_members = serializers.SerializerMethodField()
    is_member = serializers.SerializerMethodField()
    
    class Meta:
        model = GroupDetail
        fields = [
            'id', 'name', 'created_by', 'type', 'group_image', 'about', 'cover_photo', 'is_active',
            'total_members', 'is_member', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']
    
    def get_total_members(self, obj):
        return obj.memberships.filter(is_active=True).count()
    
    def get_is_member(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.memberships.filter(member=request.user, is_active=True).exists()
        return False


class GroupCreateSerializer(serializers.ModelSerializer):
    group_image = serializers.ImageField(required=False)
    cover_photo = serializers.ImageField(required=False)
    
    class Meta:
        model = GroupDetail
        fields = ['name', 'type', 'group_image', 'about', 'cover_photo']


class GroupMembershipSerializer(serializers.ModelSerializer):
    member = UserSerializer(read_only=True)
    group = GroupDetailSerializer(read_only=True)
    
    class Meta:
        model = GroupMembership
        fields = ['id', 'group', 'member', 'joined_at', 'is_active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'joined_at', 'created_at', 'updated_at']


# ========== MESSAGE SERIALIZERS ==========

class MessageReadStatusSerializer(serializers.ModelSerializer):
    reader = UserSerializer(read_only=True)
    
    class Meta:
        model = MessageReadStatus
        fields = ['id', 'message', 'reader', 'read', 'read_at']
        read_only_fields = ['id', 'reader']


class MessageSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)
    recipient = UserSerializer(read_only=True)
    group = GroupDetailSerializer(read_only=True)
    is_read = serializers.SerializerMethodField()
    
    class Meta:
        model = Message
        fields = [
            'id', 'group', 'sender', 'recipient', 'content', 'file', 'type',
            'language', 'reel_id', 'video_type', 'has_media', 'is_active',
            'is_read', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'sender', 'has_media', 'created_at', 'updated_at']
    
    def get_is_read(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.get_status_for(request.user)
        return False


class MessageCreateSerializer(serializers.ModelSerializer):
    file = serializers.FileField(required=False)
    recipient = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = Message
        fields = ['group', 'recipient', 'content', 'file', 'type', 'language', 'reel_id', 'video_type']
    
    def validate_recipient(self, value):
        from django_rest_authentication.models import UserModel
        try:
            UserModel.objects.get(id=value, is_active=True)
            return value
        except UserModel.DoesNotExist:
            raise serializers.ValidationError("Recipient not found or inactive.")


class MessageDetailSerializer(MessageSerializer):
    """Detailed message serializer with read status"""
    read_by = MessageReadStatusSerializer(many=True, read_only=True)
    
    class Meta(MessageSerializer.Meta):
        fields = MessageSerializer.Meta.fields + ['read_by']


# ========== USER ACTIVITY SERIALIZERS ==========

class UserActivitySerializer(serializers.ModelSerializer):
    profile = UserSerializer(read_only=True)
    connected_with = UserSerializer(read_only=True)
    
    class Meta:
        model = UserActivity
        fields = ['id', 'profile', 'connected_with', 'last_seen']


class MutedUserSerializer(serializers.ModelSerializer):
    muted_by = UserSerializer(read_only=True)
    muted_user = UserSerializer(read_only=True)
    
    class Meta:
        model = MutedUser
        fields = ['id', 'muted_by', 'muted_user', 'muted_on']


# ========== CALL LOGS SERIALIZER ==========

class CallLogsSerializer(serializers.ModelSerializer):
    caller = UserSerializer(read_only=True)
    receiver = UserSerializer(read_only=True)
    duration = serializers.SerializerMethodField()
    
    class Meta:
        model = CallLogs
        fields = ['id', 'caller', 'receiver', 'room', 'start_time', 'end_time', 'duration']
        read_only_fields = ['id', 'caller', 'receiver', 'start_time']
    
    def get_duration(self, obj):
        if obj.end_time:
            return (obj.end_time - obj.start_time).total_seconds()
        return None


# ========== VIDEO CALL SERIALIZERS ==========

class VideoCallSerializer(serializers.ModelSerializer):
    caller = UserSerializer(read_only=True)
    receiver = UserSerializer(read_only=True)
    duration_formatted = serializers.SerializerMethodField()
    
    class Meta:
        model = VideoCall
        fields = [
            'id', 'caller', 'receiver', 'call_type', 'status', 'room_id', 'session_id',
            'requested_at', 'accepted_at', 'started_at', 'ended_at', 'duration',
            'duration_formatted', 'is_paid_call', 'coins_per_minute', 'total_coins_charged',
            'notes'
        ]
        read_only_fields = ['id', 'caller', 'requested_at']
    
    def get_duration_formatted(self, obj):
        if obj.duration:
            minutes = obj.duration // 60
            seconds = obj.duration % 60
            return f"{minutes:02d}:{seconds:02d}"
        return "00:00"


class VideoCallCreateSerializer(serializers.ModelSerializer):
    receiver_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = VideoCall
        fields = ['receiver_id', 'call_type', 'is_paid_call', 'coins_per_minute', 'notes']
    
    def validate_receiver_id(self, value):
        from django_rest_authentication.models import UserModel
        try:
            UserModel.objects.get(id=value)
            return value
        except UserModel.DoesNotExist:
            raise serializers.ValidationError("Receiver not found.")
    
    def create(self, validated_data):
        receiver_id = validated_data.pop('receiver_id')
        from django_rest_authentication.models import UserModel
        receiver = UserModel.objects.get(id=receiver_id)
        
        # Generate unique room ID
        import uuid
        room_id = str(uuid.uuid4())
        
        return VideoCall.objects.create(
            receiver=receiver,
            room_id=room_id,
            **validated_data
        )


class VideoCallUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating call status"""
    
    class Meta:
        model = VideoCall
        fields = ['status', 'accepted_at', 'started_at', 'ended_at', 'duration', 'notes']
        read_only_fields = ['accepted_at', 'started_at', 'ended_at']


# ========== CALL REQUEST SERIALIZERS ==========

class CallRequestSerializer(serializers.ModelSerializer):
    requester = UserSerializer(read_only=True)
    recipient = UserSerializer(read_only=True)
    
    class Meta:
        model = CallRequest
        fields = [
            'id', 'requester', 'recipient', 'requested_date', 'requested_time',
            'duration_minutes', 'call_type', 'is_paid_call', 'coins_per_minute',
            'status', 'responded_at', 'message', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'requester', 'responded_at', 'created_at', 'updated_at']


class CallRequestCreateSerializer(serializers.ModelSerializer):
    recipient_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = CallRequest
        fields = [
            'recipient_id', 'requested_date', 'requested_time', 'duration_minutes',
            'call_type', 'is_paid_call', 'coins_per_minute', 'message'
        ]
    
    def validate(self, data):
        requested_date = data.get('requested_date')
        requested_time = data.get('requested_time')
        
        if requested_date and requested_time:
            from datetime import datetime, time
            requested_datetime = datetime.combine(requested_date, requested_time)
            if requested_datetime < timezone.now():
                raise serializers.ValidationError("Requested time cannot be in the past.")
        
        return data
    
    def create(self, validated_data):
        recipient_id = validated_data.pop('recipient_id')
        from django_rest_authentication.models import UserModel
        recipient = UserModel.objects.get(id=recipient_id)
        
        return CallRequest.objects.create(
            recipient=recipient,
            **validated_data
        )


class CallRequestUpdateSerializer(serializers.ModelSerializer):
    """Serializer for responding to call requests"""
    
    class Meta:
        model = CallRequest
        fields = ['status', 'responded_at']
        read_only_fields = ['responded_at']


# ========== CALL SESSION SERIALIZERS ==========

class CallSessionSerializer(serializers.ModelSerializer):
    video_call = VideoCallSerializer(read_only=True)
    
    class Meta:
        model = CallSession
        fields = [
            'id', 'video_call', 'session_id', 'room_id', 'caller_connection_id',
            'receiver_connection_id', 'status', 'connected_at', 'disconnected_at',
            'video_quality', 'audio_quality', 'is_recorded', 'recording_url',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'video_call', 'created_at', 'updated_at']


class CallSessionCreateSerializer(serializers.ModelSerializer):
    video_call_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = CallSession
        fields = ['video_call_id', 'room_id', 'is_recorded']
    
    def create(self, validated_data):
        video_call_id = validated_data.pop('video_call_id')
        video_call = VideoCall.objects.get(id=video_call_id)
        
        # Generate unique session ID
        import uuid
        session_id = str(uuid.uuid4())
        
        return CallSession.objects.create(
            video_call=video_call,
            session_id=session_id,
            **validated_data
        )


class CallSessionUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating session status"""
    
    class Meta:
        model = CallSession
        fields = [
            'status', 'caller_connection_id', 'receiver_connection_id',
            'connected_at', 'disconnected_at', 'video_quality', 'audio_quality'
        ]
        read_only_fields = ['connected_at', 'disconnected_at']


# ========== CALL PAYMENT SERIALIZERS ==========

class CallPaymentSerializer(serializers.ModelSerializer):
    video_call = VideoCallSerializer(read_only=True)
    payer = UserSerializer(read_only=True)
    recipient = UserSerializer(read_only=True)
    
    class Meta:
        model = CallPayment
        fields = [
            'id', 'video_call', 'payer', 'recipient', 'coins_amount', 'usd_amount',
            'status', 'processed_at', 'transaction_id', 'payment_method', 'created_at'
        ]
        read_only_fields = ['id', 'payer', 'processed_at', 'created_at']


class CallPaymentCreateSerializer(serializers.ModelSerializer):
    video_call_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = CallPayment
        fields = ['video_call_id', 'coins_amount', 'usd_amount', 'payment_method']
    
    def create(self, validated_data):
        video_call_id = validated_data.pop('video_call_id')
        video_call = VideoCall.objects.get(id=video_call_id)
        
        return CallPayment.objects.create(
            video_call=video_call,
            **validated_data
        )


# ========== CALL RATING SERIALIZERS ==========

class CallRatingSerializer(serializers.ModelSerializer):
    video_call = VideoCallSerializer(read_only=True)
    rater = UserSerializer(read_only=True)
    rated_user = UserSerializer(read_only=True)
    
    class Meta:
        model = CallRating
        fields = [
            'id', 'video_call', 'rater', 'rated_user', 'rating', 'comment',
            'video_quality_rating', 'audio_quality_rating', 'overall_experience_rating',
            'created_at'
        ]
        read_only_fields = ['id', 'rater', 'created_at']


class CallRatingCreateSerializer(serializers.ModelSerializer):
    video_call_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = CallRating
        fields = [
            'video_call_id', 'rating', 'comment', 'video_quality_rating',
            'audio_quality_rating', 'overall_experience_rating'
        ]
    
    def create(self, validated_data):
        video_call_id = validated_data.pop('video_call_id')
        video_call = VideoCall.objects.get(id=video_call_id)
        
        return CallRating.objects.create(
            video_call=video_call,
            **validated_data
        )


# ========== ENHANCED SERIALIZERS ==========

class GroupDetailSerializer(GroupDetailSerializer):
    """Detailed group serializer with members"""
    members = GroupMembershipSerializer(many=True, read_only=True)
    
    class Meta(GroupDetailSerializer.Meta):
        fields = GroupDetailSerializer.Meta.fields + ['members']


class ChatRoomSerializer(serializers.Serializer):
    """Serializer for chat room information"""
    group = GroupDetailSerializer(read_only=True)
    last_message = MessageSerializer(read_only=True)
    unread_count = serializers.SerializerMethodField()
    online_members = serializers.SerializerMethodField()
    
    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Message.objects.filter(
                group=obj['group'],
                created_at__gt=request.user.last_login
            ).exclude(
                read_by__reader=request.user
            ).count()
        return 0
    
    def get_online_members(self, obj):
        # Return online members count
        return UserActivity.objects.filter(
            profile__in=obj['group'].memberships.filter(is_active=True).values_list('member', flat=True),
            last_seen__gte=timezone.now() - timezone.timedelta(minutes=5)
        ).count()


class VideoCallHistorySerializer(serializers.Serializer):
    """Serializer for video call history"""
    calls = VideoCallSerializer(many=True, read_only=True)
    total_calls = serializers.SerializerMethodField()
    total_duration = serializers.SerializerMethodField()
    total_earnings = serializers.SerializerMethodField()
    
    def get_total_calls(self, obj):
        return obj['calls'].count()
    
    def get_total_duration(self, obj):
        return sum(call.duration for call in obj['calls'] if call.duration)
    
    def get_total_earnings(self, obj):
        return sum(call.total_coins_charged for call in obj['calls'])


# ========== UTILITY SERIALIZERS ==========

class UserSearchSerializer(serializers.Serializer):
    """Serializer for user search in chat"""
    query = serializers.CharField(required=False)
    group_id = serializers.IntegerField(required=False)
    online_only = serializers.BooleanField(default=False)
    exclude_muted = serializers.BooleanField(default=True)


class CallScheduleSerializer(serializers.Serializer):
    """Serializer for call scheduling preferences"""
    available_times = serializers.ListField(
        child=serializers.TimeField(),
        required=False
    )
    preferred_duration = serializers.IntegerField(min_value=15, max_value=120, default=30)
    auto_accept_calls = serializers.BooleanField(default=False)
    call_rate_per_minute = serializers.IntegerField(min_value=0, default=0)