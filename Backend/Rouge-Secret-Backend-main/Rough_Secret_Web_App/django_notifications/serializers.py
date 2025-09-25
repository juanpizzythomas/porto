from rest_framework import serializers
from django.utils import timezone
from django_rest_authentication.serializers import UserSerializer

from .models import (
    NotificationType, AdminNotification, Notification, AdminNotificationMapping,
    NotificationPreference, NotificationDelivery, NotificationTemplate, 
    NotificationCampaign, NotificationSchedule, NotificationStats
)


# ========== NOTIFICATION TYPE SERIALIZERS ==========

class NotificationTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationType
        fields = ['id', 'type_name', 'title', 'message', 'content']
        read_only_fields = ['id']


class NotificationTypeCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationType
        fields = ['type_name', 'title', 'message', 'content']
    
    def validate_type_name(self, value):
        if NotificationType.objects.filter(type_name=value).exists():
            raise serializers.ValidationError("Notification type with this name already exists.")
        return value


# ========== NOTIFICATION SERIALIZERS ==========

class NotificationSerializer(serializers.ModelSerializer):
    receiver = UserSerializer(read_only=True)
    sender = UserSerializer(read_only=True)
    type = NotificationTypeSerializer(read_only=True)
    
    class Meta:
        model = Notification
        fields = [
            'id', 'receiver', 'sender', 'type', 'title', 'message',
            'action_required', 'content', 'is_read', 'created_on'
        ]
        read_only_fields = ['id', 'receiver', 'created_on']


class NotificationDetailSerializer(serializers.ModelSerializer):
    """Detailed notification serializer with additional fields"""
    receiver = UserSerializer(read_only=True)
    sender = UserSerializer(read_only=True)
    type = NotificationTypeSerializer(read_only=True)
    
    class Meta:
        model = Notification
        fields = [
            'id', 'receiver', 'sender', 'type', 'title', 'message',
            'action_required', 'content', 'is_read', 'created_on'
        ]
        read_only_fields = ['id', 'receiver', 'created_on']


class NotificationCreateSerializer(serializers.ModelSerializer):
    receiver_id = serializers.IntegerField(write_only=True)
    sender_id = serializers.IntegerField(write_only=True, required=False)
    type_name = serializers.CharField(write_only=True, required=False)
    
    class Meta:
        model = Notification
        fields = [
            'receiver_id', 'sender_id', 'type_name', 'type', 'title', 'message',
            'action_required', 'content'
        ]
    
    def validate_receiver_id(self, value):
        from django_rest_authentication.models import UserModel
        try:
            UserModel.objects.get(id=value)
            return value
        except UserModel.DoesNotExist:
            raise serializers.ValidationError("Receiver not found.")
    
    def validate_sender_id(self, value):
        if value:
            from django_rest_authentication.models import UserModel
            try:
                UserModel.objects.get(id=value)
                return value
            except UserModel.DoesNotExist:
                raise serializers.ValidationError("Sender not found.")
        return value
    
    def validate_type_name(self, value):
        if value:
            try:
                NotificationType.objects.get(type_name=value)
                return value
            except NotificationType.DoesNotExist:
                raise serializers.ValidationError("Notification type not found.")
        return value
    
    def create(self, validated_data):
        receiver_id = validated_data.pop('receiver_id')
        sender_id = validated_data.pop('sender_id', None)
        type_name = validated_data.pop('type_name', None)
        
        from django_rest_authentication.models import UserModel
        receiver = UserModel.objects.get(id=receiver_id)
        sender = UserModel.objects.get(id=sender_id) if sender_id else None
        notification_type = NotificationType.objects.get(type_name=type_name) if type_name else validated_data.get('type')
        
        return Notification.objects.create(
            receiver=receiver,
            sender=sender,
            type=notification_type,
            **validated_data
        )


class NotificationUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating notification (marking as read)"""
    
    class Meta:
        model = Notification
        fields = ['is_read']


class NotificationBulkUpdateSerializer(serializers.Serializer):
    """Serializer for bulk updating notifications"""
    notification_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True
    )
    is_read = serializers.BooleanField(default=True)
    
    def validate_notification_ids(self, value):
        if not value:
            raise serializers.ValidationError("At least one notification ID is required.")
        return value


# ========== NOTIFICATION PREFERENCE SERIALIZERS ==========

class NotificationPreferenceSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = NotificationPreference
        fields = [
            'id', 'user', 'email_notifications', 'push_notifications', 
            'sms_notifications', 'in_app_notifications', 'type_preferences',
            'quiet_hours_enabled', 'quiet_hours_start', 'quiet_hours_end',
            'digest_frequency', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'created_at', 'updated_at']


class NotificationPreferenceCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationPreference
        fields = [
            'email_notifications', 'push_notifications', 'sms_notifications',
            'in_app_notifications', 'type_preferences', 'quiet_hours_enabled',
            'quiet_hours_start', 'quiet_hours_end', 'digest_frequency'
        ]


# ========== NOTIFICATION DELIVERY SERIALIZERS ==========

class NotificationDeliverySerializer(serializers.ModelSerializer):
    notification = NotificationSerializer(read_only=True)
    
    class Meta:
        model = NotificationDelivery
        fields = [
            'id', 'notification', 'channel', 'status', 'sent_at', 'delivered_at',
            'failed_at', 'error_message', 'retry_count', 'external_id',
            'external_response', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class NotificationDeliveryCreateSerializer(serializers.ModelSerializer):
    notification_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = NotificationDelivery
        fields = ['notification_id', 'channel', 'status']
    
    def validate_notification_id(self, value):
        try:
            Notification.objects.get(id=value)
            return value
        except Notification.DoesNotExist:
            raise serializers.ValidationError("Notification not found.")


# ========== NOTIFICATION TEMPLATE SERIALIZERS ==========

class NotificationTemplateSerializer(serializers.ModelSerializer):
    notification_type = NotificationTypeSerializer(read_only=True)
    
    class Meta:
        model = NotificationTemplate
        fields = [
            'id', 'name', 'template_type', 'notification_type', 'subject',
            'title', 'body', 'variables', 'is_active', 'is_default',
            'language', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class NotificationTemplateCreateSerializer(serializers.ModelSerializer):
    notification_type_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = NotificationTemplate
        fields = [
            'name', 'template_type', 'notification_type_id', 'subject',
            'title', 'body', 'variables', 'is_active', 'is_default', 'language'
        ]
    
    def validate_notification_type_id(self, value):
        try:
            NotificationType.objects.get(id=value)
            return value
        except NotificationType.DoesNotExist:
            raise serializers.ValidationError("Notification type not found.")


class NotificationTemplateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationTemplate
        fields = [
            'name', 'subject', 'title', 'body', 'variables', 
            'is_active', 'is_default', 'language'
        ]


# ========== NOTIFICATION CAMPAIGN SERIALIZERS ==========

class NotificationCampaignSerializer(serializers.ModelSerializer):
    template = NotificationTemplateSerializer(read_only=True)
    created_by = UserSerializer(read_only=True)
    
    class Meta:
        model = NotificationCampaign
        fields = [
            'id', 'name', 'description', 'status', 'template', 'target_audience',
            'scheduled_at', 'started_at', 'completed_at', 'total_recipients',
            'sent_count', 'delivered_count', 'failed_count', 'is_test_mode',
            'created_by', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']


class NotificationCampaignCreateSerializer(serializers.ModelSerializer):
    template_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = NotificationCampaign
        fields = [
            'name', 'description', 'template_id', 'target_audience',
            'scheduled_at', 'is_test_mode'
        ]
    
    def validate_template_id(self, value):
        try:
            NotificationTemplate.objects.get(id=value)
            return value
        except NotificationTemplate.DoesNotExist:
            raise serializers.ValidationError("Template not found.")


# ========== NOTIFICATION SCHEDULE SERIALIZERS ==========

class NotificationScheduleSerializer(serializers.ModelSerializer):
    campaign = NotificationCampaignSerializer(read_only=True)
    template = NotificationTemplateSerializer(read_only=True)
    
    class Meta:
        model = NotificationSchedule
        fields = [
            'id', 'name', 'schedule_type', 'is_active', 'start_date', 'end_date',
            'frequency', 'interval_minutes', 'weekdays', 'month_day',
            'campaign', 'template', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class NotificationScheduleCreateSerializer(serializers.ModelSerializer):
    campaign_id = serializers.IntegerField(write_only=True, required=False)
    template_id = serializers.IntegerField(write_only=True, required=False)
    
    class Meta:
        model = NotificationSchedule
        fields = [
            'name', 'schedule_type', 'is_active', 'start_date', 'end_date',
            'frequency', 'interval_minutes', 'weekdays', 'month_day',
            'campaign_id', 'template_id'
        ]
    
    def validate(self, data):
        campaign_id = data.get('campaign_id')
        template_id = data.get('template_id')
        
        if not campaign_id and not template_id:
            raise serializers.ValidationError("Either campaign_id or template_id is required.")
        
        if campaign_id:
            try:
                NotificationCampaign.objects.get(id=campaign_id)
            except NotificationCampaign.DoesNotExist:
                raise serializers.ValidationError("Campaign not found.")
        
        if template_id:
            try:
                NotificationTemplate.objects.get(id=template_id)
            except NotificationTemplate.DoesNotExist:
                raise serializers.ValidationError("Template not found.")
        
        return data


class NotificationScheduleUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationSchedule
        fields = [
            'name', 'is_active', 'start_date', 'end_date', 'frequency',
            'interval_minutes', 'weekdays', 'month_day'
        ]


# ========== NOTIFICATION STATS SERIALIZERS ==========

class NotificationStatsSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationStats
        fields = [
            'id', 'stats_type', 'date', 'total_notifications', 'sent_notifications',
            'delivered_notifications', 'failed_notifications', 'email_sent',
            'push_sent', 'sms_sent', 'in_app_sent', 'type_breakdown',
            'delivery_rate', 'open_rate', 'click_rate', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


# ========== ADMIN NOTIFICATION SERIALIZERS ==========

class AdminNotificationSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)
    
    class Meta:
        model = AdminNotification
        fields = ['id', 'sender', 'created_on']
        read_only_fields = ['id', 'created_on']


class AdminNotificationCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdminNotification
        fields = ['sender']


# ========== ADMIN NOTIFICATION MAPPING SERIALIZERS ==========

class AdminNotificationMappingSerializer(serializers.ModelSerializer):
    admin_notification = AdminNotificationSerializer(read_only=True)
    notification = NotificationSerializer(read_only=True)
    
    class Meta:
        model = AdminNotificationMapping
        fields = ['id', 'admin_notification', 'notification', 'is_sent']
        read_only_fields = ['id']


class AdminNotificationMappingCreateSerializer(serializers.ModelSerializer):
    admin_notification_id = serializers.IntegerField(write_only=True)
    notification_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = AdminNotificationMapping
        fields = ['admin_notification_id', 'notification_id']
    
    def validate(self, data):
        admin_notification_id = data.get('admin_notification_id')
        notification_id = data.get('notification_id')
        
        try:
            AdminNotification.objects.get(id=admin_notification_id)
        except AdminNotification.DoesNotExist:
            raise serializers.ValidationError("Admin notification not found.")
        
        try:
            Notification.objects.get(id=notification_id)
        except Notification.DoesNotExist:
            raise serializers.ValidationError("Notification not found.")
        
        # Check if mapping already exists
        if AdminNotificationMapping.objects.filter(
            admin_notification_id=admin_notification_id,
            notification_id=notification_id
        ).exists():
            raise serializers.ValidationError("Mapping already exists.")
        
        return data
    
    def create(self, validated_data):
        admin_notification_id = validated_data.pop('admin_notification_id')
        notification_id = validated_data.pop('notification_id')
        
        admin_notification = AdminNotification.objects.get(id=admin_notification_id)
        notification = Notification.objects.get(id=notification_id)
        
        return AdminNotificationMapping.objects.create(
            admin_notification=admin_notification,
            notification=notification,
            **validated_data
        )


# ========== ENHANCED NOTIFICATION SERIALIZERS ==========

class UserNotificationListSerializer(serializers.Serializer):
    """Serializer for user's notification list"""
    notifications = NotificationSerializer(many=True, read_only=True)
    unread_count = serializers.SerializerMethodField()
    total_count = serializers.SerializerMethodField()
    
    def get_unread_count(self, obj):
        return obj.get('unread_count', 0)
    
    def get_total_count(self, obj):
        return obj.get('total_count', 0)


