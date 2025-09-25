import {
    API_BASE_URL,
    BACKEND_URL,
    WS_BASE_URL,
    authAPI,
    socialAPI,
    chatAPI,
    streamingAPI,
    paymentsAPI,
    notificationsAPI,
    storeAPI,
    userAPI
} from './api';
import { toast } from 'react-toastify';

// Helper function to handle API responses
const handleResponse = (response) => {
  // Django REST Framework typically returns data in response.data
  const responseData = response.data || response;
  
  // Check if the response has the custom structure with status, message, data
  if (responseData && responseData.status !== undefined && responseData.data !== undefined) {
    return responseData.data;
  }
  
  // Fallback to the original structure
  return responseData;
};

// Helper function to handle errors
const handleError = (error, customMessage = null) => {
  const message = customMessage || 
    error.response?.data?.message || 
    error.response?.data?.error || 
    error.response?.data?.detail ||
    error.message || 
    'An error occurred';
  
  toast.error(message);
  throw error;
};

// Authentication Integration
export const authIntegration = {
  // Login with proper error handling
  login: async (credentials) => {
    try {
      const response = await authAPI.login(credentials);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Login failed. Please check your credentials.');
    }
  },

  // Register with proper error handling
  register: async (userData) => {
    try {
      const response = await authAPI.register(userData);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Registration failed. Please try again.');
    }
  },

  // Logout
  logout: async () => {
    try {
      const response = await authAPI.logout();
      return handleResponse(response);
    } catch (error) {
      // Don't show error for logout, just clear local storage
      console.error('Logout error:', error);
    }
  },

  // Get user profile
  getProfile: async () => {
    try {
      const response = await authAPI.getProfile();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load profile.');
    }
  },

  // Update user profile
  updateProfile: async (profileData) => {
    try {
      const response = await authAPI.updateProfile(profileData);
      toast.success('Profile updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update profile.');
    }
  },

  // Verify email
  verifyEmail: async (verificationData) => {
    try {
      const response = await authAPI.verifyEmail(verificationData);
      toast.success('Email verified successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Email verification failed.');
    }
  },

  // Forgot password
  forgotPassword: async (email) => {
    try {
      const response = await authAPI.forgotPassword(email);
      toast.success('Password reset email sent!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to send password reset email.');
    }
  },

  // Reset password
  resetPassword: async (resetData) => {
    try {
      const response = await authAPI.resetPassword(resetData);
      toast.success('Password reset successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Password reset failed.');
    }
  },

  // Get wallet information
  getWallet: async () => {
    try {
      const response = await authAPI.getWallet();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load wallet.');
    }
  },

  // Get coin packages
  getCoinPackages: async () => {
    try {
      const response = await authAPI.getCoinPackages();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load coin packages.');
    }
  },

  // Send gift
  sendGift: async (giftData) => {
    try {
      const response = await authAPI.sendGift(giftData);
      toast.success('Gift sent successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to send gift.');
    }
  },

  // Get user settings
  getSettings: async () => {
    try {
      const response = await authAPI.getSettings();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load settings.');
    }
  },

  // Update user settings
  updateSettings: async (settingsData) => {
    try {
      const response = await authAPI.updateSettings(settingsData);
      toast.success('Settings updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update settings.');
    }
  },

  // Update message price
  updateMessagePrice: async (messagePrice) => {
    try {
      const response = await authAPI.updateMessagePrice(messagePrice);
      toast.success('Message price updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update message price.');
    }
  },

  // Get location data
  getCountries: async () => {
    try {
      const response = await authAPI.getCountries();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load countries.');
    }
  },

  getRegions: async () => {
    try {
      const response = await authAPI.getRegions();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load regions.');
    }
  },

  getCities: async () => {
    try {
      const response = await authAPI.getCities();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load cities.');
    }
  },
};

