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
from django_rest_authentication.utils import check_content_access, filter_content_by_user_preferences, deduct_coins_from_wallet
from django_rest_authentication.exceptions import *
from django_rest_authentication.models import UserModel

from .models import (
    Post, PostMedia, PostComment, PostReaction, PostTag, PostTagMapping, 
    PostPayment, PostMention, GroupEvent, EventRSVP, Story, StoryView, 
    StoryReaction, StoryReply
)
from .serializers import *
from django_rest_authentication.serializers import UserSerializer


# ========== POST APIs ==========

class PostListView(ListAPIView):
    serializer_class = FeedPostSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        
        # Get posts from followed users and public posts
        followed_users = user.following_set.filter(is_active=True).values_list('followed', flat=True)
        
        queryset = Post.objects.filter(
            Q(author__in=followed_users) | Q(visibility='public'),
            is_active=True
        ).select_related('author').prefetch_related('media', 'tags', 'reaction', 'comment')
        
        # If the user's feed would be empty, show some recent posts as a fallback.
        # This helps new users to see content immediately.
        if not queryset.exists():
            # NOTE: For demonstration, we are showing all active posts.
            # For production, you might want to show only 'public' posts
            # or a curated list of popular content.
            queryset = Post.objects.filter(is_active=True).select_related('author').prefetch_related('media', 'tags', 'reaction', 'comment')
        
        # Apply content filtering
        queryset = filter_content_by_user_preferences(user, queryset)
        
        # Apply group filter
        group_id = self.request.query_params.get('group')
        if group_id:
            queryset = queryset.filter(group_id=group_id)
        
        # Apply additional filters
        content_rating = self.request.query_params.get('content_rating')
        if content_rating:
            queryset = queryset.filter(content_rating=content_rating)
        
        is_paid = self.request.query_params.get('is_paid')
        if is_paid is not None:
            queryset = queryset.filter(is_paid=is_paid.lower() == 'true')
        
        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 10)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Posts retrieved successfully", {
            'posts': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class PostCreateView(CreateAPIView):
    serializer_class = PostCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            # Check age verification for NSFW content
            if serializer.validated_data.get('is_nsfw') or serializer.validated_data.get('content_rating') in ['mature', 'nsfw']:
                if not request.user.is_age_verified:
                    return create_400_response(message="Age verification required for NSFW content")
            
            post = serializer.save(author=request.user)
            return create_200_response("Post created successfully", PostSerializer(post, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class PostDetailView(RetrieveUpdateDestroyAPIView):
    serializer_class = PostDetailSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_queryset(self):
        return Post.objects.filter(is_active=True).select_related('author').prefetch_related(
            'media', 'tags', 'reaction', 'comment', 'mentions'
        )

    def get(self, request, *args, **kwargs):
        post = self.get_object()
        
        # Check content access
        if not check_content_access(request.user, post.content_rating, post.is_nsfw, post.requires_age_verification):
            return create_400_response(message="Content not accessible")
        
        serializer = self.get_serializer(post, context={'request': request})
        return create_200_response("Post retrieved successfully", serializer.data)

    def update(self, request, *args, **kwargs):
        post = self.get_object()
        
        # Only author can update
        if post.author != request.user:
            return create_400_response(message="You can only edit your own posts")
        
        serializer = self.get_serializer(post, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Post updated successfully", serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])

    def destroy(self, request, *args, **kwargs):
        post = self.get_object()
        
        # Only author can delete
        if post.author != request.user:
            return create_400_response(message="You can only delete your own posts")
        
        post.is_active = False
        post.save()
        return create_200_response("Post deleted successfully")


class PostSearchView(ListAPIView):
    serializer_class = FeedPostSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        query = self.request.query_params.get('q', '')
        author_id = self.request.query_params.get('author')
        group_id = self.request.query_params.get('group')
        content_rating = self.request.query_params.get('content_rating')
        is_paid = self.request.query_params.get('is_paid')
        tags = self.request.query_params.getlist('tags')
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        
        queryset = Post.objects.filter(is_active=True).select_related('author').prefetch_related(
            'media', 'tags', 'reaction', 'comment'
        )
        
        # Apply content filtering
        queryset = filter_content_by_user_preferences(user, queryset)
        
        # Apply search filters
        if query:
            queryset = queryset.filter(
                Q(content__icontains=query) | Q(author__username__icontains=query)
            )
        
        if author_id:
            queryset = queryset.filter(author_id=author_id)
        
        if group_id:
            queryset = queryset.filter(group_id=group_id)
        
        if content_rating:
            queryset = queryset.filter(content_rating=content_rating)
        
        if is_paid is not None:
            queryset = queryset.filter(is_paid=is_paid.lower() == 'true')
        
        if tags:
            queryset = queryset.filter(tags__name__in=tags).distinct()
        
        if date_from:
            queryset = queryset.filter(created_at__gte=date_from)
        
        if date_to:
            queryset = queryset.filter(created_at__lte=date_to)
        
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
            'posts': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


# ========== POST INTERACTION APIs ==========

class PostCommentView(CreateAPIView):
    serializer_class = PostCommentSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        post = get_object_or_404(Post, id=serializer.validated_data.get('post').id)

        if post.is_paid and not post.payments.filter(user=request.user).exists():
            return create_400_response(message="You must pay to comment on this post")

        serializer.save(author=request.user)
        return create_201_response("Comment added successfully", serializer.data)


class PostReactionView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        print(f"PostReactionView received data: {request.data}")
        serializer = PostReactionCreateSerializer(data=request.data)
        if not serializer.is_valid():
            print(f"Serializer errors: {serializer.errors}")
            return create_400_response(message=f"Invalid data: {serializer.errors}")
        
        data = serializer.validated_data
        print(f"Validated data: {data}")
        
        post = get_object_or_404(Post, id=data.get('post'))
        print(f"Found post: {post.id}")

        if post.is_paid and not post.payments.filter(user=request.user).exists():
            return create_400_response(message="You must pay to react to this post")

        # Remove the post field from data since we'll use the post object
        reaction_data = {k: v for k, v in data.items() if k != 'post'}
        print(f"Reaction data: {reaction_data}")
        
        reaction, created = PostReaction.objects.update_or_create(
            post=post,
            user=request.user,
            defaults=reaction_data
        )
        print(f"Reaction {'created' if created else 'updated'}: {reaction.id}")

        message = "Reaction added successfully" if created else "Reaction updated successfully"
        return create_200_response(message, PostReactionSerializer(reaction).data)


class PostPaymentView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        print(f"Payment request data: {request.data}")
        post_id = request.data.get('post')  # Changed from 'post_id' to 'post'
        print(f"Post ID from request: {post_id}")
        post = get_object_or_404(Post, id=post_id, is_active=True)
        print(f"Found post: {post.id}, is_paid: {post.is_paid}, price: {post.price}")

        if not post.is_paid:
            return create_400_response(message="This post is not paid content")

        if post.payments.filter(user=request.user).exists():
            return create_400_response(message="You have already paid for this post")

        try:
            print(f"Attempting to deduct {post.price} coins from user {request.user.username}")
            deduct_coins_from_wallet(
                request.user,
                post.price,  # Use post.price instead of amount from request
                'post_payment',
                f"Payment for post by {post.author.username}",
                post.author,
                post
            )
            PostPayment.objects.create(post=post, user=request.user)
            print(f"Payment successful for post {post.id}")
            return create_200_response("Payment successful")
        except ValueError as e:
            print(f"Payment error: {e}")
            return create_400_response(message=str(e))


# ========== STORY APIs ==========

class StoryListView(ListAPIView):
    serializer_class = StorySerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        
        # Get stories from followed users
        followed_users = user.following_set.filter(is_active=True).values_list('followed', flat=True)
        
        queryset = Story.objects.filter(
            author__in=followed_users,
            is_active=True,
            expires_at__gt=timezone.now()
        ).select_related('author').prefetch_related('views', 'reactions')
        
        # Apply content filtering
        queryset = filter_content_by_user_preferences(user, queryset)
        
        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={'request': request})
        return create_200_response("Stories retrieved successfully", serializer.data)


class StoryCreateView(CreateAPIView):
    serializer_class = StoryCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            # Check age verification for NSFW content
            if serializer.validated_data.get('is_nsfw') or serializer.validated_data.get('content_rating') in ['mature', 'nsfw']:
                if not request.user.is_age_verified:
                    return create_400_response(message="Age verification required for NSFW content")
            
            story = serializer.save(author=request.user)
            return create_200_response("Story created successfully", StorySerializer(story, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class StoryDetailView(RetrieveAPIView):
    serializer_class = StoryDetailSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Story.objects.filter(
            is_active=True,
            expires_at__gt=timezone.now()
        ).select_related('author').prefetch_related('views', 'reactions', 'replies')

    def get(self, request, *args, **kwargs):
        story = self.get_object()
        
        # Check content access
        if not check_content_access(request.user, story.content_rating, story.is_nsfw):
            return create_400_response(message="Content not accessible")
        
        # Mark as viewed
        StoryView.objects.get_or_create(
            story=story,
            viewer=request.user
        )
        
        serializer = self.get_serializer(story, context={'request': request})
        return create_200_response("Story retrieved successfully", serializer.data)


class StoryReactionView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        story_id = request.data.get('story_id')
        reaction_type = request.data.get('reaction_type')
        
        if not story_id or not reaction_type:
            return create_400_response(message="Story ID and reaction type are required")
        
        try:
            story = Story.objects.get(id=story_id, is_active=True, expires_at__gt=timezone.now())
            
            # Remove existing reactions
            StoryReaction.objects.filter(story=story, user=request.user).delete()
            
            # Create new reaction
            reaction = StoryReaction.objects.create(
                story=story,
                user=request.user,
                reaction_type=reaction_type
            )
            
            return create_200_response("Reaction added successfully", StoryReactionSerializer(reaction).data)
            
        except Story.DoesNotExist:
            return create_400_response(message="Story not found")


class StoryReplyView(CreateAPIView):
    serializer_class = StoryReplySerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        story_id = request.data.get('story_id')
        reply_text = request.data.get('reply_text')
        
        if not story_id or not reply_text:
            return create_400_response(message="Story ID and reply text are required")
        
        try:
            story = Story.objects.get(id=story_id, is_active=True, expires_at__gt=timezone.now())
            
            reply = StoryReply.objects.create(
                story=story,
                user=request.user,
                reply_text=reply_text
            )
            
            return create_200_response("Reply added successfully", StoryReplySerializer(reply).data)
            
        except Story.DoesNotExist:
            return create_400_response(message="Story not found")


class UserStoriesView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request, user_id=None):
        if user_id:
            user = get_object_or_404(UserModel, id=user_id)
        else:
            user = request.user
        
        stories = Story.objects.filter(
            author=user,
            is_active=True,
            expires_at__gt=timezone.now()
        ).order_by('-created_at')
        
        serializer = StorySerializer(stories, many=True, context={'request': request})
        return create_200_response("User stories retrieved", {
            'user': UserSerializer(user).data,
            'stories': serializer.data,
            'total_stories': stories.count()
        })


# ========== GROUP EVENT APIs ==========

class GroupEventListView(ListAPIView):
    serializer_class = GroupEventSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        group_id = self.request.query_params.get('group_id')
        
        if group_id:
            queryset = GroupEvent.objects.filter(group_id=group_id, is_active=True)
        else:
            # Get events from groups user is member of
            user_groups = request.user.groupmembership_set.filter(is_active=True).values_list('group', flat=True)
            queryset = GroupEvent.objects.filter(group__in=user_groups, is_active=True)
        
        return queryset.select_related('group', 'created_by').prefetch_related('rsvps').order_by('start_time')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={'request': request})
        return create_200_response("Events retrieved successfully", serializer.data)


class GroupEventCreateView(CreateAPIView):
    serializer_class = GroupEventCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            event = serializer.save(created_by=request.user)
            return create_200_response("Event created successfully", GroupEventSerializer(event, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class EventRSVPView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        event_id = request.data.get('event_id')
        status = request.data.get('status')  # going, interested, not_going
        
        if not event_id or not status:
            return create_400_response(message="Event ID and status are required")
        
        try:
            event = GroupEvent.objects.get(id=event_id, is_active=True)
            
            # Check if user is member of the group
            if not event.group.memberships.filter(member=request.user, is_active=True).exists():
                return create_400_response(message="You must be a member of the group to RSVP")
            
            # Update or create RSVP
            rsvp, created = EventRSVP.objects.get_or_create(
                event=event,
                user=request.user,
                defaults={'status': status}
            )
            
            if not created:
                rsvp.status = status
                rsvp.save()
            
            return create_200_response("RSVP updated successfully", EventRSVPSerializer(rsvp).data)
            
        except GroupEvent.DoesNotExist:
            return create_400_response(message="Event not found")


# ========== CONTENT FILTERING APIs ==========

class ContentFilterView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        """Get current content filter settings"""
        user = request.user
        return create_200_response("Content filter settings retrieved", {
            'show_nsfw': user.show_nsfw_content,
            'content_preferences': user.content_preferences,
            'is_age_verified': user.is_age_verified
        })

    def post(self, request):
        """Update content filter settings"""
        serializer = ContentFilterSerializer(data=request.data)
        if serializer.is_valid():
            user = request.user
            
            if 'show_nsfw' in serializer.validated_data:
                user.show_nsfw_content = serializer.validated_data['show_nsfw']
            
            if 'content_preferences' in serializer.validated_data:
                user.content_preferences = serializer.validated_data['content_preferences']
            
            user.save()
            return create_200_response("Content filter settings updated")
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== TAG APIs ==========

class TagListView(ListAPIView):
    serializer_class = PostTagSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        query = self.request.query_params.get('q', '')
        queryset = PostTag.objects.all()
        
        if query:
            queryset = queryset.filter(name__icontains=query)
        
        return queryset.order_by('-created_at')[:50]  # Limit to 50 most recent

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Tags retrieved successfully", serializer.data)


# ========== USER CONTENT APIs ==========

class UserPostsView(ListAPIView):
    serializer_class = FeedPostSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user_id = self.kwargs.get('user_id')
        if user_id:
            user = get_object_or_404(UserModel, id=user_id)
        else:
            user = self.request.user
        
        queryset = Post.objects.filter(
            author=user,
            is_active=True
        ).select_related('author').prefetch_related('media', 'tags', 'reaction', 'comment')
        
        # Apply content filtering
        queryset = filter_content_by_user_preferences(self.request.user, queryset)
        
        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 10)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("User posts retrieved", {
            'posts': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class UserContentStatsView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request, user_id=None):
        if user_id:
            target_user = get_object_or_404(UserModel, id=user_id, is_active=True)
        else:
            target_user = request.user
        
        # Get user's content statistics
        posts_count = Post.objects.filter(author=target_user, is_active=True).count()
        stories_count = Story.objects.filter(author=target_user, is_active=True).count()
        total_likes = PostReaction.objects.filter(post__author=target_user, reaction_type='like').count()
        total_comments = PostComment.objects.filter(post__author=target_user).count()
        
        return create_200_response("User content stats retrieved", {
            'posts_count': posts_count,
            'stories_count': stories_count,
            'total_likes': total_likes,
            'total_comments': total_comments
        })


class UserMediasView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        # Get current user's media (photos and videos)
        user_posts = Post.objects.filter(author=request.user, is_active=True).prefetch_related('media')
        
        photos = []
        videos = []
        
        for post in user_posts:
            for media in post.media.all():
                # Build absolute URL for the media file
                if request:
                    media_url = request.build_absolute_uri(media.file.url)
                else:
                    media_url = media.file.url
                
                if media.media_type == 'image':
                    photos.append({
                        'id': media.id,
                        'url': media_url,
                        'post_id': post.id,
                        'created_at': media.created_at
                    })
                elif media.media_type == 'video':
                    videos.append({
                        'id': media.id,
                        'url': media_url,
                        'post_id': post.id,
                        'created_at': media.created_at
                    })
        
        return create_200_response("User media retrieved", {
            'photos': photos,
            'videos': videos
        })


class UserPhotosView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request, user_id=None):
        if user_id:
            target_user = get_object_or_404(UserModel, id=user_id, is_active=True)
        else:
            target_user = request.user
        
        # Get user's photos
        user_posts = Post.objects.filter(author=target_user, is_active=True).prefetch_related('media')
        
        photos = []
        for post in user_posts:
            for media in post.media.filter(media_type='image'):
                # Build absolute URL for the media file
                if request:
                    media_url = request.build_absolute_uri(media.file.url)
                else:
                    media_url = media.file.url
                
                photos.append({
                    'id': media.id,
                    'url': media_url,
                    'post_id': post.id,
                    'created_at': media.created_at
                })
        
        return create_200_response("User photos retrieved", {
            'photos': photos,
            'count': len(photos)
        })


class UserVideosView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request, user_id=None):
        if user_id:
            target_user = get_object_or_404(UserModel, id=user_id, is_active=True)
        else:
            target_user = request.user
        
        # Get user's videos
        user_posts = Post.objects.filter(author=target_user, is_active=True).prefetch_related('media')
        
        videos = []
        for post in user_posts:
            for media in post.media.filter(media_type='video'):
                # Build absolute URL for the media file
                if request:
                    media_url = request.build_absolute_uri(media.file.url)
                else:
                    media_url = media.file.url
                
                videos.append({
                    'id': media.id,
                    'url': media_url,
                    'post_id': post.id,
                    'created_at': media.created_at
                })
        
        return create_200_response("User videos retrieved", {
            'videos': videos,
            'count': len(videos)
        })


#