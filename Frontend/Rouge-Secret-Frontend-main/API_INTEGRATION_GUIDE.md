# RougeSecret Frontend-Backend API Integration Guide

## Overview

This document provides a comprehensive guide on how the RougeSecret frontend integrates with the backend APIs. The integration is built using a centralized API service layer with proper error handling, authentication, and real-time communication.

## Architecture

### 1. API Service Layer (`src/services/api.js`)

The API service layer provides a centralized interface for all backend communication:

- **Base Configuration**: Axios instance with default settings, interceptors for authentication and error handling
- **Endpoint Organization**: APIs are organized by feature (auth, social, chat, streaming, payments, etc.)
- **Request/Response Interceptors**: Automatic token management and error handling
- **WebSocket Support**: Real-time communication endpoints

### 2. API Integration Layer (`src/services/apiIntegration.js`)

The integration layer provides high-level functions with built-in error handling and user feedback:

- **Response Handling**: Standardized response processing
- **Error Management**: Centralized error handling with toast notifications
- **Data Transformation**: Consistent data formatting across components
- **Loading States**: Built-in loading state management

### 3. Context Management (`src/context/AuthContext.js`)

Global state management for authentication and user data:

- **Authentication State**: User login/logout, token management
- **Profile Management**: User profile updates and data persistence
- **Protected Routes**: Route protection based on authentication status

## API Endpoints Integration

### Authentication & User Management

#### Endpoints Integrated:
- `POST /auth/login/` - User login
- `POST /auth/register/` - User registration
- `POST /auth/verify/` - Email verification
- `POST /auth/forgot-password/` - Forgot password
- `GET /auth/profile/` - Get user profile
- `PATCH /auth/profile/` - Update user profile
- `GET /auth/wallet/` - Get user wallet
- `GET /auth/transactions/` - Get coin transactions
- `GET /auth/coin-packages/` - Get coin packages

#### Frontend Integration:
```javascript
// Using the integration layer
import { authIntegration } from '../services/apiIntegration';

// Login
const login = async (credentials) => {
  const response = await authIntegration.login(credentials);
  // Automatic token storage and user state update
};

// Get profile
const profile = await authIntegration.getProfile();

// Update profile
const updatedProfile = await authIntegration.updateProfile(profileData);
```

### Social Features

#### Endpoints Integrated:
- `GET /social/posts/` - Get posts feed
- `POST /social/posts/create/` - Create post
- `PUT /social/posts/<id>/` - Update post
- `DELETE /social/posts/<id>/` - Delete post
- `POST /social/posts/comment/` - Comment on post
- `POST /social/posts/reaction/` - React to post
- `POST /social/posts/payment/` - Pay for premium post
- `GET /social/stories/` - Get stories
- `POST /social/stories/create/` - Create story

#### Frontend Integration:
```javascript
// Using the integration layer
import { socialIntegration } from '../services/apiIntegration';

// Get posts with pagination
const posts = await socialIntegration.getPosts({ page: 1, limit: 10 });

// Create post
const newPost = await socialIntegration.createPost(postData);

// React to post
await socialIntegration.reactToPost(postId, 'like');

// Comment on post
await socialIntegration.commentPost(postId, commentText);
```

### Chat & Communication

#### Endpoints Integrated:
- `GET /chat/groups/` - Get user groups
- `POST /chat/groups/create/` - Create group
- `GET /chat/groups/<id>/messages/` - Get group messages
- `POST /chat/messages/create/` - Send message
- `POST /chat/video-calls/create/` - Create video call
- `GET /chat/video-calls/history/` - Get call history

#### Frontend Integration:
```javascript
// Using the integration layer
import { chatIntegration, websocketIntegration } from '../services/apiIntegration';

// Get groups
const groups = await chatIntegration.getGroups();

// Create group
const newGroup = await chatIntegration.createGroup(groupData);

// Send message
await chatIntegration.sendMessage(groupId, messageText);

// WebSocket connection for real-time chat
const ws = websocketIntegration.createConnection(
  websocketIntegration.getWebSocketUrls().chat,
  onMessage,
  onError,
  onClose
);
```

