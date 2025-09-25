from rest_framework.generics import ListAPIView, CreateAPIView, UpdateAPIView, get_object_or_404, DestroyAPIView, \
    RetrieveUpdateDestroyAPIView, RetrieveAPIView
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
from django_rest_authentication.utils import check_content_access, filter_content_by_user_preferences, add_coins_to_wallet
from django_rest_authentication.exceptions import *
from django_chat.models import UserActivity

from .models import (
    StreamSession, StreamMessage, StreamReaction, StreamGift, FanRelation,
    StreamWatchSession, StreamerAnalytics, StreamerEarnings, StreamerPayout,
    StreamModeration, StreamReport
)
from .serializers import *
from django_rest_authentication.serializers import UserSerializer


# ========== STREAM SESSION APIs ==========

class LiveStreamsView(ListAPIView):
    serializer_class = StreamSessionSerializer
    permission_classes = []
    authentication_classes = []

    def get_queryset(self):
        queryset = StreamSession.objects.filter(
            is_live=True,
            is_active=True
        ).select_related('streamer').prefetch_related('gifts')
        
        # Apply content filtering for authenticated users
        user = self.request.user
        if user.is_authenticated:
            queryset = filter_content_by_user_preferences(user, queryset)
        
        # Apply filters
        access_type = self.request.query_params.get('access_type')
        if access_type:
            queryset = queryset.filter(access_type=access_type)
        
        content_rating = self.request.query_params.get('content_rating')
        if content_rating:
            queryset = queryset.filter(content_rating=content_rating)
        
        min_viewers = self.request.query_params.get('min_viewers')
        if min_viewers:
            queryset = queryset.filter(total_viewers__gte=min_viewers)
        
        return queryset.order_by('-total_viewers')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Live streams retrieved", {
            'streams': serializer.data,
            'total_streams': paginator.count,
            'total_viewers': sum(stream.total_viewers for stream in page_obj),
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number
        })


