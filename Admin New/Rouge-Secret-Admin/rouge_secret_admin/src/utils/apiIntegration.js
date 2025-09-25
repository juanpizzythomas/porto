import {
  adminAuthAPI,
  userManagementAPI,
  reportsAPI,
  earningsAPI,
  contentManagementAPI,
  storeAPI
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

// Admin Authentication Integration
export const adminAuthIntegration = {
  // Login with proper error handling
  login: async (credentials) => {
    try {
      const response = await adminAuthAPI.login(credentials);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Login failed. Please check your credentials.');
    }
  },

  // Get admin profile
  getAdminProfile: async () => {
    try {
      const response = await adminAuthAPI.getAdminProfile();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load admin profile.');
    }
  },

  // Update admin profile
  updateAdminProfile: async (profileData) => {
    try {
      const response = await adminAuthAPI.updateAdminProfile(profileData);
      toast.success('Profile updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update profile.');
    }
  },

  // Change password
  changePassword: async (passwordData) => {
    try {
      const response = await adminAuthAPI.changePassword(passwordData);
      toast.success('Password changed successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to change password.');
    }
  },
};

// User Management Integration
export const userManagementIntegration = {
  // Get all users
  getAllUsers: async (page = 1, limit = 10) => {
    try {
      const response = await userManagementAPI.getAllUsers(page, limit);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load users.');
    }
  },

  // Get user by ID
  getUserById: async (userId) => {
    try {
      const response = await userManagementAPI.getUserById(userId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load user details.');
    }
  },

  // Update user
  updateUser: async (userId, userData) => {
    try {
      const response = await userManagementAPI.updateUser(userId, userData);
      toast.success('User updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update user.');
    }
  },

  // Delete user
  deleteUser: async (userId) => {
    try {
      const response = await userManagementAPI.deleteUser(userId);
      toast.success('User deleted successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to delete user.');
    }
  },

  // Ban user
  banUser: async (userId) => {
    try {
      const response = await userManagementAPI.banUser(userId);
      toast.success('User banned successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to ban user.');
    }
  },

  // Unban user
  unbanUser: async (userId) => {
    try {
      const response = await userManagementAPI.unbanUser(userId);
      toast.success('User unbanned successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to unban user.');
    }
  },
};

// Reports Integration
export const reportsIntegration = {
  // Get dashboard stats
  getDashboardStats: async () => {
    try {
      const response = await reportsAPI.getDashboardStats();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load dashboard statistics.');
    }
  },

  // Get user growth report
  getUserGrowthReport: async (period = 'month') => {
    try {
      const response = await reportsAPI.getUserGrowthReport(period);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load user growth report.');
    }
  },

  // Get revenue breakdown
  getRevenueBreakdown: async (period = 'month') => {
    try {
      const response = await reportsAPI.getRevenueBreakdown(period);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load revenue breakdown.');
    }
  },

  // Get content reports
  getContentReports: async (page = 1, limit = 10) => {
    try {
      const response = await reportsAPI.getContentReports(page, limit);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load content reports.');
    }
  },
};

// Earnings Integration
export const earningsIntegration = {
  // Get earnings overview
  getEarningsOverview: async () => {
    try {
      const response = await earningsAPI.getEarningsOverview();
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load earnings overview.');
    }
  },

  // Get earnings history
  getEarningsHistory: async (period = 'month') => {
    try {
      const response = await earningsAPI.getEarningsHistory(period);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load earnings history.');
    }
  },

  // Get user earnings
  getUserEarnings: async (userId) => {
    try {
      const response = await earningsAPI.getUserEarnings(userId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load user earnings.');
    }
  },

  // Update payout status
  updatePayoutStatus: async (payoutId, status) => {
    try {
      const response = await earningsAPI.updatePayoutStatus(payoutId, status);
      toast.success('Payout status updated successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to update payout status.');
    }
  },
};

// Content Management Integration
export const contentManagementIntegration = {
  // Get all content
  getAllContent: async (type, page = 1, limit = 10) => {
    try {
      const response = await contentManagementAPI.getAllContent(type, page, limit);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load content.');
    }
  },

  // Get content by ID
  getContentById: async (contentId) => {
    try {
      const response = await contentManagementAPI.getContentById(contentId);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load content details.');
    }
  },

  // Delete content
  deleteContent: async (contentId) => {
    try {
      const response = await contentManagementAPI.deleteContent(contentId);
      toast.success('Content deleted successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to delete content.');
    }
  },

  // Flag content
  flagContent: async (contentId, reason) => {
    try {
      const response = await contentManagementAPI.flagContent(contentId, reason);
      toast.success('Content flagged successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to flag content.');
    }
  },

  // Unflag content
  unflagContent: async (contentId) => {
    try {
      const response = await contentManagementAPI.unflagContent(contentId);
      toast.success('Content unflagged successfully!');
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to unflag content.');
    }
  },
};

// Store Management Integration
export const storeIntegration = {
  // Get pending products for approval
  getPendingProducts: async (page = 1, limit = 10) => {
    try {
      const response = await storeAPI.getPendingProducts(page, limit);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to load pending products.');
    }
  },
  
  // Approve or reject product
  approveProduct: async (id, approvalData) => {
    try {
      const response = await storeAPI.approveProduct(id, approvalData);
      const action = approvalData.action === 'approve' ? 'approved' : 'rejected';
      toast.success(`Product ${action} successfully!`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error, 'Failed to process product approval.');
    }
  },
};