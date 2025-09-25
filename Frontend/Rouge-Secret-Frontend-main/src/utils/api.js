import axios from 'axios';
// Remove this import as we're defining URLs here
// import { API_BASE_URL } from '../layouts/theme';

// API Configuration
export const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://127.0.0.1:8000";
export const BACKEND_URL_DEPOLYED = "http://15.236.144.138:8000";
export const BACKEND_URL_LOCAL = "http://127.0.0.1:8000";

// API Base URLs - Django backend now uses /api/ prefix
export const API_BASE_URL = process.env.NODE_ENV === 'production' ? `${BACKEND_URL_DEPOLYED}/api` : `${BACKEND_URL_LOCAL}/api`;

// WebSocket URLs
export const WS_BASE_URL = API_BASE_URL.replace('http', 'ws');
export const WS_BASE_URL_LOCAL = BACKEND_URL_LOCAL.replace('http', 'ws');

// Create axios instance with default config
const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    console.error('API Error:', error.response?.status, error.response?.data);
    console.error('Error URL:', error.config?.url);
    console.error('Error method:', error.config?.method);
    console.error('Error headers:', error.config?.headers);
    
    if (error.response?.status === 401) {
      console.log('401 Unauthorized - Token might be invalid or expired');
      console.log('Current token:', localStorage.getItem('token'));
      console.log('Current pathname:', window.location.pathname);
      
      // Try to refresh token if we have a refresh token
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken && !error.config._retry) {
        try {
          error.config._retry = true;
          const refreshResponse = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {
            refresh: refreshToken
          });
          
          if (refreshResponse.data?.access) {
            localStorage.setItem('token', refreshResponse.data.access);
            error.config.headers.Authorization = `Bearer ${refreshResponse.data.access}`;
            return api.request(error.config);
          }
        } catch (refreshError) {
          console.error('Token refresh failed:', refreshError);
        }
      }
      
      // If refresh failed or no refresh token, redirect to login
      if (window.location.pathname !== '/auth' && window.location.pathname !== '/login') {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        console.log('Redirecting to /auth due to 401 error');
        window.location.href = '/auth';
      }
    }
    return Promise.reject(error);
  }
);

const API_BASE_URL_FRONTEND = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000/api';

// API endpoints for store functionality
export const API_ENDPOINTS = {
  // Product endpoints (public marketplace)
  PRODUCTS: `${API_BASE_URL_FRONTEND}/storefront/products/`,
  PRODUCT_DETAIL: (id) => `${API_BASE_URL_FRONTEND}/storefront/products/${id}/`,

  // Seller product endpoints (authenticated user products)
  PRODUCT_CREATE: `${API_BASE_URL_FRONTEND}/storefront/seller/products/create/`,
  PRODUCT_UPDATE: (id) => `${API_BASE_URL_FRONTEND}/storefront/seller/products/${id}/update/`,
  PRODUCT_DELETE: (id) => `${API_BASE_URL_FRONTEND}/storefront/seller/products/${id}/delete/`,

  // User products
  USER_PRODUCTS: `${API_BASE_URL_FRONTEND}/storefront/seller/products/`,
  USER_PRODUCT_DETAIL: (id) => `${API_BASE_URL_FRONTEND}/storefront/seller/products/${id}/`,

  // Categories
  CATEGORIES: `${API_BASE_URL_FRONTEND}/storefront/categories/`,
  SUBCATEGORIES: `${API_BASE_URL_FRONTEND}/storefront/subcategories/`,

  // Notifications
  NOTIFICATIONS: `${API_BASE_URL_FRONTEND}/notify/notifications/`,
  NOTIFICATION_MARK_READ: (id) => `${API_BASE_URL_FRONTEND}/notify/notifications/${id}/mark-read/`,
  
  // Authentication
  LOGIN: `${API_BASE_URL_FRONTEND}/auth/login/`,
  REGISTER: `${API_BASE_URL_FRONTEND}/auth/register/`,
  LOGOUT: `${API_BASE_URL_FRONTEND}/auth/logout/`,
  REFRESH_TOKEN: `${API_BASE_URL_FRONTEND}/auth/token/refresh/`,
  USER_PROFILE: `${API_BASE_URL_FRONTEND}/auth/profile/`,
  
  // Store settings
  STORE_SETTINGS: `${API_BASE_URL_FRONTEND}/storefront/seller/settings/`,
};

