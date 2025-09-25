from rest_framework import serializers
from django.utils import timezone
from django.db import transaction
from django_rest_authentication.serializers import UserSerializer

from .models import (
    Post, PostMedia, PostComment, PostReaction, PostTag, PostTagMapping, 
    PostPayment, PostMention, GroupEvent, EventRSVP, Story, StoryView, 
    StoryReaction, StoryReply
)


class PostTagSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostTag
        fields = ['id', 'name', 'created_at']
        read_only_fields = ['id', 'created_at']


class PostMediaSerializer(serializers.ModelSerializer):
    file = serializers.FileField(required=True)
    
    class Meta:
        model = PostMedia
        fields = [
            'id', 'post', 'file', 'media_type', 'price', 'is_private',
            'content_rating', 'is_nsfw', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def to_representation(self, instance):
        """Return absolute URLs for media files"""
        rep = super().to_representation(instance)
        request = self.context.get('request')
        
        # Convert relative URL to absolute URL
        if instance.file and rep.get('file'):
            if request:
                rep['file'] = request.build_absolute_uri(instance.file.url)
            else:
                rep['file'] = instance.file.url
        
        return rep


class PostCommentSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    
    class Meta:
        model = PostComment
        fields = ['id', 'post', 'comment', 'created_at', 'updated_at', 'author']
        read_only_fields = ['id', 'created_at', 'updated_at', 'author']


class PostReactionSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = PostReaction
        fields = ['id', 'post', 'like', 'dis_like', 'love', 'laugh', 'created_at', 'updated_at', 'user']
        read_only_fields = ['id', 'created_at', 'updated_at', 'user']


class PostReactionCreateSerializer(serializers.Serializer):
    post = serializers.IntegerField(required=True)
    like = serializers.BooleanField(required=False, default=False)
    dis_like = serializers.BooleanField(required=False, default=False)
    love = serializers.BooleanField(required=False, default=False)
    laugh = serializers.BooleanField(required=False, default=False)
    # For backward compatibility - handle nested reaction data
    reaction = serializers.DictField(required=False)
    
    def validate(self, data):
        # Handle nested reaction data if present
        if 'reaction' in data and isinstance(data['reaction'], dict):
            reaction_data = data['reaction']
            # Extract reaction fields from nested data
            for field in ['like', 'dis_like', 'love', 'laugh']:
                if field in reaction_data:
                    data[field] = reaction_data[field]
            # Remove the nested reaction field
            data.pop('reaction')
        
        # Ensure at least one reaction type is provided (can be True or False)
        reaction_fields = ['like', 'dis_like', 'love', 'laugh']
        has_reaction_field = any(field in data for field in reaction_fields)
        if not has_reaction_field:
            raise serializers.ValidationError("At least one reaction type must be provided")
        return data


class PostTagMappingSerializer(serializers.ModelSerializer):
    tag = PostTagSerializer(read_only=True)
    
    class Meta:
        model = PostTagMapping
        fields = ['id', 'post', 'tag', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class PostPaymentSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = PostPayment
        fields = ['id', 'post', 'user', 'paid_at', 'created_at', 'updated_at']
        read_only_fields = ['id', 'user', 'paid_at', 'created_at', 'updated_at']


class PostMentionSerializer(serializers.ModelSerializer):
    mentioned_user = UserSerializer(read_only=True)
    
    class Meta:
        model = PostMention
        fields = ['id', 'post', 'comment', 'mentioned_user', 'created_at', 'updated_at']
        read_only_fields = ['id', 'mentioned_user', 'created_at', 'updated_at']


class PostSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    media = PostMediaSerializer(many=True, read_only=True)
    tags = PostTagSerializer(many=True, read_only=True)
    comments_count = serializers.SerializerMethodField()
    reactions_count = serializers.SerializerMethodField()
    is_liked_by_user = serializers.SerializerMethodField()
    is_paid_by_user = serializers.SerializerMethodField()
    
    class Meta:
        model = Post
        fields = [
            'id', 'author', 'group', 'content', 'visibility', 'is_paid', 'price',
            'content_rating', 'is_nsfw', 'requires_age_verification', 'is_active',
            'media', 'tags', 'comments_count', 'reactions_count', 'is_liked_by_user',
            'is_paid_by_user', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'author', 'created_at', 'updated_at']
    
    def get_comments_count(self, obj):
        return obj.comment.count()
    
    def get_reactions_count(self, obj):
        return obj.reaction.count()
    
    def get_is_liked_by_user(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.reaction.filter(user=request.user, like=True).exists()
        return False
    
    def get_is_paid_by_user(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.payments.filter(user=request.user).exists()
        return False
    
    def validate(self, data):
        # Check age verification for NSFW content
        if data.get('is_nsfw') or data.get('content_rating') in ['mature', 'nsfw']:
            request = self.context.get('request')
            if request and request.user.is_authenticated:
                if not request.user.is_age_verified:
                    raise serializers.ValidationError("Age verification required for NSFW content.")
        
        return data


class PostCreateSerializer(serializers.ModelSerializer):
    media_files = serializers.ListField(
        child=serializers.FileField(),
        required=False,
        write_only=True
    )
    tag_names = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        write_only=True
    )
    
    class Meta:
        model = Post
        fields = [
            'group', 'content', 'visibility', 'is_paid', 'price',
            'content_rating', 'is_nsfw', 'requires_age_verification',
            'is_active', 'media_files', 'tag_names'
        ]
    
    def create(self, validated_data):
        media_files = validated_data.pop('media_files', [])
        tag_names = validated_data.pop('tag_names', [])
        
        # Set is_active to True by default for new posts
        validated_data['is_active'] = validated_data.get('is_active', True)
        
        with transaction.atomic():
            post = Post.objects.create(**validated_data)
            
            # Create media files
            for media_file in media_files:
                media_type = 'video' if media_file.content_type.startswith('video/') else 'image'
                PostMedia.objects.create(
                    post=post,
                    file=media_file,
                    media_type=media_type
                )
            
            # Create tags
            for tag_name in tag_names:
                tag, created = PostTag.objects.get_or_create(name=tag_name.lower())
                PostTagMapping.objects.create(post=post, tag=tag)
        
        return post


# ========== STORY SERIALIZERS ==========

class StorySerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    is_expired = serializers.SerializerMethodField()
    is_viewed_by_user = serializers.SerializerMethodField()
    views_count = serializers.SerializerMethodField()
    reactions_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Story
        fields = [
            'id', 'author', 'story_type', 'content', 'media_file', 'content_rating',
            'is_nsfw', 'created_at', 'expires_at', 'is_active', 'is_expired',
            'is_viewed_by_user', 'views_count', 'reactions_count'
        ]
        read_only_fields = ['id', 'author', 'created_at', 'expires_at', 'is_expired']
    
    def to_representation(self, instance):
        """Return absolute URLs for media files"""
        rep = super().to_representation(instance)
        request = self.context.get('request')
        
        # Convert relative URL to absolute URL for media_file
        if instance.media_file and rep.get('media_file'):
            if request:
                rep['media_file'] = request.build_absolute_uri(instance.media_file.url)
            else:
                rep['media_file'] = instance.media_file.url
        
        return rep
    
    def get_is_expired(self, obj):
        return obj.is_expired()
    
    def get_is_viewed_by_user(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.views.filter(viewer=request.user).exists()
        return False
    
    def get_views_count(self, obj):
        return obj.views.count()
    
    def get_reactions_count(self, obj):
        return obj.reactions.count()
    
    def validate(self, data):
        # Check age verification for NSFW content
        if data.get('is_nsfw') or data.get('content_rating') in ['mature', 'nsfw']:
            request = self.context.get('request')
            if request and request.user.is_authenticated:
                if not request.user.is_age_verified:
                    raise serializers.ValidationError("Age verification required for NSFW content.")
        
        return data


class StoryCreateSerializer(serializers.ModelSerializer):
    media_file = serializers.FileField(required=False)
    
    class Meta:
        model = Story
        fields = [
            'story_type', 'content', 'media_file', 'content_rating', 'is_nsfw'
        ]
    
    def validate(self, data):
        story_type = data.get('story_type')
        content = data.get('content')
        media_file = data.get('media_file')
        
        if story_type == 'text' and not content:
            raise serializers.ValidationError("Content is required for text stories.")
        
        if story_type in ['image', 'video'] and not media_file:
            raise serializers.ValidationError(f"Media file is required for {story_type} stories.")
        
        return data


class StoryViewSerializer(serializers.ModelSerializer):
    viewer = UserSerializer(read_only=True)
    
    class Meta:
        model = StoryView
        fields = ['id', 'story', 'viewer', 'viewed_at']
        read_only_fields = ['id', 'viewer', 'viewed_at']


class StoryReactionSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = StoryReaction
        fields = ['id', 'story', 'user', 'reaction_type', 'reacted_at']
        read_only_fields = ['id', 'user', 'reacted_at']


class StoryReplySerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = StoryReply
        fields = ['id', 'story', 'user', 'reply_text', 'replied_at']
        read_only_fields = ['id', 'user', 'replied_at']


# ========== GROUP EVENT SERIALIZERS ==========

class EventRSVPSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = EventRSVP
        fields = ['id', 'event', 'user', 'status', 'responded_at', 'created_at', 'updated_at']
        read_only_fields = ['id', 'user', 'responded_at', 'created_at', 'updated_at']


class GroupEventSerializer(serializers.ModelSerializer):
    created_by = UserSerializer(read_only=True)
    rsvps = EventRSVPSerializer(many=True, read_only=True)
    rsvp_count = serializers.SerializerMethodField()
    user_rsvp_status = serializers.SerializerMethodField()
    
    class Meta:
        model = GroupEvent
        fields = [
            'id', 'group', 'created_by', 'title', 'description', 'location',
            'start_time', 'end_time', 'is_active', 'rsvps', 'rsvp_count',
            'user_rsvp_status', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']
    
    def get_rsvp_count(self, obj):
        return obj.rsvps.count()
    
    def get_user_rsvp_status(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            rsvp = obj.rsvps.filter(user=request.user).first()
            return rsvp.status if rsvp else None
        return None


class GroupEventCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = GroupEvent
        fields = [
            'group', 'title', 'description', 'location', 'start_time', 'end_time'
        ]
    
    def validate(self, data):
        start_time = data.get('start_time')
        end_time = data.get('end_time')
        
        if start_time and end_time and start_time >= end_time:
            raise serializers.ValidationError("End time must be after start time.")
        
        if start_time and start_time < timezone.now():
            raise serializers.ValidationError("Start time cannot be in the past.")
        
        return data


# ========== ENHANCED SERIALIZERS ==========

class PostDetailSerializer(PostSerializer):
    """Detailed post serializer with all related data"""
    comments = PostCommentSerializer(many=True, read_only=True)
    reactions = PostReactionSerializer(many=True, read_only=True)
    mentions = PostMentionSerializer(many=True, read_only=True)
    
    class Meta(PostSerializer.Meta):
        fields = PostSerializer.Meta.fields + ['comments', 'reactions', 'mentions']


class StoryDetailSerializer(StorySerializer):
    """Detailed story serializer with views and reactions"""
    views = StoryViewSerializer(many=True, read_only=True)
    reactions = StoryReactionSerializer(many=True, read_only=True)
    replies = StoryReplySerializer(many=True, read_only=True)
    
    class Meta(StorySerializer.Meta):
        fields = StorySerializer.Meta.fields + ['views', 'reactions', 'replies']


class FeedPostSerializer(PostSerializer):
    """Lightweight serializer for feed display"""
    class Meta(PostSerializer.Meta):
        fields = [
            'id', 'author', 'content', 'visibility', 'is_paid', 'price',
            'content_rating', 'is_nsfw', 'media', 'tags', 'comments_count',
            'reactions_count', 'is_liked_by_user', 'is_paid_by_user', 'created_at'
        ]


class UserStoriesSerializer(serializers.Serializer):
    """Serializer for user's stories collection"""
    user = UserSerializer(read_only=True)
    stories = StorySerializer(many=True, read_only=True)
    total_stories = serializers.SerializerMethodField()
    
    def get_total_stories(self, obj):
        return obj['stories'].count()


# ========== CONTENT FILTERING SERIALIZERS ==========

class ContentFilterSerializer(serializers.Serializer):
    """Serializer for content filtering preferences"""
    content_rating = serializers.ChoiceField(
        choices=[('general', 'General'), ('teen', 'Teen'), ('mature', 'Mature'), ('nsfw', 'NSFW')],
        required=False
    )
    show_nsfw = serializers.BooleanField(default=False)
    require_age_verification = serializers.BooleanField(default=True)
    gender_filter = serializers.ChoiceField(
        choices=[('male', 'Male'), ('female', 'Female'), ('trans', 'Transgender'), ('other', 'Other')],
        required=False
    )


class PostSearchSerializer(serializers.Serializer):
    """Serializer for post search and filtering"""
    query = serializers.CharField(required=False)
    author = serializers.IntegerField(required=False)
    group = serializers.IntegerField(required=False)
    content_rating = serializers.ChoiceField(
        choices=[('general', 'General'), ('teen', 'Teen'), ('mature', 'Mature'), ('nsfw', 'NSFW')],
        required=False
    )
    is_paid = serializers.BooleanField(required=False)
    tags = serializers.ListField(child=serializers.CharField(), required=False)
    date_from = serializers.DateTimeField(required=False)
    date_to = serializers.DateTimeField(required=False)
