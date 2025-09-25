from rest_framework import serializers
from django.utils import timezone
from django.db import transaction
from django_rest_authentication.serializers import UserSerializer
from django_chat.models import UserActivity

from .models import (
    StreamSession, StreamMessage, StreamReaction, StreamGift, FanRelation,
    StreamWatchSession, StreamerAnalytics, StreamerEarnings, StreamerPayout,
    StreamModeration, StreamReport
)


# ========== STREAM SESSION SERIALIZERS ==========

class StreamSessionSerializer(serializers.ModelSerializer):
    streamer = UserSerializer(read_only=True)
    current_viewers = serializers.SerializerMethodField()
    total_gifts_received = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = StreamSession
        fields = [
            'id', 'streamer', 'title', 'description', 'access_type', 'is_live',
            'started_at', 'ended_at', 'saved_video', 'peak_viewers', 'total_viewers',
            'total_duration', 'total_earnings', 'total_gifts_received', 'stream_quality',
            'is_recorded', 'content_rating', 'requires_age_verification',
            'current_viewers', 'is_following'
        ]
        read_only_fields = [
            'id', 'streamer', 'started_at', 'ended_at', 'peak_viewers', 'total_viewers',
            'total_duration', 'total_earnings', 'total_gifts_received'
        ]
    
    def get_current_viewers(self, obj):
        if obj.is_live:
            return StreamWatchSession.objects.filter(
                stream=obj, ended_at__isnull=True
            ).count()
        return 0
    
    def get_total_gifts_received(self, obj):
        return obj.gifts.count()
    
    def get_is_following(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return FanRelation.objects.filter(
                streamer=obj.streamer, fan=request.user
            ).exists()
        return False


class StreamSessionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StreamSession
        fields = [
            'title', 'description', 'access_type', 'stream_quality', 'is_recorded',
            'content_rating', 'requires_age_verification'
        ]
    
    def validate(self, data):
        # Check age verification for NSFW content
        if data.get('content_rating') in ['mature', 'nsfw'] or data.get('requires_age_verification'):
            request = self.context.get('request')
            if request and request.user.is_authenticated:
                if not request.user.is_age_verified:
                    raise serializers.ValidationError("Age verification required for NSFW content.")
        
        return data


class StreamSessionUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating stream session"""
    
    class Meta:
        model = StreamSession
        fields = [
            'title', 'description', 'access_type', 'is_live', 'ended_at',
            'saved_video', 'peak_viewers', 'total_viewers', 'total_duration',
            'total_earnings', 'total_gifts_received'
        ]
        read_only_fields = ['peak_viewers', 'total_viewers', 'total_duration', 'total_earnings']


# ========== STREAM MESSAGE SERIALIZERS ==========

class StreamMessageSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)

    class Meta:
        model = StreamMessage
        fields = [
            'id', 'stream', 'sender', 'message', 'sent_at', 'is_paid_message', 'coins_spent'
        ]
        read_only_fields = ['id', 'sender', 'sent_at']


class StreamMessageCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StreamMessage
        fields = ['stream', 'message', 'is_paid_message', 'coins_spent']


# ========== STREAM REACTION SERIALIZERS ==========

class StreamReactionSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = StreamReaction
        fields = ['id', 'stream', 'user', 'reaction', 'reacted_at']
        read_only_fields = ['id', 'user', 'reacted_at']


class StreamReactionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StreamReaction
        fields = ['stream', 'reaction']


# ========== STREAM GIFT SERIALIZERS ==========

class StreamGiftSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)

    class Meta:
        model = StreamGift
        fields = [
            'id', 'stream', 'sender', 'amount', 'sent_at', 'gift_type', 'message', 'transaction_id'
        ]
        read_only_fields = ['id', 'sender', 'sent_at']


class StreamGiftCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StreamGift
        fields = ['stream', 'amount', 'gift_type', 'message']


# ========== FAN RELATION SERIALIZERS ==========

class FanRelationSerializer(serializers.ModelSerializer):
    streamer = UserSerializer(read_only=True)
    fan = UserSerializer(read_only=True)

    class Meta:
        model = FanRelation
        fields = [
            'id', 'streamer', 'fan', 'followed_at', 'fan_level', 'total_support'
        ]
        read_only_fields = ['id', 'followed_at']


class FanRelationCreateSerializer(serializers.ModelSerializer):
    streamer_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = FanRelation
        fields = ['streamer_id']
    
    def validate_streamer_id(self, value):
        from django_rest_authentication.models import UserModel
        try:
            UserModel.objects.get(id=value)
            return value
        except UserModel.DoesNotExist:
            raise serializers.ValidationError("Streamer not found.")
    
    def create(self, validated_data):
        streamer_id = validated_data.pop('streamer_id')
        from django_rest_authentication.models import UserModel
        streamer = UserModel.objects.get(id=streamer_id)
        
        return FanRelation.objects.create(
            streamer=streamer,
            **validated_data
        )


# ========== STREAM WATCH SESSION SERIALIZERS ==========

class StreamWatchSessionSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    stream = StreamSessionSerializer(read_only=True)
    watch_duration_formatted = serializers.SerializerMethodField()
    
    class Meta:
        model = StreamWatchSession
        fields = [
            'id', 'user', 'stream', 'started_at', 'ended_at', 'coins_deducted',
            'watch_duration', 'quality_watched', 'messages_sent', 'reactions_sent',
            'gifts_sent', 'watch_duration_formatted'
        ]
        read_only_fields = ['id', 'user', 'started_at', 'ended_at']
    
    def get_watch_duration_formatted(self, obj):
        if obj.watch_duration:
            hours = obj.watch_duration // 3600
            minutes = (obj.watch_duration % 3600) // 60
            seconds = obj.watch_duration % 60
            if hours > 0:
                return f"{hours:02d}:{minutes:02d}:{seconds:02d}"
            return f"{minutes:02d}:{seconds:02d}"
        return "00:00"


class StreamWatchSessionCreateSerializer(serializers.ModelSerializer):
    stream_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = StreamWatchSession
        fields = ['stream_id', 'quality_watched']
    
    def validate_stream_id(self, value):
        try:
            StreamSession.objects.get(id=value, is_live=True)
            return value
        except StreamSession.DoesNotExist:
            raise serializers.ValidationError("Live stream not found.")
    
    def create(self, validated_data):
        stream_id = validated_data.pop('stream_id')
        stream = StreamSession.objects.get(id=stream_id)
        
        return StreamWatchSession.objects.create(
            stream=stream,
            **validated_data
        )


# ========== STREAMER ANALYTICS SERIALIZERS ==========

class StreamerAnalyticsSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = StreamerAnalytics
        fields = [
            'id', 'user', 'total_streams', 'total_stream_time', 'total_viewers',
            'total_fans', 'total_earnings', 'monthly_earnings', 'weekly_earnings',
            'total_gifts_received', 'total_messages_received', 'total_reactions_received',
            'average_viewers_per_stream', 'average_stream_duration', 'engagement_rate',
            'last_updated'
        ]
        read_only_fields = ['id', 'user', 'last_updated']


class StreamerAnalyticsUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating analytics"""
    
    class Meta:
        model = StreamerAnalytics
        fields = [
            'total_streams', 'total_stream_time', 'total_viewers', 'total_fans',
            'total_earnings', 'monthly_earnings', 'weekly_earnings',
            'total_gifts_received', 'total_messages_received', 'total_reactions_received',
            'average_viewers_per_stream', 'average_stream_duration', 'engagement_rate'
        ]


# ========== STREAMER EARNINGS SERIALIZERS ==========

class StreamerEarningsSerializer(serializers.ModelSerializer):
    streamer = UserSerializer(read_only=True)
    stream = StreamSessionSerializer(read_only=True)
    
    class Meta:
        model = StreamerEarnings
        fields = [
            'id', 'streamer', 'stream', 'earning_type', 'coins_amount', 'usd_value',
            'transaction', 'is_paid_out', 'paid_out_at', 'created_at'
        ]
        read_only_fields = ['id', 'streamer', 'transaction', 'is_paid_out', 'paid_out_at', 'created_at']


class StreamerEarningsCreateSerializer(serializers.ModelSerializer):
    stream_id = serializers.IntegerField(required=False, write_only=True)
    
    class Meta:
        model = StreamerEarnings
        fields = ['stream_id', 'earning_type', 'coins_amount', 'usd_value']
    
    def create(self, validated_data):
        stream_id = validated_data.pop('stream_id', None)
        stream = None
        if stream_id:
            stream = StreamSession.objects.get(id=stream_id)
        
        return StreamerEarnings.objects.create(
            stream=stream,
            **validated_data
        )


# ========== STREAMER PAYOUT SERIALIZERS ==========

class StreamerPayoutSerializer(serializers.ModelSerializer):
    streamer = UserSerializer(read_only=True)
    included_earnings = StreamerEarningsSerializer(many=True, read_only=True)
    
    class Meta:
        model = StreamerPayout
        fields = [
            'id', 'streamer', 'coins_amount', 'usd_amount', 'payout_method',
            'status', 'requested_at', 'processed_at', 'transaction_id',
            'payout_reference', 'included_earnings'
        ]
        read_only_fields = ['id', 'streamer', 'requested_at', 'processed_at']


class StreamerPayoutCreateSerializer(serializers.ModelSerializer):
    earning_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True
    )
    
    class Meta:
        model = StreamerPayout
        fields = ['coins_amount', 'usd_amount', 'payout_method', 'earning_ids']
    
    def create(self, validated_data):
        earning_ids = validated_data.pop('earning_ids')
        
        with transaction.atomic():
            payout = StreamerPayout.objects.create(**validated_data)
            
            # Add included earnings
            earnings = StreamerEarnings.objects.filter(
                id__in=earning_ids,
                streamer=payout.streamer,
                is_paid_out=False
            )
            payout.included_earnings.set(earnings)
            
            # Mark earnings as paid out
            earnings.update(is_paid_out=True, paid_out_at=timezone.now())
        
        return payout


