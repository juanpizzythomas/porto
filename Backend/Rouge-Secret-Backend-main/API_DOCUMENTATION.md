# RougeSecret Backend API Documentation

## Overview
This document provides comprehensive API documentation for the RougeSecret backend, covering all major functionalities including authentication, social features, chat, live streaming, payments, notifications, and storefront.

## Base URL
```
https://api.rougesecret.com/api/v1/
```

## Authentication
All protected endpoints require JWT authentication. Include the token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 1. Authentication & User Management (`/auth/`)

### Authentication Endpoints
- `POST /auth/login/` - User login
- `POST /auth/logout/` - User logout
- `POST /auth/register/` - User registration
- `POST /auth/verify/` - Email verification
- `POST /auth/forgot-password/` - Forgot password
- `POST /auth/reset-password/` - Reset password

### User Management
- `GET /auth/profile/` - Get user profile
- `PATCH /auth/profile/` - Update user profile
- `GET /auth/search/` - Search users
- `GET /auth/recommendations/` - Get user recommendations

### Wallet & Coins
- `GET /auth/wallet/` - Get user wallet
- `GET /auth/transactions/` - Get coin transactions
- `GET /auth/coin-packages/` - Get coin packages
- `POST /auth/send-gift/` - Send gift to user

### Age Verification
- `POST /auth/age-verification/` - Submit age verification
- `GET /auth/age-verification/status/` - Get verification status

### User Analytics
- `GET /auth/analytics/` - Get user analytics
- `GET /auth/statistics/` - Get user statistics

### Follow System
- `POST /auth/follow/` - Follow user
- `POST /auth/unfollow/` - Unfollow user
- `GET /auth/followers/` - Get user followers
- `GET /auth/following/` - Get user following

### Settings
- `GET /auth/settings/` - Get user settings
- `PATCH /auth/settings/` - Update user settings

### Admin Endpoints
- `GET /auth/admin/users/` - Get all users (admin)
- `GET /auth/admin/platform-stats/` - Get platform statistics (admin)
- `GET /auth/admin/age-verifications/` - Get age verification requests (admin)
- `PATCH /auth/admin/age-verification/<id>/action/` - Approve/reject age verification (admin)

---

## 2. Social Features (`/social/`)

### Posts
- `GET /social/posts/` - Get posts feed
- `POST /social/posts/create/` - Create post
- `GET /social/posts/<id>/` - Get post details
- `PUT /social/posts/<id>/` - Update post
- `DELETE /social/posts/<id>/` - Delete post
- `GET /social/posts/search/` - Search posts

### Post Interactions
- `POST /social/posts/comment/` - Comment on post
- `POST /social/posts/reaction/` - React to post
- `POST /social/posts/payment/` - Pay for premium post

### Stories
- `GET /social/stories/` - Get stories feed
- `POST /social/stories/create/` - Create story
- `GET /social/stories/<id>/` - Get story details
- `POST /social/stories/reaction/` - React to story
- `POST /social/stories/reply/` - Reply to story
- `GET /social/stories/user/` - Get user stories

### Group Events
- `GET /social/events/` - Get group events
- `POST /social/events/create/` - Create event
- `POST /social/events/rsvp/` - RSVP to event

### Content Filtering
- `GET /social/content-filter/` - Get content filter settings
- `POST /social/content-filter/` - Update content filter settings

### Tags
- `GET /social/tags/` - Get available tags

### User Content
- `GET /social/user/posts/` - Get user posts
- `GET /social/user/content-stats/` - Get user content statistics

---

## 3. Chat & Communication (`/chat/`)

### Groups
- `GET /chat/groups/` - Get user groups
- `POST /chat/groups/create/` - Create group
- `GET /chat/groups/<id>/` - Get group details
- `PUT /chat/groups/<id>/` - Update group
- `DELETE /chat/groups/<id>/` - Delete group
- `POST /chat/groups/join/` - Join group
- `POST /chat/groups/leave/` - Leave group

### Messages
- `GET /chat/messages/` - Get group messages
- `POST /chat/messages/create/` - Send message
- `POST /chat/messages/mark-read/` - Mark messages as read

### Video Calls
- `POST /chat/video-calls/create/` - Create video call
- `PUT /chat/video-calls/<id>/update/` - Update call status
- `GET /chat/video-calls/history/` - Get call history

### Call Requests
- `POST /chat/call-requests/create/` - Create call request
- `GET /chat/call-requests/` - Get call requests
- `PUT /chat/call-requests/<id>/action/` - Accept/reject call request