// API request helper
export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem('auth_token');
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
  };

  const config = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers,
    },
  };

  try {
    const response = await fetch(endpoint, config);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
};

// Product API functions
export const productAPI = {
  // Get all products (marketplace)
  getProducts: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiRequest(`${API_ENDPOINTS.PRODUCTS}?${queryString}`);
  },
  
  // Get approved products only
  getApprovedProducts: (params = {}) => {
    const queryParams = { ...params, is_approved: true };
    const queryString = new URLSearchParams(queryParams).toString();
    return apiRequest(`${API_ENDPOINTS.PRODUCTS}?${queryString}`);
  },
  
  // Get product details
  getProductDetails: (productId) => {
    return apiRequest(API_ENDPOINTS.PRODUCT_DETAIL(productId));
  },
  
  // Create new product
  createProduct: (productData) => {
    // Check if productData is FormData (for file uploads)
    if (productData instanceof FormData) {
      const token = localStorage.getItem('auth_token');
      
      return fetch(API_ENDPOINTS.PRODUCT_CREATE, {
        method: 'POST',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: productData,
      }).then(response => {
        if (!response.ok) {
          return response.json().then(errorData => {
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
          });
        }
        return response.json();
      });
    } else {
      return apiRequest(API_ENDPOINTS.PRODUCT_CREATE, {
        method: 'POST',
        body: JSON.stringify(productData),
      });
    }
  },
  
  // Update product
  updateProduct: (productId, productData) => {
    return apiRequest(API_ENDPOINTS.PRODUCT_UPDATE(productId), {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },
  
  // Delete product
  deleteProduct: (productId) => {
    return apiRequest(API_ENDPOINTS.PRODUCT_DELETE(productId), {
      method: 'DELETE',
    });
  },
  
  // Get user's products
  getUserProducts: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiRequest(`${API_ENDPOINTS.USER_PRODUCTS}?${queryString}`);
  },
  
  // Get user's product details
  getUserProductDetails: (productId) => {
    return apiRequest(API_ENDPOINTS.USER_PRODUCT_DETAIL(productId));
  },
};

// Notification API functions
export const notificationAPI = {
  // Get notifications
  getNotifications: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiRequest(`${API_ENDPOINTS.NOTIFICATIONS}?${queryString}`);
  },

  // Mark notification as read
  markAsRead: (notificationId) => {
    return apiRequest(API_ENDPOINTS.NOTIFICATION_MARK_READ(notificationId), {
      method: 'POST',
    });
  },
};

// Category API functions
export const categoryAPI = {
  getCategories: () => {
    return apiRequest(API_ENDPOINTS.CATEGORIES);
  },
  
  getSubcategories: (categoryId = null) => {
    const url = categoryId 
      ? `${API_ENDPOINTS.SUBCATEGORIES}?category=${categoryId}`
      : API_ENDPOINTS.SUBCATEGORIES;
    return apiRequest(url);
  },
};