### Live Streaming

#### Endpoints Integrated:
- `GET /streaming/streams/` - Get live streams
- `POST /streaming/streams/create/` - Start stream
- `PUT /streaming/streams/<id>/` - Update stream
- `DELETE /streaming/streams/<id>/` - End stream
- `POST /streaming/streams/message/` - Send stream message
- `POST /streaming/streams/gift/` - Send stream gift
- `POST /streaming/follow-streamer/` - Follow streamer

#### Frontend Integration:
```javascript
// Using the integration layer
import { streamingIntegration } from '../services/apiIntegration';

// Get streams
const streams = await streamingIntegration.getStreams();

// Create stream
const newStream = await streamingIntegration.createStream(streamData);

// Send stream message
await streamingIntegration.sendStreamMessage(streamId, message);

// Follow streamer
await streamingIntegration.followStreamer(streamerId);
```

### Store & Payments

#### Endpoints Integrated:
- `GET /store/products/` - Get products
- `POST /store/seller/products/create/` - Create product
- `PUT /store/seller/products/<id>/update/` - Update product
- `DELETE /store/seller/products/<id>/delete/` - Delete product
- `POST /store/orders/create/` - Create order
- `POST /payments/coin-purchase/` - Purchase coins
- `GET /payments/payment-methods/` - Get payment methods

#### Frontend Integration:
```javascript
// Using the integration layer
import { storeIntegration, paymentsIntegration } from '../services/apiIntegration';

// Get products
const products = await storeIntegration.getProducts();

// Create product
const newProduct = await storeIntegration.createProduct(productData);

// Purchase coins
await paymentsIntegration.purchaseCoins(packageData);

// Get wallet
const wallet = await paymentsIntegration.getWallet();
```

### Notifications

#### Endpoints Integrated:
- `GET /notifications/notifications/` - Get notifications
- `POST /notifications/notifications/mark-read/` - Mark as read
- `GET /notifications/notifications/unread-count/` - Get unread count
- `GET /notifications/preferences/` - Get preferences
- `PATCH /notifications/preferences/` - Update preferences

#### Frontend Integration:
```javascript
// Using the integration layer
import { notificationsIntegration } from '../services/apiIntegration';

// Get notifications
const notifications = await notificationsIntegration.getNotifications();

// Mark as read
await notificationsIntegration.markNotificationsRead(notificationIds);

// Get unread count
const unreadCount = await notificationsIntegration.getUnreadCount();
```

## Real-time Communication

### WebSocket Integration

The frontend supports real-time communication through WebSocket connections:

```javascript
// WebSocket URLs
const wsUrls = websocketIntegration.getWebSocketUrls();
// {
//   chat: 'ws://api.rougesecret.com/ws/chat/',
//   streaming: 'ws://api.rougesecret.com/ws/streaming/',
//   notifications: 'ws://api.rougesecret.com/ws/notifications/'
// }

// Create WebSocket connection
const ws = websocketIntegration.createConnection(
  wsUrl,
  (data) => {
    // Handle incoming messages
    console.log('Received:', data);
  },
  (error) => {
    // Handle errors
    console.error('WebSocket error:', error);
  },
  () => {
    // Handle connection close
    console.log('Connection closed');
  }
);
```

### Real-time Features

1. **Chat**: Real-time messaging, user presence, typing indicators
2. **Live Streaming**: Live chat, viewer count updates, gift notifications
3. **Notifications**: Real-time notification delivery

## Error Handling

### Centralized Error Management

```javascript
// API Error Handler
const handleApiError = (error, customMessage = null) => {
  const errorMessage = customMessage || 
    error?.response?.data?.message || 
    error?.response?.data?.detail || 
    error?.message || 
    'An error occurred. Please try again.';
  
  toast.error(errorMessage);
  throw error;
};
```

### Error Types Handled

- **Network Errors**: Connection issues, timeout
- **Authentication Errors**: Token expired, invalid credentials
- **Validation Errors**: Form validation, required fields
- **Server Errors**: 500 errors, service unavailable
- **Rate Limiting**: Too many requests

