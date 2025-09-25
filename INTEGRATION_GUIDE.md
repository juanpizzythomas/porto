# Rouge Secret - Frontend, Backend & Admin Integration Guide

## Overview

This guide explains how the Frontend, Backend, and Admin panels are integrated to create a complete product management system with approval workflow.

## System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │   Admin Panel   │
│   (React)       │◄──►│   (Django)      │◄──►│   (React)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Key Features

### 1. Product Approval Workflow
- Users upload products through the frontend
- Products are stored with `is_approved = false` by default
- Admin panel shows pending products for approval
- Admin can approve/reject products with notes
- Approved products appear in the marketplace
- Users receive notifications about product status

### 2. Real-time Notifications
- Toast notifications for immediate feedback
- Notification bell with unread count
- Persistent notification history
- Different notification types (success, error, info)

### 3. Marketplace Integration
- Only approved products are displayed
- Advanced filtering and search capabilities
- Product categories and subcategories
- Seller information and ratings

## Setup Instructions

### Backend Setup

1. **Navigate to Backend Directory**
   ```bash
   cd Backend/Rouge-Secret-Backend-main/Rough_Secret_Web_App
   ```

2. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Run Migrations**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

4. **Create Superuser (Admin)**
   ```bash
   python manage.py createsuperuser
   ```

5. **Start Backend Server**
   ```bash
   python manage.py runserver
   ```

### Frontend Setup

1. **Navigate to Frontend Directory**
   ```bash
   cd Frontend/Rouge-Secret-Frontend-main
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Set Environment Variables**
   Create `.env` file:
   ```
   REACT_APP_API_BASE_URL=http://localhost:8000/api
   ```

4. **Start Frontend Server**
   ```bash
   npm start
   ```

### Admin Panel Setup

1. **Navigate to Admin Directory**
   ```bash
   cd "Admin New/Rouge-Secret-Admin/rouge_secret_admin"
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Set Environment Variables**
   Create `.env` file:
   ```
   REACT_APP_API_BASE_URL=http://localhost:8000/api
   ```

4. **Start Admin Server**
   ```bash
   npm start
   ```

## API Endpoints

### Product Management

#### Frontend → Backend
- `POST /api/store/products/create/` - Create new product
- `GET /api/store/products/` - Get all products (with filters)
- `GET /api/store/products/{id}/` - Get product details
- `PUT /api/store/products/{id}/update/` - Update product
- `DELETE /api/store/products/{id}/delete/` - Delete product

#### Admin → Backend
- `GET /api/store/products/approval/` - Get pending products
- `POST /api/store/products/{id}/approve/` - Approve product
- `POST /api/store/products/{id}/reject/` - Reject product
- `GET /api/store/products/{id}/approval-history/` - Get approval history
- `GET /api/store/products/approval-analytics/` - Get approval analytics

### Authentication
- `POST /api/auth/login/` - User login
- `POST /api/auth/register/` - User registration
- `POST /api/auth/logout/` - User logout
- `GET /api/auth/profile/` - Get user profile

## Database Models

### Product Model
```python
class Product(models.Model):
    seller = models.ForeignKey(UserModel, on_delete=models.CASCADE)
    title = models.CharField(max_length=255)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    is_approved = models.BooleanField(default=False)
    approved_at = models.DateTimeField(null=True, blank=True)
    approved_by = models.ForeignKey(UserModel, on_delete=models.SET_NULL, null=True)
    # ... other fields
```

### ProductApprovalHistory Model
```python
class ProductApprovalHistory(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    action = models.CharField(max_length=20, choices=[
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('pending', 'Pending Review')
    ])
    admin_user = models.ForeignKey(UserModel, on_delete=models.CASCADE)
    notes = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
```

## Workflow Examples

### 1. User Uploads Product

1. User fills out product form in frontend
2. Frontend sends POST request to `/api/store/products/create/`
3. Backend creates product with `is_approved = false`
4. Product appears in admin panel for review

### 2. Admin Approves Product