### Call Sessions
- `POST /chat/call-sessions/create/` - Create call session
- `PUT /chat/call-sessions/<id>/update/` - Update session status

### Call Ratings
- `POST /chat/call-ratings/create/` - Rate call

### Chat Rooms
- `GET /chat/chat-rooms/` - Get chat rooms

### User Activity
- `POST /chat/activity/update/` - Update user activity
- `GET /chat/online-users/` - Get online users

### Mute/Unmute
- `POST /chat/mute-user/` - Mute user
- `POST /chat/unmute-user/` - Unmute user
- `GET /chat/muted-users/` - Get muted users

---

## 4. Live Streaming (`/streaming/`)

### Stream Sessions
- `GET /streaming/streams/` - Get live streams
- `POST /streaming/streams/create/` - Start stream
- `GET /streaming/streams/<id>/` - Get stream details
- `PUT /streaming/streams/<id>/` - Update stream
- `DELETE /streaming/streams/<id>/` - End stream
- `GET /streaming/streams/search/` - Search streams

### Stream Interactions
- `POST /streaming/streams/message/` - Send stream message
- `POST /streaming/streams/reaction/` - React to stream
- `POST /streaming/streams/gift/` - Send stream gift

### Stream Watching
- `POST /streaming/streams/watch/` - Start watching stream
- `POST /streaming/streams/stop-watching/` - Stop watching stream

### Fan Relationships
- `POST /streaming/follow-streamer/` - Follow streamer
- `POST /streaming/unfollow-streamer/` - Unfollow streamer
- `GET /streaming/streamer-fans/` - Get streamer fans

### Streamer Analytics
- `GET /streaming/streamer/dashboard/` - Get streamer dashboard
- `GET /streaming/streamer/earnings/` - Get streamer earnings

### Streamer Payouts
- `POST /streaming/streamer/payouts/create/` - Request payout
- `GET /streaming/streamer/payouts/` - Get payout history

### Stream Moderation
- `POST /streaming/streams/moderate/` - Moderate stream
- `POST /streaming/streams/report/` - Report stream

### Admin Stream Moderation
- `GET /streaming/admin/stream-reports/` - Get stream reports (admin)
- `PUT /streaming/admin/stream-reports/<id>/resolve/` - Resolve report (admin)

### Stream Statistics
- `GET /streaming/streamer/stats/` - Get stream statistics

---

## 5. Payments (`/payments/`)

### Payment Methods
- `GET /payments/payment-methods/` - Get payment methods
- `POST /payments/payment-methods/create/` - Add payment method
- `PUT /payments/payment-methods/<id>/update/` - Update payment method
- `DELETE /payments/payment-methods/<id>/delete/` - Delete payment method

### Coin Purchases
- `POST /payments/coin-purchase/` - Purchase coins

### Subscriptions
- `GET /payments/subscription-plans/` - Get subscription plans
- `POST /payments/subscriptions/create/` - Create subscription
- `GET /payments/subscriptions/` - Get subscription details
- `POST /payments/subscriptions/cancel/` - Cancel subscription

### Transaction History
- `GET /payments/transactions/` - Get transaction history

### Payments
- `GET /payments/payments/` - Get payment history
- `GET /payments/payments/<id>/` - Get payment details

### Refunds
- `POST /payments/refunds/request/` - Request refund
- `GET /payments/refunds/` - Get refund history

### Admin Payment Management
- `GET /payments/admin/payments/` - Get all payments (admin)
- `GET /payments/admin/refunds/` - Get refund requests (admin)
- `PUT /payments/admin/refunds/<id>/action/` - Approve/reject refund (admin)

### Payment Webhooks
- `POST /payments/webhooks/` - Payment gateway webhooks

### Payment Statistics
- `GET /payments/admin/payment-stats/` - Get payment statistics (admin)

---

## 6. Notifications (`/notifications/`)

### Notifications
- `GET /notifications/notifications/` - Get notifications
- `GET /notifications/notifications/<id>/` - Get notification details
- `POST /notifications/notifications/mark-read/` - Mark notifications as read
- `DELETE /notifications/notifications/<id>/delete/` - Delete notification
- `GET /notifications/notifications/unread-count/` - Get unread count

### Notification Preferences
- `GET /notifications/preferences/` - Get notification preferences
- `PATCH /notifications/preferences/` - Update preferences
- `GET /notifications/preferences/types/` - Get type-specific preferences
- `POST /notifications/preferences/types/` - Update type-specific preferences