// Social Integration
export const socialIntegration = {
  // Get posts with pagination
  getPosts: async (page = 1, filters = {}) => {
    try {
      const params = { page, ...filters };
      const response = await socialAPI.getPosts(params);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load posts.');
    }
  },

  // Create post
  createPost: async (postData) => {
    try {
      const response = await socialAPI.createPost(postData);
      toast.success('Post created successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to create post.');
    }
  },

  // Get post details
  getPostDetails: async (postId) => {
    try {
      const response = await socialAPI.getPostDetails(postId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load post details.');
    }
  },

  // Comment on post
  commentPost: async (postId, comment) => {
    try {
      const response = await socialAPI.commentPost(postId, comment);
      toast.success('Comment added successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to add comment.');
    }
  },

  // React to post
  reactToPost: async (postId, reaction) => {
    try {
      const response = await socialAPI.reactToPost(postId, reaction);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to react to post.');
    }
  },

  // Pay for post
  payForPost: async (postId, amount) => {
    try {
      const response = await socialAPI.payForPost(postId, amount);
      toast.success('Payment successful!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Payment failed.');
    }
  },

  // Get stories
  getStories: async () => {
    try {
      const response = await socialAPI.getStories();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load stories.');
    }
  },

  // Create story
  createStory: async (storyData) => {
    try {
      const response = await socialAPI.createStory(storyData);
      toast.success('Story created successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to create story.');
    }
  },

  // Get user stories
  getUserStories: async () => {
    try {
      const response = await socialAPI.getUserStories();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load user stories.');
    }
  },

  // Search posts
  searchPosts: async (query) => {
    try {
      const response = await socialAPI.searchPosts(query);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Search failed.');
    }
  },
};

// Chat Integration
export const chatIntegration = {
  // Get groups
  getGroups: async () => {
    try {
      const response = await chatAPI.getGroups();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load groups.');
    }
  },

  // Create group
  createGroup: async (groupData) => {
    try {
      const response = await chatAPI.createGroup(groupData);
      toast.success('Group created successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to create group.');
    }
  },

  // Get group details
  getGroupDetails: async (groupId) => {
    try {
      const response = await chatAPI.getGroupDetails(groupId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load group details.');
    }
  },

  // Get messages
  getMessages: async (groupId, page = 1) => {
    try {
      const response = await chatAPI.getMessages(groupId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load messages.');
    }
  },

  // Get direct messages
  getDirectMessages: async (userId, page = 1) => {
    try {
      const response = await chatAPI.getDirectMessages(userId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load direct messages.');
    }
  },

  // Send message
  sendMessage: async (groupId, message) => {
    try {
      const response = await chatAPI.sendMessage(groupId, message);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to send message.');
    }
  },

  // Send direct message
  sendDirectMessage: async (recipientId, message) => {
    try {
      const response = await chatAPI.sendDirectMessage(recipientId, message);
      return handleResponse(response);
    } catch (error) {
      // Check if it's a paid message error
      if (error.response?.data?.message?.includes('Insufficient coins')) {
        const coinsNeeded = error.response.data.message.match(/(\d+)/)?.[1] || 'unknown';
        throw new Error(`Insufficient coins. You need ${coinsNeeded} coins to send a message to this user.`);
      }
      return handleError(error, 'Failed to send direct message.');
    }
  },

  // Check if user can send message (wallet balance check)
  checkMessageEligibility: async (recipientId) => {
    try {
      // Get recipient's message price using the correct API endpoint
      const recipientResponse = await socialAPI.getUserById(recipientId);
      const recipient = handleResponse(recipientResponse);
      
      if (recipient.message_price > 0) {
        // Get sender's wallet balance using the same logic as home page
        const walletResponse = await authAPI.getWallet();
        const walletData = walletResponse.data || walletResponse;
        const wallet = walletData.data || walletData;
        const balance = wallet?.balance || 0;
        
        return {
          canSend: balance >= recipient.message_price,
          requiredCoins: recipient.message_price,
          currentBalance: balance,
          recipient: recipient
        };
      }
      
      return {
        canSend: true,
        requiredCoins: 0,
        currentBalance: 0,
        recipient: recipient
      };
    } catch (error) {
      console.error('Error checking message eligibility:', error);
      return {
        canSend: false,
        requiredCoins: 0,
        currentBalance: 0,
        error: error.message
      };
    }
  },

  // Purchase coins for messaging
  purchaseCoinsForMessage: async (amount) => {
    try {
      // First get available coin packages
      const packages = await authIntegration.getCoinPackages();
      
      // Find a suitable package that covers the required amount
      const suitablePackage = packages.find(pkg => pkg.coins_amount >= amount);
      
      if (!suitablePackage) {
        throw new Error('No suitable coin package found');
      }
      
      // Use the payments integration to purchase coins
      const purchaseData = {
        package_id: suitablePackage.id,
        coins_amount: suitablePackage.coins_amount,
        usd_amount: suitablePackage.price_usd
      };
      
      const response = await paymentsIntegration.purchaseCoins(purchaseData);
      toast.success(`Successfully purchased ${suitablePackage.coins_amount} coins!`);
      return response;
    } catch (error) {
      return handleError(error, 'Failed to purchase coins.');
    }
  },

  // Get chat users
  getChatUsers: async () => {
    try {
      const response = await chatAPI.getChatUsers();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load chat users.');
    }
  },

  // Get online users
  getOnlineUsers: async () => {
    try {
      const response = await chatAPI.getOnlineUsers();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load online users.');
    }
  },

  // Update user activity
  updateActivity: async () => {
    try {
      const response = await chatAPI.updateActivity();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update activity.');
    }
  },

  // Join group
  joinGroup: async (groupId) => {
    try {
      const response = await chatAPI.joinGroup(groupId);
      toast.success('Joined group successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to join group.');
    }
  },

  // Leave group
  leaveGroup: async (groupId) => {
    try {
      const response = await chatAPI.leaveGroup(groupId);
      toast.success('Left group successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to leave group.');
    }
  },

  // Create video call
  createVideoCall: async (groupId) => {
    try {
      const response = await chatAPI.createVideoCall(groupId);
      toast.success('Video call created!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to create video call.');
    }
  },

  // Mute user
  muteUser: async (userId) => {
    try {
      const response = await chatAPI.muteUser(userId);
      toast.success('User muted successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to mute user.');
    }
  },

  // Unmute user
  unmuteUser: async (userId) => {
    try {
      const response = await chatAPI.unmuteUser(userId);
      toast.success('User unmuted successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to unmute user.');
    }
  },

  // Get muted users
  getMutedUsers: async () => {
    try {
      const response = await chatAPI.getMutedUsers();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load muted users.');
    }
  },
};

// Live Streaming Integration
export const streamingIntegration = {
  // Get streams
  getStreams: async (filters = {}) => {
    try {
      const response = await streamingAPI.getStreams();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load streams.');
    }
  },

  // Create stream
  createStream: async (streamData) => {
    try {
      const response = await streamingAPI.createStream(streamData);
      toast.success('Stream created successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to create stream.');
    }
  },

  // Get stream details
  getStreamDetails: async (streamId) => {
    try {
      const response = await streamingAPI.getStreamDetails(streamId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load stream details.');
    }
  },

  // Start watching stream
  startWatching: async (streamId) => {
    try {
      const response = await streamingAPI.startWatching(streamId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to start watching stream.');
    }
  },

  // Stop watching stream
  stopWatching: async (streamId) => {
    try {
      const response = await streamingAPI.stopWatching(streamId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to stop watching stream.');
    }
  },

  // Send stream message
  sendStreamMessage: async (streamId, message) => {
    try {
      const response = await streamingAPI.sendStreamMessage(streamId, message);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to send message.');
    }
  },

  // Send stream gift
  sendStreamGift: async (streamId, giftData) => {
    try {
      const response = await streamingAPI.sendStreamGift(streamId, giftData);
      toast.success('Gift sent successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to send gift.');
    }
  },

  // Follow streamer
  followStreamer: async (streamerId) => {
    try {
      const response = await streamingAPI.followStreamer(streamerId);
      toast.success('Followed streamer successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to follow streamer.');
    }
  },

  // Get streamer dashboard
  getStreamerDashboard: async () => {
    try {
      const response = await streamingAPI.getStreamerDashboard();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load dashboard.');
    }
  },

  // Search streams
  searchStreams: async (query) => {
    try {
      const response = await streamingAPI.searchStreams(query);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Search failed.');
    }
  },
};

// Payments Integration
export const paymentsIntegration = {
  // Get payment methods
  getPaymentMethods: async () => {
    try {
      const response = await paymentsAPI.getPaymentMethods();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load payment methods.');
    }
  },

  // Create payment method
  createPaymentMethod: async (methodData) => {
    try {
      const response = await paymentsAPI.createPaymentMethod(methodData);
      toast.success('Payment method added successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to add payment method.');
    }
  },

  // Purchase coins
  purchaseCoins: async (purchaseData) => {
    try {
      const response = await paymentsAPI.purchaseCoins(purchaseData);
      toast.success('Coins purchased successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Coin purchase failed.');
    }
  },

  // Get subscription plans
  getSubscriptionPlans: async () => {
    try {
      const response = await paymentsAPI.getSubscriptionPlans();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load subscription plans.');
    }
  },

  // Create subscription
  createSubscription: async (subscriptionData) => {
    try {
      const response = await paymentsAPI.createSubscription(subscriptionData);
      toast.success('Subscription created successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to create subscription.');
    }
  },

  // Get transaction history
  getTransactionHistory: async () => {
    try {
      const response = await paymentsAPI.getTransactionHistory();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load transaction history.');
    }
  },

  // Request refund
  requestRefund: async (refundData) => {
    try {
      const response = await paymentsAPI.requestRefund(refundData);
      toast.success('Refund request submitted successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to submit refund request.');
    }
  },
};

// Notifications Integration
export const notificationsIntegration = {
  // Get notifications
  getNotifications: async (page = 1) => {
    try {
      const response = await notificationsAPI.getNotifications();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load notifications.');
    }
  },

  // Mark notifications as read
  markNotificationsRead: async (notificationIds) => {
    try {
      const response = await notificationsAPI.markNotificationsRead(notificationIds);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to mark notifications as read.');
    }
  },

  // Delete notification
  deleteNotification: async (notificationId) => {
    try {
      const response = await notificationsAPI.deleteNotification(notificationId);
      toast.success('Notification deleted successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to delete notification.');
    }
  },

  // Get unread count
  getUnreadCount: async () => {
    try {
      const response = await notificationsAPI.getUnreadCount();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to get unread count.');
    }
  },

  // Get notification preferences
  getPreferences: async () => {
    try {
      const response = await notificationsAPI.getPreferences();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load notification preferences.');
    }
  },

  // Update notification preferences
  updatePreferences: async (preferences) => {
    try {
      const response = await notificationsAPI.updatePreferences(preferences);
      toast.success('Notification preferences updated!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update notification preferences.');
    }
  },
};

// Store Integration
export const storeIntegration = {
  // Get products (paginated)
  getProducts: async (filters = {}) => {
    try {
      const response = await storeAPI.getProducts(filters);
      const data = handleResponse(response);
      return Array.isArray(data?.products) ? data.products : [];
    } catch (error) {
      return handleError(error, 'Failed to load products.');
    }
  },

  // Get product details
  getProductDetails: async (productId) => {
    try {
      const response = await storeAPI.getProductDetails(productId);
      const data = handleResponse(response);
      return data || {};
    } catch (error) {
      return handleError(error, 'Failed to load product details.');
    }
  },

  // Create product (seller)
  createProduct: async (productData) => {
    try {
      const response = await storeAPI.createProduct(productData);
      toast.success('Product created successfully!');
      const data = handleResponse(response);
      return data || {};
    } catch (error) {
      return handleError(error, 'Failed to create product.');
    }
  },

  // Update product (seller)
  updateProduct: async (productId, productData) => {
    try {
      const response = await storeAPI.updateProduct(productId, productData);
      toast.success('Product updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update product.');
    }
  },

  // Delete product (seller)
  deleteProduct: async (productId) => {
    try {
      const response = await storeAPI.deleteProduct(productId);
      toast.success('Product deleted successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to delete product.');
    }
  },

  // Get seller products
  getSellerProducts: async () => {
    try {
      const response = await storeAPI.getSellerProducts();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load seller products.');
    }
  },

  // Create order
  createOrder: async (orderData) => {
    try {
      const response = await storeAPI.createOrder(orderData);
      toast.success('Order created successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to create order.');
    }
  },

  // Get orders
  getOrders: async () => {
    try {
      const response = await storeAPI.getOrders();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load orders.');
    }
  },

  // Get seller orders
  getSellerOrders: async () => {
    try {
      const response = await storeAPI.getSellerOrders();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load seller orders.');
    }
  },

  // Search products
  searchProducts: async (query) => {
    try {
      const response = await storeAPI.searchProducts(query);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Search failed.');
    }
  },

  // Get categories (list)
  getCategories: async () => {
    try {
      const response = await storeAPI.getCategories();
      const data = handleResponse(response);
      return Array.isArray(data) ? data : [];
    } catch (error) {
      return handleError(error, 'Failed to load categories.');
    }
  },

  // Get order details
  getOrderDetails: async (orderId) => {
    try {
      const response = await storeAPI.getOrderDetails(orderId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load order details.');
    }
  },

  // Update order status (seller)
  updateOrderStatus: async (orderId, statusData) => {
    try {
      const response = await storeAPI.updateOrderStatus(orderId, statusData);
      toast.success('Order status updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update order status.');
    }
  },

  // Get product reviews
  getProductReviews: async (productId) => {
    try {
      const response = await storeAPI.getProductReviews(productId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load product reviews.');
    }
  },

  // Create product review
  createProductReview: async (productId, reviewData) => {
    try {
      const response = await storeAPI.createReview(productId, reviewData);
      toast.success('Review submitted successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to submit review.');
    }
  },

  // Get inventory
  getInventory: async () => {
    try {
      const response = await storeAPI.getInventory();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load inventory.');
    }
  },

  // Update inventory
  updateInventory: async (inventoryId, inventoryData) => {
    try {
      const response = await storeAPI.updateInventory(inventoryId, inventoryData);
      toast.success('Inventory updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update inventory.');
    }
  },

  // Get store analytics
  getStoreAnalytics: async () => {
    try {
      const response = await storeAPI.getStoreAnalytics();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load store analytics.');
    }
  },

  // Get store settings
  getStoreSettings: async () => {
    try {
      const response = await storeAPI.getStoreSettings();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load store settings.');
    }
  },

  // Update store settings
  updateStoreSettings: async (settings) => {
    try {
      const response = await storeAPI.updateStoreSettings(settings);
      toast.success('Store settings updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update store settings.');
    }
  },
};

// User Management Integration
export const userIntegration = {
  // Search users
  searchUsers: async (query) => {
    try {
      const response = await userAPI.searchUsers(query);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'User search failed.');
    }
  },

  // Get user recommendations
  getRecommendations: async () => {
    try {
      const response = await userAPI.getRecommendations();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load recommendations.');
    }
  },

  // Follow user
  followUser: async (userId) => {
    try {
      const response = await userAPI.followUser(userId);
      toast.success('User followed successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to follow user.');
    }
  },

  // Unfollow user
  unfollowUser: async (userId) => {
    try {
      const response = await userAPI.unfollowUser(userId);
      toast.success('User unfollowed successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to unfollow user.');
    }
  },

  // Get followers
  getFollowers: async (userId) => {
    try {
      const response = await userAPI.getFollowers(userId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load followers.');
    }
  },

  // Get following
  getFollowing: async (userId) => {
    try {
      const response = await userAPI.getFollowing(userId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load following.');
    }
  },

  // Get user profile
  getUserProfile: async (userId) => {
    try {
      const response = await userAPI.getUserProfile(userId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load user profile.');
    }
  },

  // Get user posts
  getUserPosts: async (userId) => {
    try {
      const response = await userAPI.getUserPosts(userId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load user posts.');
    }
  },

  // Get user stories
  getUserStories: async (userId) => {
    try {
      const response = await userAPI.getUserStories(userId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load user stories.');
    }
  },
};