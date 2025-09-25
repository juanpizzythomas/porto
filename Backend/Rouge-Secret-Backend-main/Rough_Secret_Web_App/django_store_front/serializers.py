from rest_framework import serializers
from .models import Category, SubCategory, Product, ProductImage, Cart, CartItem, Order, OrderItem, ProductCategory, ProductReview, ProductVariant, Inventory, StoreSettings
from django_rest_authentication.serializers import UserSerializer


class CategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = Category
        fields = '__all__'


class SubCategorySerializer(serializers.ModelSerializer):

    category = CategorySerializer(read_only=True)

    class Meta:
        model = SubCategory
        fields = '__all__'

class ProductCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductCategory
        fields = '__all__'

class ProductImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductImage
        fields = '__all__'

class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = '__all__'

class ProductReviewSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    class Meta:
        model = ProductReview
        fields = '__all__'

class ProductReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductReview
        fields = ['product_id', 'rating', 'review_text']

class InventorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Inventory
        fields = '__all__'

class InventoryUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Inventory
        fields = ['quantity', 'low_stock_threshold']

class StoreSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        fields = '__all__'

class ProductSerializer(serializers.ModelSerializer):

    images = ProductImageSerializer(many=True, read_only=True)
    subcategory = SubCategorySerializer(read_only=True)
    category = ProductCategorySerializer(read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    reviews = ProductReviewSerializer(many=True, read_only=True)
    inventory = InventorySerializer(read_only=True)
    seller = UserSerializer(read_only=True)

    class Meta:
        model = Product
        fields = '__all__'

class ProductDetailSerializer(ProductSerializer):
    pass

class ProductCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            'title', 'description', 'short_description', 'price', 'category',
            'subcategory', 'stock_quantity', 'tags', 'is_digital', 'weight', 'dimensions'
        ]

    def create(self, validated_data):
        # Generate SKU automatically if not provided
        if 'sku' not in validated_data:
            import uuid
            validated_data['sku'] = f"SKU-{uuid.uuid4().hex[:8].upper()}"

        # Generate slug from title if not provided
        if 'slug' not in validated_data:
            from django.utils.text import slugify
            import uuid
            base_slug = slugify(validated_data['title'])
            validated_data['slug'] = f"{base_slug}-{uuid.uuid4().hex[:6]}"

        # Set default approval status
        validated_data['is_approved'] = False

        return super().create(validated_data)

class ProductUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ['title', 'description', 'price', 'category', 'subcategory', 'tags', 'is_active', 'images']

class ProductApprovalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ['is_approved', 'approval_notes']

class CartItemSerializer(serializers.ModelSerializer):

    product = ProductSerializer(read_only=True)
    variant = ProductVariantSerializer(read_only=True)

    class Meta:
        model = CartItem
        fields = '__all__'


class CartSerializer(serializers.ModelSerializer):

    items = CartItemSerializer(many=True, read_only=True)
    user = UserSerializer(read_only=True)

    class Meta:
        model = Cart
        fields = '__all__'

class OrderItemSerializer(serializers.ModelSerializer):

    product = ProductSerializer(read_only=True)
    variant = ProductVariantSerializer(read_only=True)

    class Meta:
        model = OrderItem
        fields = '__all__'


class OrderSerializer(serializers.ModelSerializer):

    items = OrderItemSerializer(many=True, read_only=True)
    customer = UserSerializer(read_only=True)

    class Meta:
        model = Order
        fields = '__all__'

class OrderDetailSerializer(OrderSerializer):
    pass

class OrderCreateSerializer(serializers.ModelSerializer):
    items = serializers.ListField(child=serializers.DictField(), write_only=True)
    
    class Meta:
        model = Order
        fields = ['shipping_address', 'billing_address', 'payment_method', 'items']

class OrderStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['status', 'status_notes']