# ========== STREAM MODERATION SERIALIZERS ==========

class StreamModerationSerializer(serializers.ModelSerializer):
    stream = StreamSessionSerializer(read_only=True)
    moderator = UserSerializer(read_only=True)
    target_user = UserSerializer(read_only=True)
    
    class Meta:
        model = StreamModeration
        fields = [
            'id', 'stream', 'moderator', 'target_user', 'action', 'reason',
            'duration_minutes', 'created_at', 'expires_at', 'is_active'
        ]
        read_only_fields = ['id', 'moderator', 'created_at']


class StreamModerationCreateSerializer(serializers.ModelSerializer):
    target_user_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = StreamModeration
        fields = ['stream', 'target_user_id', 'action', 'reason', 'duration_minutes']
    
    def validate_target_user_id(self, value):
        from django_rest_authentication.models import UserModel
        try:
            UserModel.objects.get(id=value)
            return value
        except UserModel.DoesNotExist:
            raise serializers.ValidationError("Target user not found.")
    
    def create(self, validated_data):
        target_user_id = validated_data.pop('target_user_id')
        from django_rest_authentication.models import UserModel
        target_user = UserModel.objects.get(id=target_user_id)
        
        # Set expiry for timeouts
        duration_minutes = validated_data.get('duration_minutes')
        if duration_minutes and validated_data.get('action') == 'timeout':
            validated_data['expires_at'] = timezone.now() + timezone.timedelta(minutes=duration_minutes)
        
        return StreamModeration.objects.create(
            target_user=target_user,
            **validated_data
        )