## Authentication Flow

### Token Management

```javascript
// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/auth';
    }
    return Promise.reject(error);
  }
);
```

### Authentication States

1. **Unauthenticated**: Redirect to login
2. **Authenticating**: Show loading state
3. **Authenticated**: Access to protected routes
4. **Token Expired**: Automatic logout and redirect

## File Upload Integration

### Supported File Types

- **Images**: JPG, PNG, GIF (max 50MB)
- **Videos**: MP4, MOV (max 500MB)
- **Documents**: PDF (max 50MB)

### Upload Integration

```javascript
// Using the file upload API
import { fileUploadIntegration } from '../services/apiIntegration';

// Upload image
const imageUrl = await fileUploadIntegration.uploadImage(file);

// Upload video
const videoUrl = await fileUploadIntegration.uploadVideo(file);

// Upload document
const documentUrl = await fileUploadIntegration.uploadDocument(file);
```

## Component Integration Examples

### Feed Component

```javascript
import React, { useState, useEffect } from 'react';
import { socialIntegration } from '../../services/apiIntegration';

const Feed = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPosts = async () => {
    try {
      const response = await socialIntegration.getPosts();
      setPosts(response);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const createPost = async (postData) => {
    try {
      const newPost = await socialIntegration.createPost(postData);
      setPosts(prev => [newPost, ...prev]);
    } catch (error) {
      console.error('Error creating post:', error);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Component JSX...
};
```

### Chat Component

```javascript
import React, { useState, useEffect, useRef } from 'react';
import { chatIntegration, websocketIntegration } from '../../services/apiIntegration';

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [wsConnection, setWsConnection] = useState(null);

  const createWebSocketConnection = (groupId) => {
    const wsUrl = `${websocketIntegration.getWebSocketUrls().chat}?group=${groupId}`;
    const ws = websocketIntegration.createConnection(
      wsUrl,
      (data) => {
        if (data.type === 'message') {
          setMessages(prev => [...prev, data.message]);
        }
      }
    );
    setWsConnection(ws);
  };

  const sendMessage = async (groupId, message) => {
    try {
      const response = await chatIntegration.sendMessage(groupId, message);
      setMessages(prev => [...prev, response]);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  // Component JSX...
};
```

## Best Practices

### 1. Error Handling
- Always use try-catch blocks for API calls
- Provide meaningful error messages to users
- Handle network errors gracefully

### 2. Loading States
- Show loading indicators during API calls
- Disable buttons during form submission
- Provide skeleton loading for content

### 3. Data Management
- Cache frequently accessed data
- Implement optimistic updates where appropriate
- Handle pagination for large datasets

### 4. Real-time Updates
- Clean up WebSocket connections on component unmount
- Handle reconnection logic for dropped connections
- Debounce rapid updates to prevent UI lag

### 5. Security
- Never store sensitive data in localStorage
- Validate all user inputs
- Sanitize data before sending to backend

## Testing

### API Integration Testing

```javascript
// Example test for API integration
import { authIntegration } from '../services/apiIntegration';

describe('Auth Integration', () => {
  test('should login user successfully', async () => {
    const credentials = { email: 'test@example.com', password: 'password' };
    const response = await authIntegration.login(credentials);
    expect(response).toHaveProperty('token');
    expect(response).toHaveProperty('user');
  });
});
```

## Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure backend allows frontend domain
2. **Authentication Issues**: Check token format and expiration
3. **WebSocket Connection**: Verify WebSocket URL and authentication
4. **File Upload**: Check file size limits and supported formats

### Debug Tools

- Browser Network tab for API requests
- WebSocket tab for real-time connections
- Console logs for error messages
- React DevTools for state management

## Conclusion

This integration provides a robust, scalable foundation for the RougeSecret application. The centralized API service layer ensures consistent communication with the backend, while the integration layer provides a clean, user-friendly interface for components. The real-time features enhance user experience, and comprehensive error handling ensures reliability.

For questions or issues, refer to the backend API documentation and the component-specific integration examples provided above. 