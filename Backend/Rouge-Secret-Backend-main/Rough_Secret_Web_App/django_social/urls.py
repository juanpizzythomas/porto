from django.urls import path
from .views import *

app_name = "django_social"

urlpatterns = [
    # ========== POST URLs ==========
    path("posts/", PostListView.as_view(), name="posts"),
    path("posts/create/", PostCreateView.as_view(), name="post_create"),
    path("posts/<int:pk>/", PostDetailView.as_view(), name="post_detail"),
    path("posts/search/", PostSearchView.as_view(), name="post_search"),
    
    # ========== POST INTERACTION URLs ==========
    path("posts/comment/", PostCommentView.as_view(), name="post_comment"),
    path("posts/reaction/", PostReactionView.as_view(), name="post_reaction"),
    path("posts/payment/", PostPaymentView.as_view(), name="post_payment"),
    
    # ========== STORY URLs ==========
    path("stories/", StoryListView.as_view(), name="stories"),
    path("stories/create/", StoryCreateView.as_view(), name="story_create"),
    path("stories/<int:pk>/", StoryDetailView.as_view(), name="story_detail"),
    path("stories/reaction/", StoryReactionView.as_view(), name="story_reaction"),
    path("stories/reply/", StoryReplyView.as_view(), name="story_reply"),
    path("stories/user/", UserStoriesView.as_view(), name="user_stories"),
    path("stories/user/<int:user_id>/", UserStoriesView.as_view(), name="user_stories_detail"),
    
    # ========== GROUP EVENT URLs ==========
    path("events/", GroupEventListView.as_view(), name="events"),
    path("events/create/", GroupEventCreateView.as_view(), name="event_create"),
    path("events/rsvp/", EventRSVPView.as_view(), name="event_rsvp"),
    
    # ========== CONTENT FILTERING URLs ==========
    path("content-filter/", ContentFilterView.as_view(), name="content_filter"),
    
    # ========== TAG URLs ==========
    path("tags/", TagListView.as_view(), name="tags"),
    
    # ========== USER CONTENT URLs ==========
    path("user/posts/", UserPostsView.as_view(), name="user_posts"),
    path("user/posts/<int:user_id>/", UserPostsView.as_view(), name="user_posts_detail"),
    path("user/content-stats/", UserContentStatsView.as_view(), name="user_content_stats"),
    path("user/content-stats/<int:user_id>/", UserContentStatsView.as_view(), name="user_content_stats_detail"),
    path("user/medias/", UserMediasView.as_view(), name="user_medias"),
    path("user/photos/", UserPhotosView.as_view(), name="user_photos"),
    path("user/photos/<int:user_id>/", UserPhotosView.as_view(), name="user_photos_detail"),
    path("user/videos/", UserVideosView.as_view(), name="user_videos"),
    path("user/videos/<int:user_id>/", UserVideosView.as_view(), name="user_videos_detail"),
]