# ========== STREAM REPORT SERIALIZERS ==========

class StreamReportSerializer(serializers.ModelSerializer):
    stream = StreamSessionSerializer(read_only=True)
    reporter = UserSerializer(read_only=True)
    resolved_by = UserSerializer(read_only=True)
    
    class Meta:
        model = StreamReport
        fields = [
            'id', 'stream', 'reporter', 'report_type', 'description', 'is_resolved',
            'resolved_by', 'resolution_notes', 'created_at', 'resolved_at'
        ]
        read_only_fields = ['id', 'reporter', 'created_at']


class StreamReportCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StreamReport
        fields = ['stream', 'report_type', 'description']


class StreamReportUpdateSerializer(serializers.ModelSerializer):
    """Serializer for resolving reports"""
    
    class Meta:
        model = StreamReport
        fields = ['is_resolved', 'resolution_notes', 'resolved_at']
        read_only_fields = ['resolved_at']


# ========== ENHANCED SERIALIZERS ==========

class StreamSessionDetailSerializer(StreamSessionSerializer):
    """Detailed stream session with all related data"""
    messages = StreamMessageSerializer(many=True, read_only=True)
    reactions = StreamReactionSerializer(many=True, read_only=True)
    gifts = StreamGiftSerializer(many=True, read_only=True)
    watch_sessions = StreamWatchSessionSerializer(many=True, read_only=True)
    
    class Meta(StreamSessionSerializer.Meta):
        fields = StreamSessionSerializer.Meta.fields + ['messages', 'reactions', 'gifts', 'watch_sessions']


