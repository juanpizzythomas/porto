import axios from 'axios';

// Base URLs
export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000/api';
export const ADMIN_API_URL = `${API_BASE_URL}/admin`;

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for adding auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Admin Authentication API
export const adminAuthAPI = {
  // Admin login
  login: (credentials) => api.post(`${ADMIN_API_URL}/auth/login`, credentials),
  
  // Get admin profile
  getAdminProfile: () => api.get(`${ADMIN_API_URL}/auth/profile`),
  
  // Update admin profile
  updateAdminProfile: (profileData) => api.put(`${ADMIN_API_URL}/auth/profile`, profileData),
  
  // Change password
  changePassword: (passwordData) => api.post(`${ADMIN_API_URL}/auth/change-password`, passwordData),
};

// User Management API
export const userManagementAPI = {
  // Get all users
  getAllUsers: (page = 1, limit = 10) => api.get(`${ADMIN_API_URL}/users?page=${page}&limit=${limit}`),
  
  // Get user by ID
  getUserById: (userId) => api.get(`${ADMIN_API_URL}/users/${userId}`),
  
  // Update user
  updateUser: (userId, userData) => api.put(`${ADMIN_API_URL}/users/${userId}`, userData),
  
  // Delete user
  deleteUser: (userId) => api.delete(`${ADMIN_API_URL}/users/${userId}`),
  
  // Ban user
  banUser: (userId) => api.post(`${ADMIN_API_URL}/users/${userId}/ban`),
  
  // Unban user
  unbanUser: (userId) => api.post(`${ADMIN_API_URL}/users/${userId}/unban`),
};

// Reports API
export const reportsAPI = {
  // Get dashboard stats
  getDashboardStats: () => api.get(`${ADMIN_API_URL}/reports/dashboard`),
  
  // Get user growth report
  getUserGrowthReport: (period = 'month') => api.get(`${ADMIN_API_URL}/reports/user-growth?period=${period}`),
  
  // Get revenue breakdown
  getRevenueBreakdown: (period = 'month') => api.get(`${ADMIN_API_URL}/reports/revenue?period=${period}`),
  
  // Get content reports
  getContentReports: (page = 1, limit = 10) => api.get(`${ADMIN_API_URL}/reports/content?page=${page}&limit=${limit}`),
};

// Earnings API
export const earningsAPI = {
  // Get earnings overview
  getEarningsOverview: () => api.get(`${ADMIN_API_URL}/earnings/overview`),
  
  // Get earnings history
  getEarningsHistory: (period = 'month') => api.get(`${ADMIN_API_URL}/earnings/history?period=${period}`),
  
  // Get user earnings
  getUserEarnings: (userId) => api.get(`${ADMIN_API_URL}/earnings/users/${userId}`),
  
  // Update payout status
  updatePayoutStatus: (payoutId, status) => api.put(`${ADMIN_API_URL}/earnings/payouts/${payoutId}`, { status }),
};

// Content Management API
export const contentManagementAPI = {
  // Get all content
  getAllContent: (type, page = 1, limit = 10) => api.get(`${ADMIN_API_URL}/content?type=${type}&page=${page}&limit=${limit}`),
  
  // Get content by ID
  getContentById: (contentId) => api.get(`${ADMIN_API_URL}/content/${contentId}`),
  
  // Delete content
  deleteContent: (contentId) => api.delete(`${ADMIN_API_URL}/content/${contentId}`),
  
  // Flag content
  flagContent: (contentId, reason) => api.post(`${ADMIN_API_URL}/content/${contentId}/flag`, { reason }),
  
  // Unflag content
  unflagContent: (contentId) => api.post(`${ADMIN_API_URL}/content/${contentId}/unflag`),
};

// Store Management API
export const storeAPI = {
  // Get pending products for approval
  getPendingProducts: (page = 1, limit = 10) => api.get(`${API_BASE_URL}/storefront/admin/products/approval/`, { params: { page, limit } }),
  
  // Approve or reject product
  approveProduct: (id, approvalData) => api.put(`${API_BASE_URL}/storefront/admin/products/${id}/approval-action/`, approvalData),
};

// API endpoints for product management
export const API_ENDPOINTS = {
  // Product endpoints
  PRODUCTS: `${API_BASE_URL}/storefront/products/`,
  PRODUCT_APPROVAL: `${API_BASE_URL}/storefront/admin/products/approval/`,
  PRODUCT_DETAIL: (id) => `${API_BASE_URL}/storefront/products/${id}/`,
  PRODUCT_APPROVE: (id) => `${API_BASE_URL}/storefront/products/${id}/approve/`,
  PRODUCT_REJECT: (id) => `${API_BASE_URL}/storefront/products/${id}/reject/`,
  
  // User endpoints
  USERS: `${API_BASE_URL}/auth/users/`,
  USER_DETAIL: (id) => `${API_BASE_URL}/auth/users/${id}/`,
  
  // Analytics endpoints
  ANALYTICS: `${API_BASE_URL}/store/analytics/`,
  SALES_REPORT: `${API_BASE_URL}/store/sales-report/`,
  
  // Authentication
  LOGIN: `${API_BASE_URL}/auth/login/`,
  LOGOUT: `${API_BASE_URL}/auth/logout/`,
  REFRESH_TOKEN: `${API_BASE_URL}/auth/token/refresh/`,
};

// API request helper
export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem('admin_token');
  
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
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
};

// Product API functions
export const productAPI = {
  // Get all products with approval status
  getProducts: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiRequest(`${API_ENDPOINTS.PRODUCTS}?${queryString}`);
  },
  
  // Get pending products for approval
  getPendingProducts: () => {
    return apiRequest(`${API_ENDPOINTS.PRODUCT_APPROVAL}`);
  },
  
  // Approve a product
  approveProduct: (productId, approvalData = {}) => {
    return apiRequest(API_ENDPOINTS.PRODUCT_APPROVE(productId), {
      method: 'POST',
      body: JSON.stringify(approvalData),
    });
  },
  
  // Reject a product
  rejectProduct: (productId, rejectionData = {}) => {
    return apiRequest(API_ENDPOINTS.PRODUCT_REJECT(productId), {
      method: 'POST',
      body: JSON.stringify(rejectionData),
    });
  },
  
  // Get product details
  getProductDetails: (productId) => {
    return apiRequest(API_ENDPOINTS.PRODUCT_DETAIL(productId));
  },
  
  // Update product
  updateProduct: (productId, data) => {
    return apiRequest(API_ENDPOINTS.PRODUCT_DETAIL(productId), {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  // Delete product
  deleteProduct: (productId) => {
    return apiRequest(API_ENDPOINTS.PRODUCT_DETAIL(productId), {
      method: 'DELETE',
    });
  },
};

// User API functions
export const userAPI = {
  getUsers: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiRequest(`${API_ENDPOINTS.USERS}?${queryString}`);
  },
  
  getUserDetails: (userId) => {
    return apiRequest(API_ENDPOINTS.USER_DETAIL(userId));
  },
  
  updateUser: (userId, data) => {
    return apiRequest(API_ENDPOINTS.USER_DETAIL(userId), {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// Analytics API functions
export const analyticsAPI = {
  getAnalytics: () => {
    return apiRequest(API_ENDPOINTS.ANALYTICS);
  },
  
  getSalesReport: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiRequest(`${API_ENDPOINTS.SALES_REPORT}?${queryString}`);
  },
};

export default {
  API_ENDPOINTS,
  apiRequest,
  productAPI,
  userAPI,
  analyticsAPI,
};