class StreamSessionCreateView(CreateAPIView):
    serializer_class = StreamSessionCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            # Check age verification for NSFW content
            if serializer.validated_data.get('content_rating') in ['mature', 'nsfw'] or serializer.validated_data.get('requires_age_verification'):
                if not request.user.is_age_verified:
                    return create_400_response(message="Age verification required for NSFW content")
            
            stream = serializer.save(streamer=request.user)
            return create_200_response("Stream started successfully", StreamSessionSerializer(stream, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class StreamSessionDetailView(RetrieveUpdateDestroyAPIView):
    serializer_class = StreamSessionDetailSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_queryset(self):
        return StreamSession.objects.filter(is_active=True).select_related('streamer').prefetch_related(
            'messages', 'reactions', 'gifts', 'watch_sessions'
        )

    def get(self, request, *args, **kwargs):
        stream = self.get_object()
        
        # Check content access
        if not check_content_access(request.user, stream.content_rating, requires_age_verification=stream.requires_age_verification):
            return create_400_response(message="Content not accessible")
        
        # Check access type
        if stream.access_type == 'fans' and not FanRelation.objects.filter(
            streamer=stream.streamer,
            fan=request.user
        ).exists():
            return create_400_response(message="Fans only stream")
        
        serializer = self.get_serializer(stream, context={'request': request})
        return create_200_response("Stream details retrieved", serializer.data)

    def update(self, request, *args, **kwargs):
        stream = self.get_object()
        
        # Only streamer can update
        if stream.streamer != request.user:
            return create_400_response(message="Only streamer can update stream")
        
        serializer = self.get_serializer(stream, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Stream updated successfully", serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])

    def destroy(self, request, *args, **kwargs):
        stream = self.get_object()
        
        # Only streamer can end stream
        if stream.streamer != request.user:
            return create_400_response(message="Only streamer can end stream")
        
        stream.is_live = False
        stream.ended_at = timezone.now()
        stream.save()
        return create_200_response("Stream ended successfully")


class StreamSearchView(ListAPIView):
    serializer_class = StreamSessionSerializer
    permission_classes = []
    authentication_classes = []

    def get_queryset(self):
        query = self.request.query_params.get('q', '')
        streamer_id = self.request.query_params.get('streamer')
        access_type = self.request.query_params.get('access_type')
        content_rating = self.request.query_params.get('content_rating')
        is_live = self.request.query_params.get('is_live')
        min_viewers = self.request.query_params.get('min_viewers')
        max_viewers = self.request.query_params.get('max_viewers')
        
        queryset = StreamSession.objects.filter(is_active=True).select_related('streamer')
        
        # Apply content filtering for authenticated users
        user = self.request.user
        if user.is_authenticated:
            queryset = filter_content_by_user_preferences(user, queryset)
        
        # Apply search filters
        if query:
            queryset = queryset.filter(
                Q(title__icontains=query) | Q(description__icontains=query) | Q(streamer__username__icontains=query)
            )
        
        if streamer_id:
            queryset = queryset.filter(streamer_id=streamer_id)
        
        if access_type:
            queryset = queryset.filter(access_type=access_type)
        
        if content_rating:
            queryset = queryset.filter(content_rating=content_rating)
        
        if is_live is not None:
            queryset = queryset.filter(is_live=is_live.lower() == 'true')
        
        if min_viewers:
            queryset = queryset.filter(total_viewers__gte=min_viewers)
        
        if max_viewers:
            queryset = queryset.filter(total_viewers__lte=max_viewers)
        
        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Search results retrieved", {
            'streams': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


# ========== STREAM INTERACTION APIs ==========

class StreamMessageView(CreateAPIView):
    serializer_class = StreamMessageCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            stream_id = serializer.validated_data.get('stream')
            message_text = serializer.validated_data.get('message')
            is_paid_message = serializer.validated_data.get('is_paid_message', False)
            coins_spent = serializer.validated_data.get('coins_spent', 0)
            
            # Check if stream is live
            if not stream.is_live:
                return create_400_response(message="Stream is not live")
            
            # Handle paid messages
            if is_paid_message and coins_spent > 0:
                from django_rest_authentication.utils import deduct_coins_from_wallet
                try:
                    deduct_coins_from_wallet(
                        request.user,
                        coins_spent,
                        'stream_message',
                        f"Paid message in {stream.title}",
                        stream.streamer,
                        related_stream=stream
                    )
                except ValueError as e:
                    return create_400_response(message=str(e))
            
            message = serializer.save(sender=request.user)
            return create_200_response("Message sent successfully", StreamMessageSerializer(message).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class StreamReactionView(CreateAPIView):
    serializer_class = StreamReactionCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            stream_id = serializer.validated_data.get('stream')
            reaction_type = serializer.validated_data.get('reaction')
            
            # Check if stream is live
            if not stream.is_live:
                return create_400_response(message="Stream is not live")
            
            # Remove existing reactions from this user
            StreamReaction.objects.filter(
                stream=stream,
                user=request.user
            ).delete()
            
            reaction = serializer.save(user=request.user)
            return create_200_response("Reaction sent successfully", StreamReactionSerializer(reaction).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class StreamGiftView(CreateAPIView):
    serializer_class = StreamGiftCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            stream_id = serializer.validated_data.get('stream')
            amount = serializer.validated_data.get('amount')
            gift_type = serializer.validated_data.get('gift_type')
            message = serializer.validated_data.get('message', '')
            
            # Check if stream is live
            if not stream.is_live:
                return create_400_response(message="Stream is not live")
            
            # Deduct coins from sender
            from django_rest_authentication.utils import deduct_coins_from_wallet
            try:
                deduct_coins_from_wallet(
                    request.user,
                    amount,
                    'stream_gift',
                    f"Gift to {stream.streamer.username}: {gift_type}",
                    stream.streamer,
                    related_stream=stream
                )
            except ValueError as e:
                return create_400_response(message=str(e))
            
            # Add coins to streamer
            add_coins_to_wallet(
                stream.streamer,
                amount,
                'stream_earnings',
                f"Gift from {request.user.username}: {gift_type}",
                request.user,
                related_stream=stream
            )
            
            gift = serializer.save(sender=request.user)
            return create_200_response("Gift sent successfully", StreamGiftSerializer(gift).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== STREAM WATCHING APIs ==========

class StreamWatchView(CreateAPIView):
    serializer_class = StreamWatchSessionCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            stream_id = serializer.validated_data.get('stream_id')
            
            try:
                stream = StreamSession.objects.get(id=stream_id, is_live=True, is_active=True)
            except StreamSession.DoesNotExist:
                return create_400_response(message="Live stream not found")
            
            # Check content access
            if not check_content_access(request.user, stream.content_rating, requires_age_verification=stream.requires_age_verification):
                return create_400_response(message="Content not accessible")
            
            # Check access type
            if stream.access_type == 'fans' and not FanRelation.objects.filter(
                streamer=stream.streamer,
                fan=request.user
            ).exists():
                return create_400_response(message="Fans only stream")
            
            # Create or update watch session
            watch_session, created = StreamWatchSession.objects.get_or_create(
                user=request.user,
                stream=stream,
                ended_at__isnull=True,
                defaults=serializer.validated_data
            )
            
            if not created:
                # Update existing session
                for field, value in serializer.validated_data.items():
                    setattr(watch_session, field, value)
                watch_session.save()
            
            return create_200_response("Started watching stream", StreamWatchSessionSerializer(watch_session).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class StreamStopWatchingView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        stream_id = request.data.get('stream_id')
        
        if not stream_id:
            return create_400_response(message="Stream ID is required")
        
        try:
            watch_session = StreamWatchSession.objects.get(
                user=request.user,
                stream_id=stream_id,
                ended_at__isnull=True
            )
            
            # Calculate watch duration and update session
            watch_session.ended_at = timezone.now()
            if watch_session.started_at:
                duration = (watch_session.ended_at - watch_session.started_at).total_seconds()
                watch_session.watch_duration = int(duration)
            watch_session.save()
            
            return create_200_response("Stopped watching stream", StreamWatchSessionSerializer(watch_session).data)
            
        except StreamWatchSession.DoesNotExist:
            return create_400_response(message="No active watch session found")


# ========== FAN RELATIONSHIP APIs ==========

class FollowStreamerView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        streamer_id = request.data.get('streamer_id')
        
        if not streamer_id:
            return create_400_response(message="Streamer ID is required")
        
        try:
            streamer = UserModel.objects.get(id=streamer_id, is_active=True)
            
            if streamer == request.user:
                return create_400_response(message="You cannot follow yourself")
            
            # Check if already following
            existing_follow = FanRelation.objects.filter(
                streamer=streamer,
                fan=request.user
            ).first()
            
            if existing_follow:
                if existing_follow.is_active:
                    return create_400_response(message="Already following this streamer")
                else:
                    existing_follow.is_active = True
                    existing_follow.save()
                    return create_200_response("Started following streamer")
            
            # Create new fan relationship
            FanRelation.objects.create(
                streamer=streamer,
                fan=request.user
            )
            
            return create_200_response("Started following streamer")
            
        except UserModel.DoesNotExist:
            return create_400_response(message="Streamer not found")


class UnfollowStreamerView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        streamer_id = request.data.get('streamer_id')
        
        if not streamer_id:
            return create_400_response(message="Streamer ID is required")
        
        try:
            fan_relation = FanRelation.objects.get(
                streamer_id=streamer_id,
                fan=request.user,
                is_active=True
            )
            fan_relation.is_active = False
            fan_relation.save()
            
            return create_200_response("Unfollowed streamer")
            
        except FanRelation.DoesNotExist:
            return create_400_response(message="Not following this streamer")


class StreamerFansView(ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        streamer_id = self.kwargs.get('streamer_id')
        if streamer_id:
            streamer = get_object_or_404(UserModel, id=streamer_id)
        else:
            streamer = self.request.user
        
        return UserModel.objects.filter(
            fan_relations__streamer=streamer,
            fan_relations__is_active=True
        )

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Streamer fans retrieved", serializer.data)


# ========== STREAMER ANALYTICS APIs ==========

class StreamerDashboardView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        user = request.user
        
        # Get analytics
        analytics, created = StreamerAnalytics.objects.get_or_create(user=user)
        if created:
            from django_rest_authentication.utils import update_user_analytics
            update_user_analytics(user)
            analytics.refresh_from_db()
        
        # Get recent streams
        recent_streams = StreamSession.objects.filter(
            streamer=user
        ).order_by('-created_at')[:5]
        
        # Get recent earnings
        recent_earnings = StreamerEarnings.objects.filter(
            streamer=user
        ).order_by('-created_at')[:10]
        
        # Get pending payouts
        pending_payouts = StreamerPayout.objects.filter(
            streamer=user,
            status='pending'
        ).order_by('-requested_at')
        
        # Calculate online fans
        online_fans = UserActivity.objects.filter(
            profile__in=FanRelation.objects.filter(
                streamer=user
            ).values_list('fan', flat=True),
            last_seen__gte=timezone.now() - timezone.timedelta(minutes=5)
        ).count()
        
        return create_200_response("Dashboard data retrieved", {
            'analytics': StreamerAnalyticsSerializer(analytics).data,
            'recent_streams': StreamSessionSerializer(recent_streams, many=True).data,
            'recent_earnings': StreamerEarningsSerializer(recent_earnings, many=True).data,
            'pending_payouts': StreamerPayoutSerializer(pending_payouts, many=True).data,
            'online_fans': online_fans
        })


class StreamerEarningsView(ListAPIView):
    serializer_class = StreamerEarningsSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return StreamerEarnings.objects.filter(
            streamer=self.request.user
        ).select_related('stream').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True)
        
        # Calculate totals
        total_earnings = queryset.aggregate(
            total_coins=Sum('coins_amount'),
            total_usd=Sum('usd_value')
        )
        
        return create_200_response("Earnings retrieved", {
            'earnings': serializer.data,
            'total_earnings': total_earnings,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


# ========== STREAMER PAYOUT APIs ==========

class StreamerPayoutCreateView(CreateAPIView):
    serializer_class = StreamerPayoutCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            coins_amount = serializer.validated_data.get('coins_amount')
            
            # Check if user has enough earnings
            total_earnings = StreamerEarnings.objects.filter(
                streamer=request.user,
                is_paid_out=False
            ).aggregate(total=Sum('coins_amount'))['total'] or 0
            
            if total_earnings < coins_amount:
                return create_400_response(message="Insufficient earnings for payout")
            
            payout = serializer.save(streamer=request.user)
            return create_200_response("Payout request created successfully", StreamerPayoutSerializer(payout).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class StreamerPayoutListView(ListAPIView):
    serializer_class = StreamerPayoutSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return StreamerPayout.objects.filter(
            streamer=self.request.user
        ).prefetch_related('included_earnings').order_by('-requested_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Payout history retrieved", serializer.data)


# ========== STREAM MODERATION APIs ==========

class StreamModerationView(CreateAPIView):
    serializer_class = StreamModerationCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            stream_id = serializer.validated_data.get('stream')
            target_user_id = serializer.validated_data.get('target_user_id')
            action = serializer.validated_data.get('action')
            
            # Check if user is streamer or admin
            if stream.streamer != request.user and not request.user.is_staff:
                return create_400_response(message="Only streamer or admin can moderate")
            
            moderation = serializer.save(moderator=request.user)
            return create_200_response("Moderation action applied", StreamModerationSerializer(moderation).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class StreamReportView(CreateAPIView):
    serializer_class = StreamReportCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            report = serializer.save(reporter=request.user)
            return create_200_response("Report submitted successfully", StreamReportSerializer(report).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== ADMIN STREAM MODERATION APIs ==========

class AdminStreamReportsView(ListAPIView):
    serializer_class = StreamReportSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        is_resolved = self.request.query_params.get('is_resolved')
        queryset = StreamReport.objects.filter(is_resolved=False).select_related('stream', 'reporter')
        
        if is_resolved is not None:
            queryset = queryset.filter(is_resolved=is_resolved.lower() == 'true')
        
        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Stream reports retrieved", serializer.data)


class AdminResolveReportView(UpdateAPIView):
    serializer_class = StreamReportUpdateSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return StreamReport.objects.filter(is_resolved=False)

    def update(self, request, *args, **kwargs):
        report = self.get_object()
        serializer = self.get_serializer(report, data=request.data, partial=True)
        
        if serializer.is_valid():
            report.is_resolved = True
            report.resolved_by = request.user
            report.resolved_at = timezone.now()
            serializer.save()
            
            return create_200_response("Report resolved successfully", StreamReportSerializer(report).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== STREAM STATISTICS APIs ==========

class StreamStatsView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        user = request.user
        
        # Get stream statistics
        streams = StreamSession.objects.filter(streamer=user)
        
        stats = {
            'total_streams': streams.count(),
            'total_stream_time': streams.aggregate(total=Sum('total_duration'))['total'] or 0,
            'total_viewers': streams.aggregate(total=Sum('total_viewers'))['total'] or 0,
            'total_earnings': streams.aggregate(total=Sum('total_earnings'))['total'] or 0,
            'average_viewers_per_stream': streams.aggregate(avg=Avg('total_viewers'))['avg'] or 0,
            'average_stream_duration': streams.aggregate(avg=Avg('total_duration'))['avg'] or 0,
            'engagement_rate': 0,  # Would need more complex calculation
            'top_streams': StreamSessionSerializer(streams.order_by('-total_viewers')[:5], many=True).data
        }
        
        return create_200_response("Stream statistics retrieved", stats)

