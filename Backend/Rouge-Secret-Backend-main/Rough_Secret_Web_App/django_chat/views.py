from rest_framework.generics import ListAPIView, CreateAPIView, UpdateAPIView, get_object_or_404, DestroyAPIView, \
    RetrieveUpdateDestroyAPIView, RetrieveAPIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.db import transaction
from django.utils import timezone
from django.db.models import Q, Count, Sum
from django.core.paginator import Paginator
from django_rest_authentication.utils import deduct_coins_from_wallet, add_coins_to_wallet
from django_rest_authentication.exceptions import *
from django_rest_authentication.models import UserModel

from .models import (
    GroupDetail, GroupMembership, Message, MessageReadStatus, UserActivity,
    MutedUser, CallLogs, VideoCall, CallRequest, CallSession, CallPayment, CallRating
)
from .serializers import *
from django_rest_authentication.serializers import UserSerializer


# ========== GROUP APIs ==========

class GroupListView(ListAPIView):
    serializer_class = GroupDetailSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        
        # Get groups user is member of
        user_groups = GroupMembership.objects.filter(
            member=user,
            is_active=True
        ).values_list('group', flat=True)
        
        return GroupDetail.objects.filter(
            id__in=user_groups,
            is_active=True
        ).select_related('created_by').prefetch_related('memberships')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={'request': request})
        return create_200_response("Groups retrieved successfully", serializer.data)


class GroupDiscoverView(ListAPIView):
    serializer_class = GroupDetailSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        
        # Get groups user is NOT member of (for discovery)
        user_groups = GroupMembership.objects.filter(
            member=user,
            is_active=True
        ).values_list('group', flat=True)
        
        return GroupDetail.objects.filter(
            is_active=True
        ).exclude(
            id__in=user_groups
        ).select_related('created_by').prefetch_related('memberships')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={'request': request})
        return create_200_response("Discoverable groups retrieved successfully", serializer.data)


