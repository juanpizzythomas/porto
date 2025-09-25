from django.urls import path
from .views import *

app_name = "django_chat"

urlpatterns = [
    # ========== GROUP URLs ==========
    path("groups/", GroupListView.as_view(), name="groups"),
    path("groups/discover/", GroupDiscoverView.as_view(), name="group_discover"),
    path("groups/create/", GroupCreateView.as_view(), name="group_create"),
    path("groups/<int:pk>/", GroupDetailView.as_view(), name="group_detail"),
    path("groups/join/", GroupJoinView.as_view(), name="group_join"),
    path("groups/leave/", GroupLeaveView.as_view(), name="group_leave"),
    
    # ========== MESSAGE URLs ==========
    path("messages/", MessageListView.as_view(), name="messages"),
    path("messages/create/", MessageCreateView.as_view(), name="message_create"),
    path("messages/mark-read/", MessageMarkReadView.as_view(), name="message_mark_read"),
    
    # ========== DIRECT MESSAGE URLs ==========
    path("direct-messages/", DirectMessagesView.as_view(), name="direct_messages"),
    path("direct-messages/create/", DirectMessageCreateView.as_view(), name="direct_message_create"),
    
    # ========== USER URLs ==========
    path("users/", ChatUsersView.as_view(), name="chat_users"),
    
    # ========== VIDEO CALL URLs ==========
    path("video-calls/create/", VideoCallCreateView.as_view(), name="video_call_create"),
    path("video-calls/<int:pk>/update/", VideoCallUpdateView.as_view(), name="video_call_update"),
    path("video-calls/history/", VideoCallHistoryView.as_view(), name="video_call_history"),
    
    # ========== CALL REQUEST URLs ==========
    path("call-requests/create/", CallRequestCreateView.as_view(), name="call_request_create"),
    path("call-requests/", CallRequestListView.as_view(), name="call_requests"),
    path("call-requests/<int:pk>/action/", CallRequestActionView.as_view(), name="call_request_action"),
    
    # ========== CALL SESSION URLs ==========
    path("call-sessions/create/", CallSessionCreateView.as_view(), name="call_session_create"),
    path("call-sessions/<int:pk>/update/", CallSessionUpdateView.as_view(), name="call_session_update"),
    
    # ========== CALL RATING URLs ==========
    path("call-ratings/create/", CallRatingCreateView.as_view(), name="call_rating_create"),
    
    # ========== CHAT ROOM URLs ==========
    path("chat-rooms/", ChatRoomListView.as_view(), name="chat_rooms"),
    
    # ========== USER ACTIVITY URLs ==========
    path("activity/update/", UserActivityView.as_view(), name="user_activity"),
    path("online-users/", OnlineUsersView.as_view(), name="online_users"),
    
    # ========== MUTE/UNMUTE URLs ==========
    path("mute-user/", MuteUserView.as_view(), name="mute_user"),
    path("unmute-user/", UnmuteUserView.as_view(), name="unmute_user"),
    path("muted-users/", MutedUsersView.as_view(), name="muted_users"),
]