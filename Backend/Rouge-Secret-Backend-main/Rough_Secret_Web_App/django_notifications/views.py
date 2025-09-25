from rest_framework.generics import ListAPIView, CreateAPIView, UpdateAPIView, get_object_or_404, DestroyAPIView, \
    RetrieveUpdateDestroyAPIView, RetrieveAPIView, RetrieveUpdateAPIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.db import transaction
from django.utils import timezone
from django.db.models import Q, Count, Sum, Avg
from django.core.paginator import Paginator
from django_rest_authentication.utils import create_notification, send_bulk_notifications
from django_rest_authentication.exceptions import *

from .models import (
    Notification, NotificationType, NotificationPreference, NotificationDelivery,
    NotificationTemplate, NotificationCampaign, NotificationSchedule, NotificationStats
)
from .serializers import *
from django_rest_authentication.serializers import UserSerializer


# ========== NOTIFICATION APIs ==========

class NotificationListView(ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        
        # Get notifications for user
        queryset = Notification.objects.filter(
            recipient=user,
            is_active=True
        ).select_related('sender', 'recipient').order_by('-created_at')
        
        # Apply filters
        notification_type = self.request.query_params.get('type')
        if notification_type:
            queryset = queryset.filter(notification_type=notification_type)
        
        is_read = self.request.query_params.get('is_read')
        if is_read is not None:
            queryset = queryset.filter(is_read=is_read.lower() == 'true')
        
        priority = self.request.query_params.get('priority')
        if priority:
            queryset = queryset.filter(priority=priority)
        
        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        
        # Get unread count
        unread_count = Notification.objects.filter(
            recipient=request.user,
            is_read=False,
            is_active=True
        ).count()
        
        return create_200_response("Notifications retrieved", {
            'notifications': serializer.data,
            'unread_count': unread_count,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class NotificationDetailView(RetrieveAPIView):
    serializer_class = NotificationDetailSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Notification.objects.filter(
            recipient=self.request.user,
            is_active=True
        ).select_related('sender', 'recipient')

    def get(self, request, *args, **kwargs):
        notification = self.get_object()
        
        # Mark as read if not already read
        if not notification.is_read:
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save()
        
        serializer = self.get_serializer(notification, context={'request': request})
        return create_200_response("Notification details retrieved", serializer.data)


class NotificationMarkReadView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        notification_ids = request.data.get('notification_ids', [])
        mark_all = request.data.get('mark_all', False)
        
        if mark_all:
            # Mark all notifications as read
            updated_count = Notification.objects.filter(
                recipient=request.user,
                is_read=False,
                is_active=True
            ).update(
                is_read=True,
                read_at=timezone.now()
            )
            return create_200_response(f"Marked {updated_count} notifications as read")
        
        elif notification_ids:
            # Mark specific notifications as read
            updated_count = Notification.objects.filter(
                id__in=notification_ids,
                recipient=request.user,
                is_active=True
            ).update(
                is_read=True,
                read_at=timezone.now()
            )
            return create_200_response(f"Marked {updated_count} notifications as read")
        
        else:
            return create_400_response(message="Either notification_ids or mark_all is required")


class NotificationDeleteView(DestroyAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user, is_active=True)

    def destroy(self, request, *args, **kwargs):
        notification = self.get_object()
        notification.is_active = False
        notification.save()
        return create_200_response("Notification deleted successfully")


class NotificationUnreadCountView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        unread_count = Notification.objects.filter(
            recipient=request.user,
            is_read=False,
            is_active=True
        ).count()
        
        return create_200_response("Unread count retrieved", {
            'unread_count': unread_count
        })


# ========== NOTIFICATION PREFERENCES APIs ==========

class NotificationPreferenceView(RetrieveUpdateAPIView):
    serializer_class = NotificationPreferenceSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_object(self):
        preference, created = NotificationPreference.objects.get_or_create(
            user=self.request.user,
            defaults={
                'email_notifications': True,
                'push_notifications': True,
                'sms_notifications': False,
                'in_app_notifications': True
            }
        )
        return preference

    def get(self, request, *args, **kwargs):
        preference = self.get_object()
        serializer = self.get_serializer(preference)
        return create_200_response("Notification preferences retrieved", serializer.data)

    def patch(self, request, *args, **kwargs):
        preference = self.get_object()
        serializer = self.get_serializer(preference, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Notification preferences updated", serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class NotificationTypePreferenceView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        """Get preferences for different notification types"""
        user = request.user
        preferences = {}
        
        # Get all notification types and their preferences
        notification_types = [
            'new_follower', 'new_message', 'new_like', 'new_comment',
            'stream_started', 'gift_received', 'payment_successful',
            'subscription_renewal', 'system_alert', 'promotional'
        ]
        
        for notification_type in notification_types:
            preference, created = NotificationPreference.objects.get_or_create(
                user=user,
                notification_type=notification_type,
                defaults={
                    'email_enabled': True,
                    'push_enabled': True,
                    'sms_enabled': False,
                    'in_app_enabled': True
                }
            )
            preferences[notification_type] = {
                'email_enabled': preference.email_enabled,
                'push_enabled': preference.push_enabled,
                'sms_enabled': preference.sms_enabled,
                'in_app_enabled': preference.in_app_enabled
            }
        
        return create_200_response("Notification type preferences retrieved", preferences)

    def post(self, request):
        """Update preferences for specific notification types"""
        notification_type = request.data.get('notification_type')
        preferences = request.data.get('preferences', {})
        
        if not notification_type:
            return create_400_response(message="Notification type is required")
        
        preference, created = NotificationPreference.objects.get_or_create(
            user=request.user,
            notification_type=notification_type,
            defaults={
                'email_enabled': True,
                'push_enabled': True,
                'sms_enabled': False,
                'in_app_enabled': True
            }
        )
        
        # Update preferences
        for key, value in preferences.items():
            if hasattr(preference, key):
                setattr(preference, key, value)
        
        preference.save()
        
        return create_200_response("Notification type preferences updated", {
            'notification_type': notification_type,
            'preferences': {
                'email_enabled': preference.email_enabled,
                'push_enabled': preference.push_enabled,
                'sms_enabled': preference.sms_enabled,
                'in_app_enabled': preference.in_app_enabled
            }
        })


# ========== NOTIFICATION DELIVERY APIs ==========

class NotificationDeliveryStatusView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        """Get delivery status of recent notifications"""
        user = request.user
        
        # Get recent notifications with delivery status
        recent_notifications = Notification.objects.filter(
            recipient=user,
            created_at__gte=timezone.now() - timezone.timedelta(days=7)
        ).select_related('delivery').order_by('-created_at')[:20]
        
        delivery_stats = {
            'total_sent': recent_notifications.count(),
            'delivered': recent_notifications.filter(delivery__status='delivered').count(),
            'failed': recent_notifications.filter(delivery__status='failed').count(),
            'pending': recent_notifications.filter(delivery__status='pending').count()
        }
        
        return create_200_response("Delivery status retrieved", {
            'delivery_stats': delivery_stats,
            'recent_notifications': NotificationSerializer(recent_notifications, many=True).data
        })


class NotificationRetryView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        """Retry failed notification delivery"""
        notification_id = request.data.get('notification_id')
        
        if not notification_id:
            return create_400_response(message="Notification ID is required")
        
        try:
            notification = Notification.objects.get(
                id=notification_id,
                recipient=request.user
            )
            
            # Check if delivery failed
            if notification.delivery and notification.delivery.status == 'failed':
                # Retry delivery
                try:
                    if notification.delivery.channel == 'email':
                        send_email_notification(notification)
                    elif notification.delivery.channel == 'push':
                        send_push_notification(notification)
                    
                    notification.delivery.status = 'delivered'
                    notification.delivery.delivered_at = timezone.now()
                    notification.delivery.save()
                    
                    return create_200_response("Notification delivery retried successfully")
                    
                except Exception as e:
                    notification.delivery.status = 'failed'
                    notification.delivery.error_message = str(e)
                    notification.delivery.save()
                    
                    return create_400_response(message=f"Delivery retry failed: {str(e)}")
            else:
                return create_400_response(message="Notification delivery did not fail")
                
        except Notification.DoesNotExist:
            return create_400_response(message="Notification not found")


# ========== NOTIFICATION TEMPLATE APIs ==========

class NotificationTemplateListView(ListAPIView):
    serializer_class = NotificationTemplateSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return NotificationTemplate.objects.filter(is_active=True).order_by('name')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Notification templates retrieved", serializer.data)


class NotificationTemplateCreateView(CreateAPIView):
    serializer_class = NotificationTemplateCreateSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            template = serializer.save()
            return create_200_response("Notification template created successfully", NotificationTemplateSerializer(template).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class NotificationTemplateUpdateView(UpdateAPIView):
    serializer_class = NotificationTemplateUpdateSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return NotificationTemplate.objects.filter(is_active=True)

    def update(self, request, *args, **kwargs):
        template = self.get_object()
        serializer = self.get_serializer(template, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Notification template updated successfully", NotificationTemplateSerializer(template).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== NOTIFICATION CAMPAIGN APIs ==========

class NotificationCampaignListView(ListAPIView):
    serializer_class = NotificationCampaignSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return NotificationCampaign.objects.all().order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Notification campaigns retrieved", serializer.data)


class NotificationCampaignCreateView(CreateAPIView):
    serializer_class = NotificationCampaignCreateSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            campaign = serializer.save(created_by=request.user)
            return create_200_response("Notification campaign created successfully", NotificationCampaignSerializer(campaign).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class NotificationCampaignDetailView(RetrieveUpdateAPIView):
    serializer_class = NotificationCampaignSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return NotificationCampaign.objects.all()

    def get(self, request, *args, **kwargs):
        campaign = self.get_object()
        serializer = self.get_serializer(campaign)
        return create_200_response("Campaign details retrieved", serializer.data)

    def update(self, request, *args, **kwargs):
        campaign = self.get_object()
        serializer = self.get_serializer(campaign, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Campaign updated successfully", serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class NotificationCampaignSendView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        """Send a notification campaign"""
        campaign_id = request.data.get('campaign_id')
        
        if not campaign_id:
            return create_400_response(message="Campaign ID is required")
        
        try:
            campaign = NotificationCampaign.objects.get(id=campaign_id)
        except NotificationCampaign.DoesNotExist:
            return create_400_response(message="Campaign not found")
        
        if campaign.status != 'draft':
            return create_400_response(message="Only draft campaigns can be sent")
        
        # Get target users based on campaign criteria
        target_users = self._get_target_users(campaign)
        
        if not target_users:
            return create_400_response(message="No users match the campaign criteria")
        
        # Send notifications
        sent_count = 0
        for user in target_users:
            try:
                notification = Notification.objects.create(
                    recipient=user,
                    title=campaign.title,
                    message=campaign.message,
                    notification_type='campaign',
                    priority=campaign.priority,
                    campaign=campaign
                )
                
                # Send through configured channels
                if campaign.send_email and user.notification_preferences.email_notifications:
                    send_email_notification(notification)
                
                if campaign.send_push and user.notification_preferences.push_notifications:
                    send_push_notification(notification)
                
                sent_count += 1
                
            except Exception as e:
                # Log error but continue with other users
                continue
        
        # Update campaign status
        campaign.status = 'sent'
        campaign.sent_at = timezone.now()
        campaign.recipient_count = sent_count
        campaign.save()
        
        return create_200_response(f"Campaign sent to {sent_count} users successfully")

    def _get_target_users(self, campaign):
        """Get target users based on campaign criteria"""
        from django_rest_authentication.models import UserModel
        
        users = UserModel.objects.filter(is_active=True)
        
        # Apply filters based on campaign criteria
        if campaign.target_gender:
            users = users.filter(gender=campaign.target_gender)
        
        if campaign.target_location:
            users = users.filter(location__icontains=campaign.target_location)
        
        if campaign.target_age_min:
            users = users.filter(age__gte=campaign.target_age_min)
        
        if campaign.target_age_max:
            users = users.filter(age__lte=campaign.target_age_max)
        
        if campaign.target_verified_only:
            users = users.filter(is_verified=True)
        
        return users


# ========== NOTIFICATION SCHEDULE APIs ==========

class NotificationScheduleListView(ListAPIView):
    serializer_class = NotificationScheduleSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return NotificationSchedule.objects.all().order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Notification schedules retrieved", serializer.data)


class NotificationScheduleCreateView(CreateAPIView):
    serializer_class = NotificationScheduleCreateSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            schedule = serializer.save(created_by=request.user)
            return create_200_response("Notification schedule created successfully", NotificationScheduleSerializer(schedule).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class NotificationScheduleUpdateView(UpdateAPIView):
    serializer_class = NotificationScheduleUpdateSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return NotificationSchedule.objects.all()

    def update(self, request, *args, **kwargs):
        schedule = self.get_object()
        serializer = self.get_serializer(schedule, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Notification schedule updated successfully", NotificationScheduleSerializer(schedule).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== NOTIFICATION STATISTICS APIs ==========

class NotificationStatsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        """Get notification statistics"""
        # Overall stats
        total_notifications = Notification.objects.count()
        total_delivered = Notification.objects.filter(delivery__status='delivered').count()
        total_failed = Notification.objects.filter(delivery__status='failed').count()
        
        # Recent stats (last 30 days)
        thirty_days_ago = timezone.now() - timezone.timedelta(days=30)
        recent_notifications = Notification.objects.filter(created_at__gte=thirty_days_ago)
        
        # Daily stats
        daily_stats = recent_notifications.extra(
            select={'day': 'date(created_at)'}
        ).values('day').annotate(
            count=Count('id'),
            delivered=Count('id', filter=Q(delivery__status='delivered')),
            failed=Count('id', filter=Q(delivery__status='failed'))
        ).order_by('day')
        
        # Notification type breakdown
        type_stats = recent_notifications.values('notification_type').annotate(
            count=Count('id')
        ).order_by('-count')
        
        # Channel delivery stats
        channel_stats = NotificationDelivery.objects.filter(
            created_at__gte=thirty_days_ago
        ).values('channel').annotate(
            total=Count('id'),
            delivered=Count('id', filter=Q(status='delivered')),
            failed=Count('id', filter=Q(status='failed'))
        )
        
        stats = {
            'overall': {
                'total_notifications': total_notifications,
                'total_delivered': total_delivered,
                'total_failed': total_failed,
                'delivery_rate': (total_delivered / total_notifications * 100) if total_notifications > 0 else 0
            },
            'recent': {
                'total_notifications': recent_notifications.count(),
                'daily_stats': list(daily_stats),
                'type_breakdown': list(type_stats),
                'channel_stats': list(channel_stats)
            }
        }
        
        return create_200_response("Notification statistics retrieved", stats)


# ========== USER NOTIFICATION SETTINGS APIs ==========

class UserNotificationSettingsView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        """Get comprehensive notification settings for user"""
        user = request.user
        
        # Get general preferences
        general_preferences = NotificationPreference.objects.filter(
            user=user,
            notification_type__isnull=True
        ).first()
        
        if not general_preferences:
            general_preferences = NotificationPreference.objects.create(
                user=user,
                email_notifications=True,
                push_notifications=True,
                sms_notifications=False,
                in_app_notifications=True
            )
        
        # Get type-specific preferences
        type_preferences = {}
        notification_types = [
            'new_follower', 'new_message', 'new_like', 'new_comment',
            'stream_started', 'gift_received', 'payment_successful',
            'subscription_renewal', 'system_alert', 'promotional'
        ]
        
        for notification_type in notification_types:
            preference = NotificationPreference.objects.filter(
                user=user,
                notification_type=notification_type
            ).first()
            
            if preference:
                type_preferences[notification_type] = {
                    'email_enabled': preference.email_enabled,
                    'push_enabled': preference.push_enabled,
                    'sms_enabled': preference.sms_enabled,
                    'in_app_enabled': preference.in_app_enabled
                }
            else:
                # Default preferences
                type_preferences[notification_type] = {
                    'email_enabled': True,
                    'push_enabled': True,
                    'sms_enabled': False,
                    'in_app_enabled': True
                }
        
        return create_200_response("Notification settings retrieved", {
            'general_preferences': {
                'email_notifications': general_preferences.email_notifications,
                'push_notifications': general_preferences.push_notifications,
                'sms_notifications': general_preferences.sms_notifications,
                'in_app_notifications': general_preferences.in_app_notifications
            },
            'type_preferences': type_preferences
        })

    def post(self, request):
        """Update notification settings"""
        user = request.user
        general_preferences = request.data.get('general_preferences', {})
        type_preferences = request.data.get('type_preferences', {})
        
        # Update general preferences
        if general_preferences:
            pref, created = NotificationPreference.objects.get_or_create(
                user=user,
                notification_type__isnull=True,
                defaults=general_preferences
            )
            if not created:
                for key, value in general_preferences.items():
                    setattr(pref, key, value)
                pref.save()
        
        # Update type-specific preferences
        for notification_type, preferences in type_preferences.items():
            pref, created = NotificationPreference.objects.get_or_create(
                user=user,
                notification_type=notification_type,
                defaults=preferences
            )
            if not created:
                for key, value in preferences.items():
                    setattr(pref, key, value)
                pref.save()
        
        return create_200_response("Notification settings updated successfully")