class NotificationSummarySerializer(serializers.Serializer):
    """Serializer for notification summary"""
    total_notifications = serializers.IntegerField()
    unread_notifications = serializers.IntegerField()
    action_required_count = serializers.IntegerField()
    recent_notifications = NotificationSerializer(many=True, read_only=True)


class NotificationPreferencesSerializer(serializers.Serializer):
    """Serializer for notification preferences"""
    email_notifications = serializers.BooleanField(default=True)
    push_notifications = serializers.BooleanField(default=True)
    sms_notifications = serializers.BooleanField(default=False)
    notification_types = serializers.ListField(
        child=serializers.CharField(),
        default=list
    )
    quiet_hours_start = serializers.TimeField(required=False, allow_null=True)
    quiet_hours_end = serializers.TimeField(required=False, allow_null=True)


class SystemNotificationSerializer(serializers.Serializer):
    """Serializer for system-wide notifications"""
    title = serializers.CharField()
    message = serializers.CharField()
    notification_type = serializers.CharField()
    priority = serializers.ChoiceField(
        choices=[('low', 'Low'), ('medium', 'Medium'), ('high', 'High'), ('urgent', 'Urgent')],
        default='medium'
    )
    target_users = serializers.ListField(
        child=serializers.IntegerField(),
        required=False
    )
    target_groups = serializers.ListField(
        child=serializers.CharField(),
        required=False
    )
    scheduled_at = serializers.DateTimeField(required=False, allow_null=True)
    expires_at = serializers.DateTimeField(required=False, allow_null=True)