class StreamerDashboardSerializer(serializers.Serializer):
    """Serializer for streamer dashboard data"""
    analytics = StreamerAnalyticsSerializer(read_only=True)
    recent_streams = StreamSessionSerializer(many=True, read_only=True)
    recent_earnings = StreamerEarningsSerializer(many=True, read_only=True)
    pending_payouts = StreamerPayoutSerializer(many=True, read_only=True)
    total_fans = serializers.SerializerMethodField()
    online_fans = serializers.SerializerMethodField()
    
    def get_total_fans(self, obj):
        return obj['analytics'].total_fans if obj.get('analytics') else 0
    
    def get_online_fans(self, obj):
        # Return count of online fans
        if obj.get('analytics'):
            return UserActivity.objects.filter(
                profile__in=FanRelation.objects.filter(
                    streamer=obj['analytics'].user
                ).values_list('fan', flat=True),
                last_seen__gte=timezone.now() - timezone.timedelta(minutes=5)
            ).count()
        return 0


class LiveStreamsSerializer(serializers.Serializer):
    """Serializer for live streams listing"""
    streams = StreamSessionSerializer(many=True, read_only=True)
    total_streams = serializers.SerializerMethodField()
    total_viewers = serializers.SerializerMethodField()
    
    def get_total_streams(self, obj):
        return obj['streams'].count()
    
    def get_total_viewers(self, obj):
        return sum(stream.total_viewers for stream in obj['streams'])


class StreamSearchSerializer(serializers.Serializer):
    """Serializer for stream search and filtering"""
    query = serializers.CharField(required=False)
    streamer = serializers.IntegerField(required=False)
    access_type = serializers.ChoiceField(
        choices=[('public', 'Public'), ('fans', 'Fans Only')],
        required=False
    )
    content_rating = serializers.ChoiceField(
        choices=[('general', 'General'), ('teen', 'Teen'), ('mature', 'Mature'), ('nsfw', 'NSFW')],
        required=False
    )
    is_live = serializers.BooleanField(required=False)
    min_viewers = serializers.IntegerField(required=False)
    max_viewers = serializers.IntegerField(required=False)


class StreamStatsSerializer(serializers.Serializer):
    """Serializer for stream statistics"""
    total_streams = serializers.IntegerField()
    total_stream_time = serializers.IntegerField()
    total_viewers = serializers.IntegerField()
    total_earnings = serializers.IntegerField()
    average_viewers_per_stream = serializers.FloatField()
    average_stream_duration = serializers.FloatField()
    engagement_rate = serializers.FloatField()
    top_streams = StreamSessionSerializer(many=True, read_only=True)
