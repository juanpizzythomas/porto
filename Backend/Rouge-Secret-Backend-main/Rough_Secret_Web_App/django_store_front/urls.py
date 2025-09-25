from django.urls import path, include
from . import views
from .views import (
    ProductListView, ProductDetailView, ProductSearchView,
    SellerProductListView, ProductCreateView, ProductUpdateView, 
    ProductDeleteView, ProductReviewListView, ProductReviewCreateView,
    OrderListView, OrderCreateView, OrderDetailView,
    SellerOrderListView, OrderStatusUpdateView,
    InventoryListView, InventoryUpdateView,
    CategoryListView, StoreAnalyticsView,
    AdminProductApprovalView, AdminProductApprovalActionView,
    StoreSettingsView
)

app_name = "django_store_front"

urlpatterns = [
    # ========== PRODUCT URLs ==========
    path("products/", ProductListView.as_view(), name="products"),
    path("products/<int:pk>/", ProductDetailView.as_view(), name="product_detail"),
    path("products/search/", ProductSearchView.as_view(), name="product_search"),
    
    # ========== SELLER PRODUCT URLs ==========
    path("seller/products/", SellerProductListView.as_view(), name="seller_products"),
    path("seller/products/create/", ProductCreateView.as_view(), name="product_create"),
    path("seller/products/<int:pk>/update/", ProductUpdateView.as_view(), name="product_update"),
    path("seller/products/<int:pk>/delete/", ProductDeleteView.as_view(), name="product_delete"),
    
    # ========== PRODUCT REVIEW URLs ==========
    path("products/reviews/", ProductReviewListView.as_view(), name="product_reviews"),
    path("products/reviews/create/", ProductReviewCreateView.as_view(), name="product_review_create"),
    
    # ========== ORDER URLs ==========
    path("orders/", OrderListView.as_view(), name="orders"),
    path("orders/create/", OrderCreateView.as_view(), name="order_create"),
    path("orders/<int:pk>/", OrderDetailView.as_view(), name="order_detail"),
    
    # ========== SELLER ORDER MANAGEMENT URLs ==========
    path("seller/orders/", SellerOrderListView.as_view(), name="seller_orders"),
    path("seller/orders/<int:pk>/status/", OrderStatusUpdateView.as_view(), name="order_status_update"),
    
    # ========== INVENTORY URLs ==========
    path("seller/inventory/", InventoryListView.as_view(), name="inventory"),
    path("seller/inventory/<int:pk>/update/", InventoryUpdateView.as_view(), name="inventory_update"),
    
    # ========== CATEGORY URLs ==========
    path("categories/", CategoryListView.as_view(), name="categories"),
    
    # ========== STORE ANALYTICS URLs ==========
    path("seller/analytics/", StoreAnalyticsView.as_view(), name="store_analytics"),
    
    # ========== ADMIN STORE URLs ==========
    path("admin/products/approval/", AdminProductApprovalView.as_view(), name="admin_product_approval"),
    path("admin/products/<int:pk>/approval-action/", AdminProductApprovalActionView.as_view(), name="admin_product_approval_action"),
    
    # ========== STORE SETTINGS URLs ==========
    path("seller/settings/", StoreSettingsView.as_view(), name="store_settings"),

    # Product approval URLs
    path('products/approval/', views.get_pending_products, name='pending-products'),
    path('products/<int:product_id>/approve/', views.approve_product, name='approve-product'),
    path('products/<int:product_id>/reject/', views.reject_product, name='reject-product'),
    path('products/<int:product_id>/approval-history/', views.get_approval_history, name='approval-history'),
    path('products/approval-analytics/', views.get_approval_analytics, name='approval-analytics'),
]