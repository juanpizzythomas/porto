# Product Upload and Approval Workflow Guide

## Overview

This guide documents the complete product upload and approval workflow for the Rouge Secret platform. The system allows users to upload products from the frontend, which then appear on the admin dashboard for approval before being listed on the marketplace.

## 🔄 Complete Workflow

### 1. User Product Upload (Frontend)
**Location**: `Frontend/Rouge-Secret-Frontend-main/src/pages/Storefront/AddProduct.jsx`

**Process**:
1. User navigates to the Add Product page
2. Fills out the product form with:
   - Title (required)
   - Description (required)
   - Short description
   - Price (required)
   - Stock quantity (required)
   - Category and subcategory
   - Tags
   - Product images (multiple upload)
   - Digital product flag
3. Form validation ensures all required fields are completed
4. Product is submitted via API to backend
5. Product is created with `is_approved=False` status
6. User receives success confirmation

**API Endpoint**: `POST /storefront/seller/products/create/`

### 2. Admin Dashboard Review (Admin Panel)
**Location**: `Admin New/Rouge-Secret-Admin/rouge_secret_admin/src/pages/Store/ProductApproval.jsx`

**Features**:
- **Filter Options**: Pending, Approved, Rejected, All Products
- **Bulk Actions**: Select multiple products for bulk approve/reject
- **Product Details**: View complete product information
- **Approval Actions**: Approve with notes or reject with reason
- **Real-time Updates**: Dashboard updates immediately after actions

**Process**:
1. Admin logs into admin dashboard
2. Navigates to Product Approval section
3. Views pending products (default filter)
4. Can select individual or multiple products
5. Reviews product details, images, and seller information
6. Makes approval decision:
   - **Approve**: Product becomes live on marketplace
   - **Reject**: Product remains hidden with rejection reason

**API Endpoints**:
- `GET /storefront/products/approval/` - Get pending products
- `POST /storefront/products/{id}/approve/` - Approve product
- `POST /storefront/products/{id}/reject/` - Reject product

### 3. Marketplace Display (Public Website)
**Location**: `Frontend/Rouge-Secret-Frontend-main/src/pages/Storefront/Marketplace.jsx`

**Process**:
1. Only approved products (`is_approved=True`) are displayed
2. Products are shown in grid layout with filtering options
3. Users can browse, search, and purchase approved products
4. Product details include images, pricing, seller info, and reviews

**API Endpoint**: `GET /storefront/products/?is_approved=true`

### 4. Notification System
**Location**: `Frontend/Rouge-Secret-Frontend-main/src/components/ProductNotifications.jsx`

**Features**:
- Automatic notifications when products are approved/rejected
- Visual indicators for notification type (✅ approved, ❌ rejected)
- Mark as read functionality
- Dismissible notifications

## 🛠 Technical Implementation

### Backend (Django)

**Models** (`django_store_front/models.py`):
```python
class Product(models.Model):
    # Basic fields
    title = models.CharField(max_length=255)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Approval system
    is_approved = models.BooleanField(default=False)
    approved_by = models.ForeignKey(User, ...)
    approved_at = models.DateTimeField(...)
    rejection_reason = models.TextField(blank=True)
    
    # Seller relationship
    seller = models.ForeignKey(User, ...)
```

**Key Views**:
- `ProductCreateView` - Handle product creation
- `AdminProductApprovalView` - List products for approval
- `approve_product()` - Approve product function
- `reject_product()` - Reject product function

### Frontend (React)

**Key Components**:
- `AddProduct.jsx` - Product upload form
- `Marketplace.jsx` - Display approved products
- `ProductNotifications.jsx` - Show approval/rejection notifications

**Admin Dashboard**:
- `ProductApproval.jsx` - Admin approval interface
- Bulk selection and actions
- Real-time filtering and updates

## 📋 User Guide

### For Sellers (Product Upload)

1. **Navigate to Add Product**
   - Go to Storefront → Add Products

2. **Fill Product Information**
   - Enter product title (required)
   - Write detailed description (required)
   - Set price (required)
   - Add stock quantity (required)
   - Select category and subcategory
   - Add relevant tags
   - Upload product images (first image becomes main image)

3. **Submit for Review**
   - Click "Create Product"
   - Product will be submitted for admin review
   - You'll receive a success message
   - Product status: "Pending Approval"

4. **Wait for Approval**
   - Admin will review your product
   - You'll receive a notification when approved/rejected
   - Approved products appear on marketplace automatically

### For Administrators (Product Approval)

1. **Access Admin Dashboard**
   - Log into admin panel
   - Navigate to Product Approval section

2. **Review Pending Products**
   - Default view shows pending products
   - Use filters to view approved/rejected products
   - Click on products to view full details

3. **Bulk Actions** (New Feature)
   - Select multiple products using checkboxes
   - Use "Select All" for all products on page
   - Bulk approve or reject selected products

4. **Individual Product Actions**
   - Click "View Details" to see complete product info
   - Click "Approve" to approve with optional notes
   - Click "Reject" to reject with required reason

5. **Approval Process**
   - Approved products immediately appear on marketplace
   - Rejected products remain hidden
   - Sellers receive automatic notifications
   - All actions are logged in approval history

## 🔧 Configuration

### Required Settings

1. **Backend URLs** (`django_store_front/urls.py`):
   - Product creation: `/seller/products/create/`
   - Admin approval: `/admin/products/approval/`
   - Approve/reject: `/products/{id}/approve/` and `/products/{id}/reject/`

2. **Frontend API Configuration** (`utils/api.js`):
   - Ensure API endpoints match backend URLs
   - Configure authentication headers
   - Set up notification endpoints

3. **Database Migrations**:
   - Run migrations to create product approval fields
   - Ensure ProductApprovalHistory model is created

## 🚀 Recent Enhancements

1. **Enhanced Product Upload Form**
   - Better form validation
   - Improved error handling
   - Success message display

2. **Advanced Admin Dashboard**
   - Bulk selection and actions
   - Select all functionality
   - Enhanced product details view
   - Real-time filtering

3. **Notification System**
   - Automatic notifications for approval/rejection
   - Visual notification indicators
   - Mark as read functionality

4. **Improved API Integration**
   - Fixed endpoint mismatches
   - Enhanced error handling
   - Better image upload handling

## 📊 System Status

✅ **Fully Implemented Features**:
- User product upload with validation
- Admin approval dashboard with bulk actions
- Marketplace display of approved products
- Notification system for approval/rejection
- Complete API integration
- Approval history tracking

🔄 **Workflow Status**: **COMPLETE AND FUNCTIONAL**

The entire product upload and approval workflow is now fully implemented and ready for use!
