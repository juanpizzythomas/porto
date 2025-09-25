from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Match
from django_chat.models import GroupDetail, GroupMembership
from django_rest_authentication.models import UserModel

@receiver(post_save, sender=Match)
def create_match_chat_group(sender, instance, created, **kwargs):
    """Create a chat group when users match"""
    if created:
        # Create a private chat group for the match
        group = GroupDetail.objects.create(
            name=f"Match: {instance.user1.username} & {instance.user2.username}",
            type='chat',
            about=f"Private chat between {instance.user1.username} and {instance.user2.username}",
            is_active=True
        )
        
        # Add both users to the group
        GroupMembership.objects.create(
            group=group,
            member=instance.user1,
            is_active=True
        )
        GroupMembership.objects.create(
            group=group,
            member=instance.user2,
            is_active=True
        )
        
        # Store the group reference in the match (optional)
        instance.chat_group = group
        instance.save(update_fields=['chat_group'])

@receiver(post_save, sender=Match)
def send_match_notification(sender, instance, created, **kwargs):
    """Send notification to both users when they match"""
    if created:
        from django_notifications.models import Notification, NotificationType
        
        # Get or create match notification type
        match_type, created_type = NotificationType.objects.get_or_create(
            type_name='match',
            defaults={
                'title': 'New Match!',
                'message': 'You have a new match!'
            }
        )
        
        # Notify user1
        Notification.objects.create(
            receiver=instance.user1,
            sender=instance.user2,
            type=match_type,
            title="New Match!",
            message=f"You matched with {instance.user2.username}!",
            is_read=False
        )
        
        # Notify user2
        Notification.objects.create(
            receiver=instance.user2,
            sender=instance.user1,
            type=match_type,
            title="New Match!",
            message=f"You matched with {instance.user1.username}!",
            is_read=False
        ) 