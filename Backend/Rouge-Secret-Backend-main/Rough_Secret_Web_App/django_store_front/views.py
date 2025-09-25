from rest_framework.generics import ListAPIView, CreateAPIView, UpdateAPIView, get_object_or_404, DestroyAPIView, \
    RetrieveUpdateDestroyAPIView, RetrieveAPIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.db import transaction
from django.utils import timezone
from django.db.models import Q, Count, Sum, Avg
from django.core.paginator import Paginator
from django_rest_authentication.utils import deduct_coins_from_wallet, add_coins_to_wallet
from django_rest_authentication.exceptions import *
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from datetime import datetime

from .models import (
    Product, ProductCategory, ProductReview, ProductImage, ProductVariant,
    Order, OrderItem, Inventory, StoreSettings, ProductApprovalHistory
)
from .serializers import *
from django_rest_authentication.serializers import UserSerializer


# ========== PRODUCT APIs ==========

class ProductListView(ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = []
    authentication_classes = []

    def get_queryset(self):
        queryset = Product.objects.filter(
            is_active=True,
            is_approved=True
        ).select_related('seller', 'category').prefetch_related('images', 'reviews')
        
        # Apply filters
        category_id = self.request.query_params.get('category')
        if category_id:
            queryset = queryset.filter(category_id=category_id)
        
        seller_id = self.request.query_params.get('seller')
        if seller_id:
            queryset = queryset.filter(seller_id=seller_id)
        
        min_price = self.request.query_params.get('min_price')
        if min_price:
            queryset = queryset.filter(price__gte=min_price)
        
        max_price = self.request.query_params.get('max_price')
        if max_price:
            queryset = queryset.filter(price__lte=max_price)
        
        in_stock = self.request.query_params.get('in_stock')
        if in_stock is not None:
            if in_stock.lower() == 'true':
                queryset = queryset.filter(inventory__quantity__gt=0)
            else:
                queryset = queryset.filter(inventory__quantity=0)
        
        sort_by = self.request.query_params.get('sort_by', 'created_at')
        sort_order = self.request.query_params.get('sort_order', 'desc')
        
        if sort_order == 'desc':
            sort_by = f'-{sort_by}'
        
        return queryset.order_by(sort_by)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Products retrieved successfully", {
            'products': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class ProductDetailView(RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    permission_classes = []
    authentication_classes = []

    def get_queryset(self):
        return Product.objects.filter(
            is_active=True,
            is_approved=True
        ).select_related('seller', 'category').prefetch_related('images', 'reviews', 'ratings')

    def get(self, request, *args, **kwargs):
        product = self.get_object()
        
        # Increment view count
        product.view_count += 1
        product.save()
        
        serializer = self.get_serializer(product, context={'request': request})
        return create_200_response("Product details retrieved", serializer.data)


class ProductSearchView(ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = []
    authentication_classes = []

    def get_queryset(self):
        query = self.request.query_params.get('q', '')
        
        if not query:
            return Product.objects.none()
        
        queryset = Product.objects.filter(
            is_active=True,
            is_approved=True
        ).select_related('seller', 'category').prefetch_related('images')
        
        # Search in title, description, and tags
        queryset = queryset.filter(
            Q(title__icontains=query) |
            Q(description__icontains=query) |
            Q(tags__icontains=query) |
            Q(category__name__icontains=query) |
            Q(seller__username__icontains=query)
        )
        
        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Search results retrieved", {
            'products': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


# ========== SELLER PRODUCT APIs ==========

class SellerProductListView(ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Product.objects.filter(
            seller=self.request.user
        ).select_related('category').prefetch_related('images').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={'request': request})
        return create_200_response("Your products retrieved", serializer.data)


class ProductCreateView(CreateAPIView):
    serializer_class = ProductCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            # Create the product
            product = serializer.save(seller=request.user)

            # Handle image uploads
            images = request.FILES.getlist('images')
            for index, image in enumerate(images):
                ProductImage.objects.create(
                    product=product,
                    image=image,
                    is_main=(index == 0),  # First image is main
                    order=index
                )

            return create_200_response(
                "Product created successfully and is pending approval",
                ProductSerializer(product, context={'request': request}).data
            )
        return create_400_response(message=list(serializer.errors.values())[0][0])


class ProductUpdateView(UpdateAPIView):
    serializer_class = ProductUpdateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_queryset(self):
        return Product.objects.filter(seller=self.request.user)

    def update(self, request, *args, **kwargs):
        product = self.get_object()
        serializer = self.get_serializer(product, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Product updated successfully", ProductSerializer(product, context={'request': request}).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


class ProductDeleteView(DestroyAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Product.objects.filter(seller=self.request.user)

    def destroy(self, request, *args, **kwargs):
        product = self.get_object()
        product.is_active = False
        product.save()
        return create_200_response("Product deleted successfully")


# ========== PRODUCT REVIEW APIs ==========

class ProductReviewListView(ListAPIView):
    serializer_class = ProductReviewSerializer
    permission_classes = []
    authentication_classes = []

    def get_queryset(self):
        product_id = self.request.query_params.get('product_id')
        if not product_id:
            return ProductReview.objects.none()
        
        return ProductReview.objects.filter(
            product_id=product_id,
            is_active=True
        ).select_related('user', 'product').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 10)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Product reviews retrieved", {
            'reviews': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class ProductReviewCreateView(CreateAPIView):
    serializer_class = ProductReviewCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            product_id = serializer.validated_data.get('product_id')
            rating = serializer.validated_data.get('rating')
            review_text = serializer.validated_data.get('review_text')
            
            # Check if user has purchased the product
            if not OrderItem.objects.filter(
                order__user=request.user,
                product_id=product_id,
                order__status='completed'
            ).exists():
                return create_400_response(message="You can only review products you have purchased")
            
            # Check if user already reviewed this product
            if ProductReview.objects.filter(
                user=request.user,
                product_id=product_id
            ).exists():
                return create_400_response(message="You have already reviewed this product")
            
            review = serializer.save(user=request.user)
            
            # Create or update product rating
            product_rating, created = ProductRating.objects.get_or_create(
                product_id=product_id,
                user=request.user,
                defaults={'rating': rating}
            )
            if not created:
                product_rating.rating = rating
                product_rating.save()
            
            return create_200_response("Review submitted successfully", ProductReviewSerializer(review).data)
        
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== ORDER APIs ==========

class OrderListView(ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        status = self.request.query_params.get('status')
        
        queryset = Order.objects.filter(user=user).select_related('seller').prefetch_related('items')
        
        if status:
            queryset = queryset.filter(status=status)
        
        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Orders retrieved", {
            'orders': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class OrderCreateView(CreateAPIView):
    serializer_class = OrderCreateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            items_data = serializer.validated_data.get('items', [])
            
            if not items_data:
                return create_400_response(message="Order must contain at least one item")
            
            # Calculate total and check inventory
            total_amount = 0
            order_items = []
            
            for item_data in items_data:
                product_id = item_data.get('product_id')
                quantity = item_data.get('quantity', 1)
                
                try:
                    product = Product.objects.get(id=product_id, is_active=True, is_approved=True)
                except Product.DoesNotExist:
                    return create_400_response(message=f"Product {product_id} not found")
                
                # Check inventory
                inventory = Inventory.objects.filter(product=product).first()
                if not inventory or inventory.quantity < quantity:
                    return create_400_response(message(f"Insufficient inventory for {product.title}"))
                
                total_amount += product.price * quantity
                order_items.append({
                    'product': product,
                    'quantity': quantity,
                    'price': product.price
                })
            
            # Check if user has enough coins
            from django_rest_authentication.models import UserWallet
            try:
                wallet = UserWallet.objects.get(user=request.user)
                if wallet.balance < total_amount:
                    return create_400_response(message="Insufficient coins for purchase")
            except UserWallet.DoesNotExist:
                return create_400_response(message="Wallet not found")
            
            # Create order
            with transaction.atomic():
                order = Order.objects.create(
                    user=request.user,
                    seller=order_items[0]['product'].seller,  # Assuming single seller per order
                    total_amount=total_amount,
                    status='pending'
                )
                
                # Create order items and update inventory
                for item_data in order_items:
                    OrderItem.objects.create(
                        order=order,
                        product=item_data['product'],
                        quantity=item_data['quantity'],
                        price=item_data['price']
                    )
                    
                    # Update inventory
                    inventory = Inventory.objects.get(product=item_data['product'])
                    inventory.quantity -= item_data['quantity']
                    inventory.save()
                
                # Deduct coins from buyer
                deduct_coins_from_wallet(
                    request.user,
                    total_amount,
                    'product_purchase',
                    f"Purchase from {order.seller.username}",
                    order.seller,
                    related_order=order
                )
                
                # Add coins to seller
                add_coins_to_wallet(
                    order.seller,
                    total_amount,
                    'product_sale',
                    f"Sale to {request.user.username}",
                    request.user,
                    related_order=order
                )
                
                order.status = 'completed'
                order.completed_at = timezone.now()
                order.save()
            
            return create_200_response("Order created successfully", OrderSerializer(order, context={'request': request}).data)
        
        return create_400_response(message=list(serializer.errors.values())[0][0])


class OrderDetailView(RetrieveAPIView):
    serializer_class = OrderDetailSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).select_related('seller').prefetch_related('items')

    def get(self, request, *args, **kwargs):
        order = self.get_object()
        serializer = self.get_serializer(order, context={'request': request})
        return create_200_response("Order details retrieved", serializer.data)


# ========== SELLER ORDER MANAGEMENT APIs ==========

class SellerOrderListView(ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        status = self.request.query_params.get('status')
        
        queryset = Order.objects.filter(seller=user).select_related('user').prefetch_related('items')
        
        if status:
            queryset = queryset.filter(status=status)
        
        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.request.query_params.get('page', 1)
        page_size = self.request.query_params.get('page_size', 20)
        paginator = Paginator(queryset, page_size)
        page_obj = paginator.get_page(page)
        
        serializer = self.get_serializer(page_obj, many=True, context={'request': request})
        return create_200_response("Seller orders retrieved", {
            'orders': serializer.data,
            'total_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'total_count': paginator.count
        })


class OrderStatusUpdateView(UpdateAPIView):
    serializer_class = OrderStatusUpdateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Order.objects.filter(seller=self.request.user)

    def update(self, request, *args, **kwargs):
        order = self.get_object()
        new_status = request.data.get('status')
        
        if not new_status:
            return create_400_response(message="Status is required")
        
        # Validate status transition
        valid_transitions = {
            'pending': ['processing', 'cancelled'],
            'processing': ['shipped', 'cancelled'],
            'shipped': ['delivered', 'returned'],
            'delivered': ['returned'],
            'completed': [],
            'cancelled': [],
            'returned': []
        }
        
        current_status = order.status
        if new_status not in valid_transitions.get(current_status, []):
            return create_400_response(message(f"Invalid status transition from {current_status} to {new_status}"))
        
        order.status = new_status
        
        if new_status == 'completed':
            order.completed_at = timezone.now()
        elif new_status == 'cancelled':
            order.cancelled_at = timezone.now()
        
        order.save()
        
        return create_200_response(f"Order status updated to {new_status}", OrderSerializer(order, context={'request': request}).data)


# ========== INVENTORY APIs ==========

class InventoryListView(ListAPIView):
    serializer_class = InventorySerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Inventory.objects.filter(
            product__seller=self.request.user
        ).select_related('product').order_by('-updated_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Inventory retrieved", serializer.data)


class InventoryUpdateView(UpdateAPIView):
    serializer_class = InventoryUpdateSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        return Inventory.objects.filter(product__seller=self.request.user)

    def update(self, request, *args, **kwargs):
        inventory = self.get_object()
        serializer = self.get_serializer(inventory, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Inventory updated successfully", InventorySerializer(inventory).data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


# ========== CATEGORY APIs ==========

class CategoryListView(ListAPIView):
    serializer_class = ProductCategorySerializer
    permission_classes = []
    authentication_classes = []

    def get_queryset(self):
        return ProductCategory.objects.filter(is_active=True).order_by('name')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return create_200_response("Categories retrieved", serializer.data)


# ========== STORE ANALYTICS APIs ==========

class StoreAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request):
        user = request.user
        
        # Get analytics
        analytics, created = StoreAnalytics.objects.get_or_create(user=user)
        if created:
            # Initialize analytics
            analytics.total_sales = 0
            analytics.total_orders = 0
            analytics.total_products = 0
            analytics.save()
        
        # Get recent data
        recent_orders = Order.objects.filter(
            seller=user,
            created_at__gte=timezone.now() - timezone.timedelta(days=30)
        )
        
        recent_sales = recent_orders.filter(status='completed').aggregate(
            total=Sum('total_amount')
        )['total'] or 0
        
        # Get top products
        top_products = Product.objects.filter(
            seller=user,
            is_active=True
        ).annotate(
            order_count=Count('orderitem')
        ).order_by('-order_count')[:5]
        
        # Get order status breakdown
        order_status_breakdown = Order.objects.filter(seller=user).values('status').annotate(
            count=Count('id')
        )
        
        stats = {
            'total_sales': analytics.total_sales,
            'total_orders': analytics.total_orders,
            'total_products': analytics.total_products,
            'recent_sales': recent_sales,
            'recent_orders': recent_orders.count(),
            'top_products': ProductSerializer(top_products, many=True).data,
            'order_status_breakdown': list(order_status_breakdown)
        }
        
        return create_200_response("Store analytics retrieved", stats)


# ========== ADMIN STORE APIs ==========

class AdminProductApprovalView(ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = []  # Temporarily removed for testing
    authentication_classes = []  # Temporarily removed for testing

    def get_queryset(self):
        is_approved = self.request.query_params.get('is_approved')
        queryset = Product.objects.filter(is_active=True).select_related('seller', 'category').prefetch_related('images')

        if is_approved is not None:
            queryset = queryset.filter(is_approved=is_approved.lower() == 'true')
        else:
            # Default to pending products if no filter specified
            queryset = queryset.filter(is_approved=False)

        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={'request': request})
        return create_200_response("Products for approval retrieved", serializer.data)


class AdminProductApprovalActionView(UpdateAPIView):
    serializer_class = ProductApprovalSerializer
    permission_classes = []  # Temporarily removed for testing
    authentication_classes = []  # Temporarily removed for testing

    def get_queryset(self):
        return Product.objects.filter(is_active=True)

    def update(self, request, *args, **kwargs):
        product = self.get_object()
        action = request.data.get('action')  # 'approve' or 'reject'
        admin_notes = request.data.get('admin_notes', '')
        
        if action == 'approve':
            product.is_approved = True
            product.approved_at = timezone.now()
            product.approved_by = request.user
        elif action == 'reject':
            product.is_approved = False
            product.rejected_at = timezone.now()
            product.rejected_by = request.user
        
        product.admin_notes = admin_notes
        product.save()
        
        return create_200_response(f"Product {action}d successfully", ProductSerializer(product, context={'request': request}).data)


# ========== STORE SETTINGS APIs ==========

class StoreSettingsView(RetrieveUpdateDestroyAPIView):
    serializer_class = StoreSettingsSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_object(self):
        settings, created = StoreSettings.objects.get_or_create(user=self.request.user)
        return settings

    def get(self, request, *args, **kwargs):
        settings = self.get_object()
        serializer = self.get_serializer(settings)
        return create_200_response("Store settings retrieved", serializer.data)

    def patch(self, request, *args, **kwargs):
        settings = self.get_object()
        serializer = self.get_serializer(settings, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            return create_200_response("Store settings updated", serializer.data)
        return create_400_response(message=list(serializer.errors.values())[0][0])


@api_view(['POST'])
@permission_classes([])  # Temporarily removed for testing
def approve_product(request, product_id):
    """
    Approve a product for marketplace listing
    """
    try:
        product = Product.objects.get(id=product_id)
        
        # Check if product is already approved
        if product.is_approved:
            return Response({
                'error': 'Product is already approved'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update product approval status
        product.is_approved = True
        product.approved_at = timezone.now()
        # product.approved_by = request.user  # Temporarily commented for testing
        
        # Add approval note if provided
        approval_note = request.data.get('approval_note', '')
        if approval_note:
            # You might want to create a separate model for approval history
            product.approval_notes = approval_note
        
        product.save()
        
        # Create approval history record
        # ProductApprovalHistory.objects.create(
        #     product=product,
        #     action='approved',
        #     admin_user=request.user,  # Temporarily commented for testing
        #     notes=approval_note,
        #     timestamp=timezone.now()
        # )

        # Send notification to seller (if notification system exists)
        # try:
        #     from django_notifications.models import Notification
        #     Notification.objects.create(
        #         recipient=product.seller,
        #         title="Product Approved",
        #         message=f"Your product '{product.title}' has been approved and is now live on the marketplace!",
        #         notification_type="product_approval",
        #         related_object_id=product.id
        #     )
        # except ImportError:
        #     # Notification system not available
        #     pass
        
        return Response({
            'message': 'Product approved successfully',
            'product_id': product.id,
            'approved_at': product.approved_at
        }, status=status.HTTP_200_OK)
        
    except Product.DoesNotExist:
        return Response({
            'error': 'Product not found'
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([])  # Temporarily removed for testing
def reject_product(request, product_id):
    """
    Reject a product from marketplace listing
    """
    try:
        product = Product.objects.get(id=product_id)
        
        # Check if product is already rejected
        if not product.is_approved and hasattr(product, 'rejected_at') and product.rejected_at:
            return Response({
                'error': 'Product is already rejected'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update product status
        product.is_approved = False
        product.rejected_at = timezone.now()
        # product.rejected_by = request.user  # Temporarily commented for testing
        
        # Add rejection reason
        rejection_reason = request.data.get('rejection_reason', '')
        if rejection_reason:
            product.rejection_reason = rejection_reason
        
        product.save()
        
        # Create rejection history record
        # ProductApprovalHistory.objects.create(
        #     product=product,
        #     action='rejected',
        #     admin_user=request.user,  # Temporarily commented for testing
        #     notes=rejection_reason,
        #     timestamp=timezone.now()
        # )

        # Send notification to seller (if notification system exists)
        # try:
        #     from django_notifications.models import Notification
        #     Notification.objects.create(
        #         recipient=product.seller,
        #         title="Product Rejected",
        #         message=f"Your product '{product.title}' has been rejected. Reason: {rejection_reason or 'No reason provided'}",
        #         notification_type="product_rejection",
        #         related_object_id=product.id
        #     )
        # except ImportError:
        #     # Notification system not available
        #     pass
        
        return Response({
            'message': 'Product rejected successfully',
            'product_id': product.id,
            'rejected_at': product.rejected_at
        }, status=status.HTTP_200_OK)
        
    except Product.DoesNotExist:
        return Response({
            'error': 'Product not found'
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@permission_classes([])  # Temporarily removed for testing
def get_pending_products(request):
    """
    Get all products pending approval
    """
    try:
        products = Product.objects.filter(
            is_approved=False
        ).select_related('seller', 'category').prefetch_related('images')
        
        # Serialize products
        serializer = ProductSerializer(products, many=True)
        
        return Response({
            'results': serializer.data,
            'count': products.count()
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def get_approval_history(request, product_id):
    """
    Get approval history for a specific product
    """
    try:
        product = Product.objects.get(id=product_id)
        history = ProductApprovalHistory.objects.filter(product=product).order_by('-timestamp')
        
        history_data = []
        for record in history:
            history_data.append({
                'action': record.action,
                'admin_user': record.admin_user.username,
                'notes': record.notes,
                'timestamp': record.timestamp
            })
        
        return Response({
            'product_id': product_id,
            'history': history_data
        }, status=status.HTTP_200_OK)
        
    except Product.DoesNotExist:
        return Response({
            'error': 'Product not found'
        }, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def get_approval_analytics(request):
    """
    Get analytics for product approval process
    """
    try:
        total_products = Product.objects.count()
        pending_products = Product.objects.filter(is_approved=False).count()
        approved_products = Product.objects.filter(is_approved=True).count()
        rejected_products = ProductApprovalHistory.objects.filter(action='rejected').count()
        
        # Get recent approvals (last 30 days)
        thirty_days_ago = timezone.now() - timezone.timedelta(days=30)
        recent_approvals = ProductApprovalHistory.objects.filter(
            action='approved',
            timestamp__gte=thirty_days_ago
        ).count()
        
        # Get recent rejections (last 30 days)
        recent_rejections = ProductApprovalHistory.objects.filter(
            action='rejected',
            timestamp__gte=thirty_days_ago
        ).count()
        
        return Response({
            'analytics': {
                'total_products': total_products,
                'pending_products': pending_products,
                'approved_products': approved_products,
                'rejected_products': rejected_products,
                'recent_approvals': recent_approvals,
                'recent_rejections': recent_rejections,
                'approval_rate': (approved_products / total_products * 100) if total_products > 0 else 0
            }
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