1. Admin views pending products in admin panel
2. Admin clicks "Approve" button
3. Admin panel sends POST request to `/api/store/products/{id}/approve/`
4. Backend updates product with `is_approved = true`
5. Product appears in marketplace
6. User receives notification

### 3. User Views Marketplace

1. User navigates to marketplace
2. Frontend fetches only approved products
3. Products are displayed with filtering options
4. Users can search, filter, and purchase products

## Key Components

### Frontend Components
- `AddProduct.jsx` - Product creation form
- `Marketplace.jsx` - Product marketplace (approved products only)
- `NotificationSystem.jsx` - Notification management
- `api.js` - API configuration and functions

### Admin Components
- `ProductApproval.jsx` - Product approval interface
- `api.js` - Admin API configuration

### Backend Components
- `views.py` - API endpoints and business logic
- `models.py` - Database models
- `urls.py` - URL routing
- `serializers.py` - Data serialization

## Environment Configuration

### Backend (.env)
```
DEBUG=True
SECRET_KEY=your-secret-key
DATABASE_URL=sqlite:///db.sqlite3
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
```

### Frontend (.env)
```
REACT_APP_API_BASE_URL=http://localhost:8000/api
REACT_APP_WS_URL=ws://localhost:8000/ws
```

### Admin (.env)
```
REACT_APP_API_BASE_URL=http://localhost:8000/api
REACT_APP_ADMIN_MODE=true
```

## Security Considerations

1. **Authentication**: All API endpoints require authentication
2. **Authorization**: Admin endpoints require admin privileges
3. **CORS**: Configured to allow frontend and admin panel access
4. **File Upload**: Secure file upload with validation
5. **Rate Limiting**: Implement rate limiting for API endpoints

## Testing the Integration

### 1. Test Product Creation
1. Start all servers
2. Register a user account
3. Create a product through the frontend
4. Verify product appears in admin panel

### 2. Test Product Approval
1. Login to admin panel
2. View pending products
3. Approve a product
4. Verify product appears in marketplace

### 3. Test Notifications
1. Approve/reject products
2. Check notification system
3. Verify toast notifications appear

## Troubleshooting

### Common Issues

1. **CORS Errors**
   - Ensure CORS settings are configured in Django
   - Check that frontend URLs are in ALLOWED_HOSTS

2. **Authentication Issues**
   - Verify JWT tokens are being sent correctly
   - Check token expiration settings

3. **File Upload Issues**
   - Ensure media directory is writable
   - Check file size limits

4. **Database Issues**
   - Run migrations: `python manage.py migrate`
   - Check database connection settings

### Debug Mode

Enable debug mode in Django settings:
```python
DEBUG = True
```

Check browser console and Django logs for detailed error messages.

## Performance Optimization

1. **Database Queries**: Use select_related and prefetch_related
2. **Caching**: Implement Redis caching for frequently accessed data
3. **Pagination**: Implement pagination for large datasets
4. **Image Optimization**: Compress and resize uploaded images
5. **CDN**: Use CDN for static files and images

## Deployment

### Production Checklist

1. **Environment Variables**: Set production environment variables
2. **Database**: Use production database (PostgreSQL/MySQL)
3. **Static Files**: Configure static file serving
4. **SSL**: Enable HTTPS
5. **Monitoring**: Set up logging and monitoring
6. **Backup**: Configure database backups

### Docker Deployment

Create Docker Compose files for easy deployment:
```yaml
version: '3.8'
services:
  backend:
    build: ./Backend
    ports:
      - "8000:8000"
  
  frontend:
    build: ./Frontend
    ports:
      - "3000:3000"
  
  admin:
    build: ./Admin
    ports:
      - "3001:3000"
```

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review API documentation
3. Check browser console and server logs
4. Verify environment configuration

## Future Enhancements

1. **Real-time Updates**: Implement WebSocket for live updates
2. **Advanced Analytics**: Add detailed product analytics
3. **Bulk Operations**: Allow bulk approval/rejection
4. **Email Notifications**: Send email notifications
5. **Mobile App**: Develop mobile applications
6. **AI Integration**: Implement AI-powered product moderation