class NotificationTemplateSerializer(serializers.Serializer):
    """Serializer for notification templates"""
    template_name = serializers.CharField()
    template_type = serializers.ChoiceField(
        choices=[('email', 'Email'), ('push', 'Push'), ('sms', 'SMS'), ('in_app', 'In-App')]
    )
    subject = serializers.CharField(required=False)
    message = serializers.CharField()
    variables = serializers.ListField(
        child=serializers.CharField(),
        required=False
    )
    is_active = serializers.BooleanField(default=True)


class NotificationFilterSerializer(serializers.Serializer):
    """Serializer for notification filtering"""
    notification_type = serializers.CharField(required=False)
    is_read = serializers.BooleanField(required=False)
    action_required = serializers.BooleanField(required=False)
    sender = serializers.IntegerField(required=False)
    date_from = serializers.DateTimeField(required=False)
    date_to = serializers.DateTimeField(required=False)
    limit = serializers.IntegerField(min_value=1, max_value=100, default=20)
    offset = serializers.IntegerField(min_value=0, default=0)


class NotificationSearchSerializer(serializers.Serializer):
    """Serializer for notification search"""
    query = serializers.CharField(required=False)
    notification_types = serializers.ListField(
        child=serializers.CharField(),
        required=False
    )
    date_range = serializers.ChoiceField(
        choices=[('today', 'Today'), ('week', 'This Week'), ('month', 'This Month'), ('all', 'All Time')],
        default='all'
    )


class NotificationStatsSerializer(serializers.Serializer):
    """Serializer for notification statistics"""
    total_notifications = serializers.IntegerField()
    unread_notifications = serializers.IntegerField()
    read_notifications = serializers.IntegerField()
    action_required_count = serializers.IntegerField()
    notifications_by_type = serializers.DictField()
    notifications_by_date = serializers.ListField()
    average_response_time = serializers.FloatField(required=False)


class NotificationActivitySerializer(serializers.Serializer):
    """Serializer for notification activity tracking"""
    notification_id = serializers.IntegerField()
    action = serializers.ChoiceField(
        choices=[('sent', 'Sent'), ('delivered', 'Delivered'), ('read', 'Read'), ('clicked', 'Clicked')]
    )
    timestamp = serializers.DateTimeField()
    user_agent = serializers.CharField(required=False)
    ip_address = serializers.CharField(required=False)
    device_info = serializers.DictField(required=False)


class NotificationBulkActionSerializer(serializers.Serializer):
    """Serializer for bulk notification actions"""
    notification_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True
    )
    action = serializers.ChoiceField(
        choices=[('mark_read', 'Mark as Read'), ('mark_unread', 'Mark as Unread'), ('delete', 'Delete')]
    )
    
    def validate_notification_ids(self, value):
        if not value:
            raise serializers.ValidationError("At least one notification ID is required.")
        return value


class NotificationExportSerializer(serializers.Serializer):
    """Serializer for notification export"""
    format = serializers.ChoiceField(
        choices=[('json', 'JSON'), ('csv', 'CSV'), ('xml', 'XML')],
        default='json'
    )
    date_from = serializers.DateTimeField(required=False)
    date_to = serializers.DateTimeField(required=False)
    notification_types = serializers.ListField(
        child=serializers.CharField(),
        required=False
    )
    include_read = serializers.BooleanField(default=True)
    include_unread = serializers.BooleanField(default=True)