class GroupCreateView(CreateAPIView):
    serializer_class = GroupCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            group = serializer.save(created_by=request.user)
            
            # Add creator as member
            GroupMembership.objects.create(
                group=group,
                member=request.user,
                is_active=True
            )
            
            return create_200_response("Group created successfully", GroupDetailSerializer(group, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class GroupDetailView(RetrieveUpdateDestroyAPIView):
    serializer_class = GroupDetailSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_queryset(self):
        return GroupDetail.objects.filter(is_active=True).select_related('created_by').prefetch_related('memberships')

    def get(self, request, *args, **kwargs):
        group = self.get_object()
        
        # Check if user is member
        if not group.memberships.filter(member=request.user, is_active=True).exists():
            return create_400_response(message="You are not a member of this group")
        
        serializer = self.get_serializer(group, context={'request': request})
        return create_200_response("Group details retrieved", serializer.data)

    def patch(self, request, *args, **kwargs):
        group = self.get_object()
        
        # Only creator can update
        if group.created_by != request.user:
            print("error")
            return create_400_response(message="Only group creator can update group")
        
        serializer = self.get_serializer(group, data=request.data, partial=True)
        if serializer.is_valid():
            print(request.data)
            serializer.save()
            return create_200_response("Group updated successfully", serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])

    def destroy(self, request, *args, **kwargs):
        group = self.get_object()
        
        # Only creator can delete
        if group.created_by != request.user:
            return create_400_response(message="Only group creator can delete group")
        
        group.is_active = False
        group.save()
        return create_200_response("Group deleted successfully")


class GroupJoinView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        group_id = request.data.get('group_id')
        
        if not group_id:
            return create_400_response(message="Group ID is required")
        
        try:
            group = GroupDetail.objects.get(id=group_id, is_active=True)
            
            # Check if already member
            if group.memberships.filter(member=request.user, is_active=True).exists():
                return create_400_response(message="Already a member of this group")
            
            # Add as member
            GroupMembership.objects.create(
                group=group,
                member=request.user,
                is_active=True
            )
            
            return create_200_response("Joined group successfully")
            
        except GroupDetail.DoesNotExist:
            return create_400_response(message="Group not found")


class GroupLeaveView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        group_id = request.data.get('group_id')
        
        if not group_id:
            return create_400_response(message="Group ID is required")
        
        try:
            membership = GroupMembership.objects.get(
                group_id=group_id,
                member=request.user,
                is_active=True
            )
            
            membership.is_active = False
            membership.save()
            
            return create_200_response("Left group successfully")
            
        except GroupMembership.DoesNotExist:
            return create_400_response(message="Not a member of this group")


# ========== MESSAGE APIs ==========

class MessageListView(ListAPIView):
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        group_id = self.request.query_params.get('group_id')
        
        if not group_id:
            return Message.objects.none()
        
        # Check if user is member of group
        if not GroupMembership.objects.filter(
            group_id=group_id,
            member=self.request.user,
            is_active=True
        ).exists():
            return Message.objects.none()
        
        return Message.objects.filter(
            group_id=group_id,
            is_active=True
        ).select_related('sender', 'recipient', 'group').prefetch_related('read_by').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 50)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Messages retrieved", {
            'messages': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class MessageCreateView(CreateAPIView):
    serializer_class = MessageCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            group_id = serializer.validated_data.get('group')
            recipient_id = serializer.validated_data.get('recipient')
            
            # Check permissions
            if group_id:
                if not GroupMembership.objects.filter(
                    group=group_id,
                    member=request.user,
                    is_active=True
                ).exists():
                    return create_400_response(message="You are not a member of this group")
            
            message = serializer.save(sender=request.user)
            
            # Mark as read by sender
            MessageReadStatus.objects.create(
                message=message,
                reader=request.user,
                read=True
            )
            
            return create_200_response("Message sent successfully", MessageSerializer(message, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class MessageMarkReadView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        message_ids = request.data.get('message_ids', [])
        
        if not message_ids:
            return create_400_response(message="Message IDs are required")
        
        # Mark messages as read
        for message_id in message_ids:
            try:
                message = Message.objects.get(id=message_id)
                MessageReadStatus.objects.get_or_create(
                    message=message,
                    reader=request.user,
                    defaults={'read': True}
                )
            except Message.DoesNotExist:
                continue
        
        return create_200_response("Messages marked as read")


# ========== VIDEO CALL APIs ==========

class VideoCallCreateView(CreateAPIView):
    serializer_class = VideoCallCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            receiver_id = serializer.validated_data.get('receiver_id')
            
            # Check if receiver exists and is active
            try:
                receiver = UserModel.objects.get(id=receiver_id, is_active=True)
            except UserModel.DoesNotExist:
                return create_400_response(message="Receiver not found")
            
            # Check if it's a paid call
            is_paid_call = serializer.validated_data.get('is_paid_call', False)
            coins_per_minute = serializer.validated_data.get('coins_per_minute', 0)
            
            if is_paid_call and coins_per_minute > 0:
                # Check if caller has enough coins for at least 1 minute
                from django_rest_authentication.models import UserWallet
                try:
                    wallet = UserWallet.objects.get(user=request.user)
                    if wallet.balance < coins_per_minute:
                        return create_400_response(message="Insufficient coins for call")
                except UserWallet.DoesNotExist:
                    return create_400_response(message="Wallet not found")
            
            video_call = serializer.save(caller=request.user)
            return create_200_response("Video call created successfully", VideoCallSerializer(video_call, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class VideoCallUpdateView(UpdateAPIView):
    serializer_class = VideoCallUpdateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return VideoCall.objects.filter(
            Q(caller=self.request.user) | Q(receiver=self.request.user)
        )

    def update(self, request, *args, **kwargs):
        video_call = self.get_object()
        serializer = self.get_serializer(video_call, data=request.data, partial=True)
        
        if serializer.is_valid():
            # Handle call status updates
            status = serializer.validated_data.get('status')
            
            if status == 'accepted':
                video_call.accepted_at = timezone.now()
            elif status == 'started':
                video_call.started_at = timezone.now()
            elif status == 'ended':
                video_call.ended_at = timezone.now()
                # Calculate duration
                if video_call.started_at:
                    duration = (video_call.ended_at - video_call.started_at).total_seconds()
                    video_call.duration = int(duration)
                    
                    # Handle payment for paid calls
                    if video_call.is_paid_call and video_call.coins_per_minute > 0:
                        total_coins = int((duration / 60) * video_call.coins_per_minute)
                        video_call.total_coins_charged = total_coins
                        
                        # Deduct coins from caller
                        deduct_coins_from_wallet(
                            video_call.caller,
                            total_coins,
                            'video_call_payment',
                            f"Video call with {video_call.receiver.username}",
                            video_call.receiver
                        )
                        
                        # Add coins to receiver
                        add_coins_to_wallet(
                            video_call.receiver,
                            total_coins,
                            'video_call_earnings',
                            f"Video call with {video_call.caller.username}",
                            video_call.caller
                        )
            
            serializer.save()
            return create_200_response("Video call updated successfully", VideoCallSerializer(video_call, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class VideoCallHistoryView(ListAPIView):
    serializer_class = VideoCallSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        return VideoCall.objects.filter(
            Q(caller=user) | Q(receiver=user),
            status='ended'
        ).select_related('caller', 'receiver').order_by('-ended_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        
        # Calculate summary stats
        total_calls = queryset.count()
        total_duration = sum(call.duration for call in queryset if call.duration)
        total_earnings = sum(call.total_coins_charged for call in queryset if call.total_coins_charged)
        
        return create_200_response("Video call history retrieved", {
            'calls': serializer.data,
            'summary': {
                'total_calls': total_calls,
                'total_duration': total_duration,
                'total_earnings': total_earnings
            },
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


# ========== CALL REQUEST APIs ==========

class CallRequestCreateView(CreateAPIView):
    serializer_class = CallRequestCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            call_request = serializer.save(requester=request.user)
            return create_200_response("Call request created successfully", CallRequestSerializer(call_request, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class CallRequestListView(ListAPIView):
    serializer_class = CallRequestSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        status = self.request.query_params.get('status', 'pending')
        
        return CallRequest.objects.filter(
            Q(requester=user) | Q(recipient=user),
            status=status
        ).select_related('requester', 'recipient').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={'request': request})
        return create_200_response("Call requests retrieved", serializer.data)


class CallRequestActionView(UpdateAPIView):
    serializer_class = CallRequestUpdateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return CallRequest.objects.filter(recipient=self.request.user, status='pending')

    def update(self, request, *args, **kwargs):
        call_request = self.get_object()
        action = request.data.get('action')  # 'accept' or 'reject'
        
        if action == 'accept':
            call_request.status = 'accepted'
        elif action == 'reject':
            call_request.status = 'rejected'
        else:
            return create_400_response(message="Invalid action")
        
        call_request.responded_at = timezone.now()
        call_request.save()
        
        return create_200_response(f"Call request {action}ed successfully", CallRequestSerializer(call_request, context={'request': request}).data)


# ========== CALL SESSION APIs ==========

class CallSessionCreateView(CreateAPIView):
    serializer_class = CallSessionCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            video_call_id = serializer.validated_data.get('video_call_id')
            
            # Check if user is part of the video call
            try:
                video_call = VideoCall.objects.get(
                    Q(id=video_call_id) & (
                            Q(caller=request.user) | Q(receiver=request.user)
                    )
                )
            except VideoCall.DoesNotExist:
                return create_400_response(message="Video call not found")
            
            call_session = serializer.save(video_call=video_call)
            return create_200_response("Call session created successfully", CallSessionSerializer(call_session, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class CallSessionUpdateView(UpdateAPIView):
    serializer_class = CallSessionUpdateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return CallSession.objects.filter(
            video_call__caller=self.request.user
        ) | CallSession.objects.filter(
            video_call__receiver=self.request.user
        )

    def update(self, request, *args, **kwargs):
        call_session = self.get_object()
        serializer = self.get_serializer(call_session, data=request.data, partial=True)
        
        if serializer.is_valid():
            # Handle session status updates
            status = serializer.validated_data.get('status')
            
            if status == 'connected':
                call_session.connected_at = timezone.now()
            elif status == 'disconnected':
                call_session.disconnected_at = timezone.now()
            
            serializer.save()
            return create_200_response("Call session updated successfully", CallSessionSerializer(call_session, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== CALL RATING APIs ==========

class CallRatingCreateView(CreateAPIView):
    serializer_class = CallRatingCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            video_call_id = serializer.validated_data.get('video_call_id')
            
            # Check if user is part of the video call
            try:
                video_call = VideoCall.objects.get(
                    Q(id=video_call_id, status='ended') &
                    (Q(caller=request.user) | Q(receiver=request.user))
                )
            except VideoCall.DoesNotExist:
                return create_400_response(message="Video call not found or not ended")
            
            # Check if already rated
            if CallRating.objects.filter(video_call=video_call, rater=request.user).exists():
                return create_400_response(message="You have already rated this call")
            
            # Determine rated user (the other person in the call)
            rated_user = video_call.receiver if request.user == video_call.caller else video_call.caller
            
            call_rating = serializer.save(
                video_call=video_call,
                rater=request.user,
                rated_user=rated_user
            )
            
            return create_200_response("Call rated successfully", CallRatingSerializer(call_rating, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== CHAT ROOM APIs ==========

class ChatRoomListView(ListAPIView):
    serializer_class = ChatRoomSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        
        # Get groups user is member of
        user_groups = GroupMembership.objects.filter(
            member=user,
            is_active=True
        ).values_list('group', flat=True)
        
        groups = GroupDetail.objects.filter(id__in=user_groups, is_active=True)
        
        # Create chat room data
        chat_rooms = []
        for group in groups:
            last_message = Message.objects.filter(
                group=group,
                is_active=True
            ).order_by('-created_at').first()
            
            chat_rooms.append({
                'group': group,
                'last_message': last_message
            })
        
        return chat_rooms

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={'request': request})
        return create_200_response("Chat rooms retrieved", serializer.data)


# ========== USER ACTIVITY APIs ==========

class UserActivityView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        """Update user's last seen"""
        UserActivity.objects.update_or_create(
            profile=request.user,
            defaults={'last_seen': timezone.now()}
        )
        return create_200_response("Activity updated")


class OnlineUsersView(ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        # Get users active in last 5 minutes
        five_minutes_ago = timezone.now() - timezone.timedelta(minutes=5)
        active_users = UserActivity.objects.filter(
            last_seen__gte=five_minutes_ago
        ).values_list('profile', flat=True)
        
        return UserModel.objects.filter(
            id__in=active_users,
            is_active=True
        )

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Online users retrieved", serializer.data)


class ChatUsersView(ListAPIView):
    """Get all users for chat (excluding current user)"""
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        # Get all active users except current user
        users = UserModel.objects.filter(
            is_active=True
        ).exclude(id=self.request.user.id)
        
        # Add online status
        five_minutes_ago = timezone.now() - timezone.timedelta(minutes=5)
        online_users = UserActivity.objects.filter(
            last_seen__gte=five_minutes_ago
        ).values_list('profile', flat=True)
        
        # Annotate with online status
        for user in users:
            user.is_online = user.id in online_users
        
        return users

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Chat users retrieved", serializer.data)


class DirectMessagesView(ListAPIView):
    """Get direct messages between two users"""
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        other_user_id = self.request.query_params.get('user_id')
        
        if not other_user_id:
            return Message.objects.none()
        
        # Get messages between current user and other user (direct messages only)
        return Message.objects.filter(
            group__isnull=True,  # Direct messages only
            is_active=True
        ).filter(
            Q(sender=self.request.user, recipient_id=other_user_id) |
            Q(sender_id=other_user_id, recipient=self.request.user)
        ).select_related('sender', 'recipient').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 50)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Direct messages retrieved", {
            'messages': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class DirectMessageCreateView(CreateAPIView):
    """Send a direct message to another user"""
    serializer_class = MessageCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            recipient_id = serializer.validated_data.get('recipient')
            
            # Get recipient (already validated in serializer)
            recipient = UserModel.objects.get(id=recipient_id)
            
            # Check if recipient is muted
            if MutedUser.objects.filter(muted_by=request.user, muted_user=recipient).exists():
                return create_400_response(message="Cannot send message to muted user")
            
            # Check if recipient has a message price
            if recipient.message_price > 0:
                # Check if sender has enough coins
                try:
                    from django_rest_authentication.models import UserWallet
                    sender_wallet = UserWallet.objects.get(user=request.user)
                    if sender_wallet.balance < recipient.message_price:
                        return create_400_response(message=f"Insufficient coins. You need {recipient.message_price} coins to send a message to this user.")
                except UserWallet.DoesNotExist:
                    return create_400_response(message="Wallet not found. Please contact support.")
                
                # Deduct coins from sender and add to recipient
                try:
                    from django_rest_authentication.utils import deduct_coins_from_wallet, add_coins_to_wallet
                    deduct_coins_from_wallet(
                        request.user,
                        recipient.message_price,
                        'message_payment',
                        f"Message payment to {recipient.username}",
                        recipient
                    )
                except ValueError as e:
                    return create_400_response(message=str(e))
            
            # Create direct message (no group)
            message = serializer.save(
                sender=request.user,
                recipient=recipient,
                group=None  # Direct message
            )
            
            # Mark as read by sender
            MessageReadStatus.objects.create(
                message=message,
                reader=request.user,
                read=True
            )
            
            return create_200_response("Direct message sent successfully", MessageSerializer(message, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== MUTE/UNMUTE APIs ==========

class MuteUserView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        user_id = request.data.get('user_id')
        
        if not user_id:
            return create_400_response(message="User ID is required")
        
        try:
            user_to_mute = UserModel.objects.get(id=user_id, is_active=True)
            
            if user_to_mute == request.user:
                return create_400_response(message="You cannot mute yourself")
            
            # Check if already muted
            if MutedUser.objects.filter(muted_by=request.user, muted_user=user_to_mute).exists():
                return create_400_response(message="User already muted")
            
            MutedUser.objects.create(
                muted_by=request.user,
                muted_user=user_to_mute
            )
            
            return create_200_response("User muted successfully")
            
        except UserModel.DoesNotExist:
            return create_400_response(message="User not found")


class UnmuteUserView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        user_id = request.data.get('user_id')
        
        if not user_id:
            return create_400_response(message="User ID is required")
        
        try:
            muted_user = MutedUser.objects.get(
                muted_by=request.user,
                muted_user_id=user_id
            )
            muted_user.delete()
            return create_200_response("User unmuted successfully")
            
        except MutedUser.DoesNotExist:
            return create_400_response(message="User not muted")


class MutedUsersView(ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        muted_user_ids = MutedUser.objects.filter(
            muted_by=self.request.user
        ).values_list('muted_user', flat=True)
        
        return UserModel.objects.filter(
            id__in=muted_user_ids,
            is_active=True
        )

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Muted users retrieved", serializer.data)