### Notification Delivery
- `GET /notifications/delivery-status/` - Get delivery status
- `POST /notifications/retry/` - Retry failed delivery

### Admin Notification Management
- `GET /notifications/admin/templates/` - Get notification templates (admin)
- `POST /notifications/admin/templates/create/` - Create template (admin)
- `PUT /notifications/admin/templates/<id>/update/` - Update template (admin)
- `GET /notifications/admin/campaigns/` - Get notification campaigns (admin)
- `POST /notifications/admin/campaigns/create/` - Create campaign (admin)
- `GET /notifications/admin/campaigns/<id>/` - Get campaign details (admin)
- `PUT /notifications/admin/campaigns/<id>/` - Update campaign (admin)
- `POST /notifications/admin/campaigns/send/` - Send campaign (admin)
- `GET /notifications/admin/schedules/` - Get notification schedules (admin)
- `POST /notifications/admin/schedules/create/` - Create schedule (admin)
- `PUT /notifications/admin/schedules/<id>/update/` - Update schedule (admin)
- `GET /notifications/admin/stats/` - Get notification statistics (admin)

### User Notification Settings
- `GET /notifications/user/settings/` - Get user notification settings
- `POST /notifications/user/settings/` - Update user notification settings

---

## 7. Storefront (`/store/`)

### Products
- `GET /store/products/` - Get products
- `GET /store/products/<id>/` - Get product details
- `GET /store/products/search/` - Search products

### Seller Products
- `GET /store/seller/products/` - Get seller products
- `POST /store/seller/products/create/` - Create product
- `PUT /store/seller/products/<id>/update/` - Update product
- `DELETE /store/seller/products/<id>/delete/` - Delete product

### Product Reviews
- `GET /store/products/reviews/` - Get product reviews
- `POST /store/products/reviews/create/` - Create review

### Orders
- `GET /store/orders/` - Get user orders
- `POST /store/orders/create/` - Create order
- `GET /store/orders/<id>/` - Get order details

### Seller Order Management
- `GET /store/seller/orders/` - Get seller orders
- `PUT /store/seller/orders/<id>/status/` - Update order status

### Inventory
- `GET /store/seller/inventory/` - Get inventory
- `PUT /store/seller/inventory/<id>/update/` - Update inventory

### Categories
- `GET /store/categories/` - Get product categories

### Store Analytics
- `GET /store/seller/analytics/` - Get store analytics

### Admin Store Management
- `GET /store/admin/products/approval/` - Get products for approval (admin)
- `PUT /store/admin/products/<id>/approval-action/` - Approve/reject product (admin)

### Store Settings
- `GET /store/seller/settings/` - Get store settings
- `PATCH /store/seller/settings/` - Update store settings

---

## Common Response Format

### Success Response
```json
{
    "status": "success",
    "message": "Operation completed successfully",
    "data": {
        // Response data
    }
}
```

### Error Response
```json
{
    "status": "error",
    "message": "Error description",
    "errors": {
        // Field-specific errors
    }
}
```

### Paginated Response
```json
{
    "status": "success",
    "message": "Data retrieved successfully",
    "data": {
        "items": [],
        "total_pages": 10,
        "current_page": 1,
        "total_count": 100
    }
}
```

---

## Authentication Flow

1. **Register**: `POST /auth/register/`
2. **Verify Email**: `POST /auth/verify/`
3. **Login**: `POST /auth/login/`
4. **Use Token**: Include in Authorization header for protected endpoints
5. **Refresh Token**: `POST /auth/token/refresh/` when token expires

---

## Rate Limiting
- Public endpoints: 100 requests per minute
- Authenticated endpoints: 1000 requests per minute
- Admin endpoints: 5000 requests per minute

---

## Error Codes
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error

---

## WebSocket Endpoints
For real-time features (chat, live streaming, notifications):
- `ws://api.rougesecret.com/ws/chat/`
- `ws://api.rougesecret.com/ws/streaming/`
- `ws://api.rougesecret.com/ws/notifications/`

---

## File Upload
For file uploads (images, videos, documents):
- Use `multipart/form-data` content type
- Maximum file size: 50MB for images, 500MB for videos
- Supported formats: JPG, PNG, GIF, MP4, MOV, PDF

---

## Versioning
API versioning is handled through the URL path: `/api/v1/`

---

## Support
For API support and questions:
- Email: api-support@rougesecret.com
- Documentation: https://docs.rougesecret.com
- Status: https://status.rougesecret.com 