// Authentication API functions
export const authAPI = {
  login: (credentials) => {
    return apiRequest(API_ENDPOINTS.LOGIN, {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },
  
  register: (userData) => {
    return apiRequest(API_ENDPOINTS.REGISTER, {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },
  
  logout: () => {
    return apiRequest(API_ENDPOINTS.LOGOUT, {
      method: 'POST',
    });
  },
  
  refreshToken: (refreshToken) => {
    return apiRequest(API_ENDPOINTS.REFRESH_TOKEN, {
      method: 'POST',
      body: JSON.stringify({ refresh: refreshToken }),
    });
  },
  
  getUserProfile: () => {
    return apiRequest(API_ENDPOINTS.USER_PROFILE);
  },
};



// Social API - Updated to match Django backend endpoints
export const socialAPI = {
  // Posts
  getPosts: (params = {}) => api.get('/social/posts/', { params }),
  createPost: (postData) => {
    // Special handling for file uploads - don't set Content-Type header
    const token = localStorage.getItem('token');
    const headers = {
      Authorization: `Bearer ${token}`,
      // Don't set Content-Type - let browser set it automatically for FormData
    };
    return axios.post(`${API_BASE_URL}/social/posts/create/`, postData, { headers });
  },
  getPostDetails: (id) => api.get(`/social/posts/${id}/`),
  updatePost: (id, postData) => {
    // Special handling for file uploads - don't set Content-Type header
    const token = localStorage.getItem('token');
    const headers = {
      Authorization: `Bearer ${token}`,
      // Don't set Content-Type - let browser set it automatically for FormData
    };
    return axios.put(`${API_BASE_URL}/social/posts/${id}/`, postData, { headers });
  },
  deletePost: (id) => api.delete(`/social/posts/${id}/`),
  searchPosts: (query) => api.get('/social/posts/search/', { params: { q: query } }),
  
  // Post Interactions
  commentPost: (postId, comment) => api.post('/social/posts/comment/', { post: postId, comment }),
  reactToPost: (postId, reactionData) => api.post('/social/posts/reaction/', { post: postId, ...reactionData }),
  payForPost: (postId, amount) => api.post('/social/posts/payment/', { post: postId, amount }),
  likePost: (postId, isLiked) => api.post('/social/posts/reaction/', { post: postId, like: isLiked }),
  
  // Stories
  getStories: () => api.get('/social/stories/'),
  createStory: (storyData) => {
    // Special handling for file uploads - don't set Content-Type header
    const token = localStorage.getItem('token');
    const headers = {
      Authorization: `Bearer ${token}`,
      // Don't set Content-Type - let browser set it automatically for FormData
    };
    return axios.post(`${API_BASE_URL}/social/stories/create/`, storyData, { headers });
  },
  getStoryDetails: (id) => api.get(`/social/stories/${id}/`),
  reactToStory: (storyId, reaction) => api.post('/social/stories/reaction/', { story: storyId, reaction }),
  replyToStory: (storyId, reply) => api.post('/social/stories/reply/', { story: storyId, reply }),
  getUserStories: () => api.get('/social/stories/user/'),
  
  // Group Events
  getEvents: () => api.get('/social/events/'),
  createEvent: (eventData) => api.post('/social/events/create/', eventData),
  rsvpEvent: (eventId, rsvp) => api.post('/social/events/rsvp/', { event: eventId, rsvp }),
  
  // Content Filtering
  getContentFilter: () => api.get('/social/content-filter/'),
  updateContentFilter: (filterData) => api.post('/social/content-filter/', filterData),
  
  // Tags
  getTags: () => api.get('/social/tags/'),
  
  // User Content
  getUserPosts: (userId) => api.get(`/social/user/posts/${userId}/`),
  getUserContentStats: (userId) => api.get(`/social/user/content-stats/${userId}/`),
  getUserMedias: () => api.get('/social/user/medias/'),
  
  // User Management
  getUserByUsername: (username) => api.get(`/auth/user/username/${username}/`),
  getUserById: (userId) => api.get(`/auth/user/id/${userId}/`),
  followUser: (userId) => api.post('/auth/follow/', { user: userId }),
  unfollowUser: (userId) => api.post('/auth/unfollow/', { user: userId }),
  
  // Groups (moved from chat to social for frontend compatibility)
  getGroups: () => api.get('/chat/groups/'),
  getDiscoverGroups: () => api.get('/chat/groups/discover/'),
  createGroup: (groupData) => {
    // Special handling for file uploads - don't set Content-Type header
    const token = localStorage.getItem('token');
    const headers = {
      Authorization: `Bearer ${token}`,
      // Don't set Content-Type - let browser set it automatically for FormData
    };
    return axios.post(`${API_BASE_URL}/chat/groups/create/`, groupData, { headers });
  },
  getGroupDetails: (id) => api.get(`/chat/groups/${id}/`),
  updateGroup: (id, groupData) => {
    // Special handling for file uploads - don't set Content-Type header
    const token = localStorage.getItem('token');
    const headers = {
      Authorization: `Bearer ${token}`,
      // Don't set Content-Type - let browser set it automatically for FormData
    };
    return axios.patch(`${API_BASE_URL}/chat/groups/${id}/`, groupData, { headers });
  },
  deleteGroup: (id) => api.delete(`/chat/groups/${id}/`),
  joinGroup: (groupId) => api.post('/chat/groups/join/', { group_id: groupId }),
  leaveGroup: (groupId) => api.post('/chat/groups/leave/', { group_id: groupId }),
  getGroupPosts: (groupId) => api.get('/social/posts/', { params: { group: groupId } }),
  
  // Additional social endpoints for frontend compatibility
  getGroupMembersList: () => api.get('/chat/groups/members/'),
  joinGroupById: (groupId) => api.post(`/chat/groups/${groupId}/join/`, {}),
  leaveGroupById: (groupId) => api.patch(`/chat/groups/${groupId}/leave/`, {}),
};

// Chat API - Updated to match Django backend endpoints
export const chatAPI = {
  // Groups
  getGroups: () => api.get('/chat/groups/'),
  createGroup: (groupData) => api.post('/chat/groups/create/', groupData),
  getGroupDetails: (id) => api.get(`/chat/groups/${id}/`),
  updateGroup: (id, groupData) => api.patch(`/chat/groups/${id}/`, groupData),
  deleteGroup: (id) => api.delete(`/chat/groups/${id}/`),
  joinGroup: (groupId) => api.post('/chat/groups/join/', { group_id: groupId }),
  leaveGroup: (groupId) => api.post('/chat/groups/leave/', { group_id: groupId }),
  
  // Messages
  getMessages: (groupId) => api.get(`/chat/messages/`, { params: { group_id: groupId } }),
  sendMessage: (groupId, message) => api.post('/chat/messages/create/', { group: groupId, message }),
  markMessagesRead: (messageIds) => api.post('/chat/messages/mark-read/', { messages: messageIds }),
  
  // Direct Messages
  getDirectMessages: (userId) => api.get(`/chat/direct-messages/`, { params: { user_id: userId } }),
  sendDirectMessage: (recipientId, message) => api.post('/chat/direct-messages/create/', { 
    recipient: recipientId, 
    content: message,
    type: 'chat',
    language: 'en'
  }),
  
  // Users
  getChatUsers: () => api.get('/chat/users/'),
  getOnlineUsers: () => api.get('/chat/online-users/'),
  updateActivity: () => api.post('/chat/activity/update/'),
  
  // Video Calls
  createVideoCall: (groupId) => api.post('/chat/video-calls/create/', { group: groupId }),
  updateCallStatus: (callId, status) => api.put(`/chat/video-calls/${callId}/update/`, { status }),
  getCallHistory: () => api.get('/chat/video-calls/history/'),
  
  // Call Requests
  createCallRequest: (requestData) => api.post('/chat/call-requests/create/', requestData),
  getCallRequests: () => api.get('/chat/call-requests/'),
  handleCallRequest: (requestId, action) => api.put(`/chat/call-requests/${requestId}/action/`, { action }),
  
  // Call Sessions
  createCallSession: (sessionData) => api.post('/chat/call-sessions/create/', sessionData),
  updateCallSession: (sessionId, status) => api.put(`/chat/call-sessions/${sessionId}/update/`, { status }),
  
  // Call Ratings
  rateCall: (ratingData) => api.post('/chat/call-ratings/create/', ratingData),
  
  // Chat Rooms
  getChatRooms: () => api.get('/chat/chat-rooms/'),
  
  // User Activity
  updateActivity: (activityData) => api.post('/chat/activity/update/', activityData),
  getOnlineUsers: () => api.get('/chat/online-users/'),
  
  // Mute/Unmute
  muteUser: (userId) => api.post('/chat/mute-user/', { user_id: userId }),
  unmuteUser: (userId) => api.post('/chat/unmute-user/', { user_id: userId }),
  getMutedUsers: () => api.get('/chat/muted-users/'),
};

// Live Streaming API - Updated to match Django backend endpoints
export const streamingAPI = {
  // Stream Sessions
  getStreams: () => api.get('/live/streams/'),
  createStream: (streamData) => api.post('/live/streams/create/', streamData),
  getStreamDetails: (id) => api.get(`/live/streams/${id}/`),
  updateStream: (id, streamData) => api.put(`/live/streams/${id}/`, streamData),
  endStream: (id) => api.delete(`/live/streams/${id}/`),
  searchStreams: (query) => api.get('/live/streams/search/', { params: { q: query } }),
  
  // Stream Interactions
  sendStreamMessage: (streamId, message) => api.post('/live/streams/message/', { stream: streamId, message }),
  reactToStream: (streamId, reaction) => api.post('/live/streams/reaction/', { stream: streamId, reaction }),
  sendStreamGift: (streamId, giftData) => api.post('/live/streams/gift/', { stream: streamId, ...giftData }),
  
  // Stream Watching
  startWatching: (streamId) => api.post('/live/streams/watch/', { stream: streamId }),
  stopWatching: (streamId) => api.post('/live/streams/stop-watching/', { stream: streamId }),
  
  // Fan Relationships
  followStreamer: (streamerId) => api.post('/live/follow-streamer/', { streamer: streamerId }),
  unfollowStreamer: (streamerId) => api.post('/live/unfollow-streamer/', { streamer: streamerId }),
  getStreamerFans: (streamerId) => api.get(`/live/streamer-fans/${streamerId}/`),
  
  // Streamer Analytics
  getStreamerDashboard: () => api.get('/live/streamer/dashboard/'),
  getStreamerEarnings: () => api.get('/live/streamer/earnings/'),
  
  // Streamer Payouts
  requestPayout: (payoutData) => api.post('/live/streamer/payouts/create/', payoutData),
  getPayoutHistory: () => api.get('/live/streamer/payouts/'),
  
  // Stream Moderation
  moderateStream: (streamId, moderationData) => api.post('/live/streams/moderate/', { stream: streamId, ...moderationData }),
  reportStream: (streamId, reportData) => api.post('/live/streams/report/', { stream: streamId, ...reportData }),
  
  // Stream Statistics
  getStreamStats: () => api.get('/live/streamer/stats/'),
};

// Payments API - Updated to match Django backend endpoints
export const paymentsAPI = {
  // Payment Methods
  getPaymentMethods: () => api.get('/pay/payment-methods/'),
  createPaymentMethod: (methodData) => api.post('/pay/payment-methods/create/', methodData),
  updatePaymentMethod: (id, methodData) => api.put(`/pay/payment-methods/${id}/update/`, methodData),
  deletePaymentMethod: (id) => api.delete(`/pay/payment-methods/${id}/delete/`),
  
  // Coin Purchases
  purchaseCoins: (purchaseData) => api.post('/pay/coin-purchase/', purchaseData),
  
  // Subscriptions
  getSubscriptionPlans: () => api.get('/pay/subscription-plans/'),
  createSubscription: (subscriptionData) => api.post('/pay/subscriptions/create/', subscriptionData),
  getSubscription: () => api.get('/pay/subscriptions/'),
  cancelSubscription: () => api.post('/pay/subscriptions/cancel/'),
  
  // Transaction History
  getTransactionHistory: () => api.get('/pay/transactions/'),
  
  // Payments
  getPayments: () => api.get('/pay/payments/'),
  getPaymentDetails: (id) => api.get(`/pay/payments/${id}/`),
  
  // Refunds
  requestRefund: (refundData) => api.post('/pay/refunds/request/', refundData),
  getRefundHistory: () => api.get('/pay/refunds/'),
  
  // Post Payments
  payForPost: (postId, amount) => api.post('/social/posts/payment/', { post: postId, amount }),
};

// Notifications API - Updated to match Django backend endpoints
export const notificationsAPI = {
  // Notifications
  getNotifications: () => api.get('/notify/notifications/'),
  getNotificationDetails: (id) => api.get(`/notify/notifications/${id}/`),
  markNotificationsRead: (notificationIds) => api.post('/notify/notifications/mark-read/', { notifications: notificationIds }),
  deleteNotification: (id) => api.delete(`/notify/notifications/${id}/delete/`),
  getUnreadCount: () => api.get('/notify/notifications/unread-count/'),
  
  // Notification Preferences
  getPreferences: () => api.get('/notify/preferences/'),
  updatePreferences: (preferences) => api.patch('/notify/preferences/', preferences),
  getTypePreferences: () => api.get('/notify/preferences/types/'),
  updateTypePreferences: (typePreferences) => api.post('/notify/preferences/types/', typePreferences),
  
  // Notification Delivery
  getDeliveryStatus: () => api.get('/notify/delivery-status/'),
  retryDelivery: () => api.post('/notify/retry/'),
  
  // User Settings
  getUserSettings: () => api.get('/notify/user/settings/'),
  updateUserSettings: (settings) => api.post('/notify/user/settings/', settings),
};

// Store API - Updated to match Django backend endpoints
export const storeAPI = {
  // Products
  getProducts: (params = {}) => api.get('/storefront/products/', { params }),
  getProductDetails: (id) => api.get(`/storefront/products/${id}/`),
  searchProducts: (query) => api.get('/storefront/products/search/', { params: { q: query } }),
  
  // Seller Products
  getSellerProducts: () => api.get('/storefront/seller/products/'),
  createProduct: (productData) => {
    // Special handling for file uploads - don't set Content-Type header
    const token = localStorage.getItem('token');
    const headers = {
      Authorization: `Bearer ${token}`,
      // Don't set Content-Type - let browser set it automatically for FormData
    };
    return axios.post(`${API_BASE_URL}/storefront/seller/products/create/`, productData, { headers });
  },
  updateProduct: (id, productData) => {
    // Special handling for file uploads - don't set Content-Type header
    const token = localStorage.getItem('token');
    const headers = {
      Authorization: `Bearer ${token}`,
      // Don't set Content-Type - let browser set it automatically for FormData
    };
    return axios.put(`${API_BASE_URL}/storefront/seller/products/${id}/update/`, productData, { headers });
  },
  deleteProduct: (id) => api.delete(`/storefront/seller/products/${id}/delete/`),
  
  // Product Reviews
  getProductReviews: (productId) => api.get(`/storefront/products/reviews/`, { params: { product: productId } }),
  createReview: (productId, reviewData) => api.post('/storefront/products/reviews/create/', { product: productId, ...reviewData }),
  
  // Orders
  getOrders: () => api.get('/storefront/orders/'),
  createOrder: (orderData) => api.post('/storefront/orders/create/', orderData),
  getOrderDetails: (id) => api.get(`/storefront/orders/${id}/`),
  
  // Seller Order Management
  getSellerOrders: () => api.get('/storefront/seller/orders/'),
  updateOrderStatus: (id, statusData) => api.put(`/storefront/seller/orders/${id}/status/`, statusData),
  
  // Inventory
  getInventory: () => api.get('/storefront/seller/inventory/'),
  updateInventory: (id, inventoryData) => api.put(`/storefront/seller/inventory/${id}/update/`, inventoryData),
  
  // Categories
  getCategories: () => api.get('/storefront/categories/'),
  
  // Store Analytics
  getStoreAnalytics: () => api.get('/storefront/seller/analytics/'),
  
  // Store Settings
  getStoreSettings: () => api.get('/storefront/seller/settings/'),
  updateStoreSettings: (settings) => api.patch('/storefront/seller/settings/', settings),
  
  // Admin Product Approval (for admin users)
  getPendingProducts: () => api.get('/storefront/admin/products/approval/'),
  approveProduct: (id, approvalData) => api.put(`/storefront/admin/products/${id}/approval-action/`, approvalData),
};

// User Management API - Consolidated from authAPI
export const userAPI = {
  searchUsers: (query) => api.get('/auth/search/', { params: { q: query } }),
  getRecommendations: () => api.get('/auth/recommendations/'),
  followUser: (userId) => api.post('/auth/follow/', { user: userId }),
  unfollowUser: (userId) => api.post('/auth/unfollow/', { user: userId }),
  getFollowers: (userId) => api.get(`/auth/followers/${userId}/`),
  getFollowing: (userId) => api.get(`/auth/following/${userId}/`),
  blockUser: (userId) => api.post('/auth/block/', { user: userId }),
  unblockUser: (userId) => api.post('/auth/unblock/', { user: userId }),
  
  // Additional user management features
  getUserProfile: (userId) => api.get(`/auth/user/id/${userId}/`),
  updateUserProfile: (userId, data) => api.patch(`/auth/profile/${userId}/`, data),
  getUserPosts: (userId) => api.get(`/social/user/posts/${userId}/`),
  getUserStories: (userId) => api.get(`/social/stories/user/${userId}/`),
};

// File Upload API
export const fileUploadAPI = {
  uploadImage: (file, type = 'image') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    
    return api.post('/upload/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  uploadVideo: (file) => fileUploadAPI.uploadImage(file, 'video'),
  uploadDocument: (file) => fileUploadAPI.uploadImage(file, 'document'),
};

// WebSocket API for real-time features
export const websocketAPI = {
  chat: `${API_BASE_URL.replace('http', 'ws')}/ws/chat/`,
  streaming: `${API_BASE_URL.replace('http', 'ws')}/ws/streaming/`,
  notifications: `${API_BASE_URL.replace('http', 'ws')}/ws/notifications/`,
};

// Debug function to check token status
export const debugTokenStatus = () => {
  const token = localStorage.getItem('token');
  const refreshToken = localStorage.getItem('refreshToken');
  const user = localStorage.getItem('user');
  
  console.log('=== Token Debug Info ===');
  console.log('Access Token:', token ? 'Present' : 'Missing');
  console.log('Refresh Token:', refreshToken ? 'Present' : 'Missing');
  console.log('User Data:', user ? 'Present' : 'Missing');
  console.log('Token Value:', token);
  console.log('User Value:', user);
  console.log('========================');
  
  return { token, refreshToken, user };
};

export default api;