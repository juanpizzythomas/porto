from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db import transaction
from django_rest_authentication.models import UserModel
from django_store_front.models import (
    ProductCategory, Product, ProductImage, ProductReview, 
    Inventory, StoreSettings, Order, OrderItem
)
from decimal import Decimal
import random


class Command(BaseCommand):
    help = 'Populate the store with sample data for testing'

    def handle(self, *args, **options):
        self.stdout.write('Creating sample store data...')
        
        with transaction.atomic():
            # Create categories
            categories = self.create_categories()
            
            # Create products
            products = self.create_products(categories)
            
            # Create reviews
            self.create_reviews(products)
            
            # Create store settings
            self.create_store_settings()
            
            # Skip sample orders for now to avoid order_number conflicts
            # self.create_sample_orders(products)
        
        self.stdout.write(
            self.style.SUCCESS('Successfully created sample store data!')
        )

    def create_categories(self):
        """Create sample product categories"""
        categories_data = [
            {'name': 'Electronics', 'description': 'Electronic devices and gadgets'},
            {'name': 'Clothing', 'description': 'Fashion and apparel'},
            {'name': 'Home & Garden', 'description': 'Home improvement and garden items'},
            {'name': 'Books', 'description': 'Books and literature'},
            {'name': 'Sports', 'description': 'Sports equipment and accessories'},
            {'name': 'Beauty', 'description': 'Beauty and personal care products'},
            {'name': 'Toys', 'description': 'Toys and games'},
            {'name': 'Automotive', 'description': 'Automotive parts and accessories'},
        ]
        
        categories = []
        for cat_data in categories_data:
            category, created = ProductCategory.objects.get_or_create(
                name=cat_data['name'],
                defaults={
                    'slug': cat_data['name'].lower().replace(' ', '-'),
                    'description': cat_data['description']
                }
            )
            categories.append(category)
            if created:
                self.stdout.write(f'Created category: {category.name}')
        
        return categories

    def create_products(self, categories):
        """Create sample products"""
        products_data = [
            {
                'title': 'Wireless Bluetooth Headphones',
                'description': 'High-quality wireless headphones with noise cancellation and 30-hour battery life.',
                'price': Decimal('89.99'),
                'category': categories[0],  # Electronics
                'stock_quantity': 50,
                'tags': 'wireless, bluetooth, headphones, audio'
            },
            {
                'title': 'Smartphone Case - Premium',
                'description': 'Durable smartphone case with shock absorption and stylish design.',
                'price': Decimal('24.99'),
                'category': categories[0],  # Electronics
                'stock_quantity': 100,
                'tags': 'phone case, protection, smartphone'
            },
            {
                'title': 'Cotton T-Shirt - Classic Fit',
                'description': 'Comfortable cotton t-shirt available in multiple colors and sizes.',
                'price': Decimal('19.99'),
                'category': categories[1],  # Clothing
                'stock_quantity': 200,
                'tags': 't-shirt, cotton, casual, clothing'
            },
            {
                'title': 'Garden Tool Set',
                'description': 'Complete garden tool set including shovel, rake, and pruning shears.',
                'price': Decimal('45.99'),
                'category': categories[2],  # Home & Garden
                'stock_quantity': 30,
                'tags': 'garden, tools, outdoor, gardening'
            },
            {
                'title': 'Bestselling Novel - Mystery',
                'description': 'Award-winning mystery novel with gripping plot and unforgettable characters.',
                'price': Decimal('14.99'),
                'category': categories[3],  # Books
                'stock_quantity': 75,
                'tags': 'book, novel, mystery, fiction'
            },
            {
                'title': 'Yoga Mat - Premium',
                'description': 'Non-slip yoga mat made from eco-friendly materials, perfect for all types of yoga.',
                'price': Decimal('34.99'),
                'category': categories[4],  # Sports
                'stock_quantity': 60,
                'tags': 'yoga, mat, fitness, exercise'
            },
            {
                'title': 'Natural Face Cream',
                'description': 'Organic face cream with anti-aging properties and natural ingredients.',
                'price': Decimal('29.99'),
                'category': categories[5],  # Beauty
                'stock_quantity': 40,
                'tags': 'face cream, organic, beauty, skincare'
            },
            {
                'title': 'Educational Building Blocks',
                'description': 'Colorful building blocks that help develop creativity and motor skills.',
                'price': Decimal('39.99'),
                'category': categories[6],  # Toys
                'stock_quantity': 80,
                'tags': 'toys, building blocks, educational, children'
            },
            {
                'title': 'Car Phone Mount',
                'description': 'Universal car phone mount with secure grip and easy installation.',
                'price': Decimal('15.99'),
                'category': categories[7],  # Automotive
                'stock_quantity': 120,
                'tags': 'car mount, phone holder, automotive'
            },
            {
                'title': 'Wireless Charging Pad',
                'description': 'Fast wireless charging pad compatible with all Qi-enabled devices.',
                'price': Decimal('49.99'),
                'category': categories[0],  # Electronics
                'stock_quantity': 35,
                'tags': 'wireless charging, qi, electronics'
            }
        ]
        
        products = []
        for prod_data in products_data:
            # Get or create a seller (use first user or create one)
            seller, created = UserModel.objects.get_or_create(
                username='sample_seller',
                defaults={
                    'email': 'seller@example.com',
                    'is_active': True
                }
            )
            
            product = Product.objects.create(
                seller=seller,
                title=prod_data['title'],
                slug=prod_data['title'].lower().replace(' ', '-').replace('-', '-'),
                description=prod_data['description'],
                short_description=prod_data['description'][:100] + '...',
                price=prod_data['price'],
                category=prod_data['category'],
                sku=f"SKU-{random.randint(1000, 9999)}",
                stock_quantity=prod_data['stock_quantity'],
                tags=prod_data['tags'],
                is_active=True,
                is_approved=True,
                is_featured=random.choice([True, False])
            )
            
            # Create inventory for the product
            Inventory.objects.create(
                product=product,
                quantity=prod_data['stock_quantity'],
                low_stock_threshold=5
            )
            
            products.append(product)
            self.stdout.write(f'Created product: {product.title}')
        
        return products

    def create_reviews(self, products):
        """Create sample product reviews"""
        review_texts = [
            "Great product! Highly recommend.",
            "Good quality for the price.",
            "Exactly what I was looking for.",
            "Fast delivery and good packaging.",
            "Excellent customer service.",
            "Product meets expectations.",
            "Would buy again!",
            "Good value for money.",
            "Perfect for my needs.",
            "High quality product."
        ]
        
        # Get or create some users for reviews
        users = []
        for i in range(10):  # More users to avoid conflicts
            user, created = UserModel.objects.get_or_create(
                username=f'reviewer_{i+1}',
                defaults={
                    'email': f'reviewer{i+1}@example.com',
                    'is_active': True
                }
            )
            users.append(user)
        
        for product in products:
            # Create 2-4 reviews per product
            num_reviews = random.randint(2, 4)
            # Use different users for each review to avoid unique constraint violation
            selected_users = random.sample(users, min(num_reviews, len(users)))
            
            for i, user in enumerate(selected_users):
                rating = random.randint(3, 5)  # Mostly positive reviews
                
                ProductReview.objects.create(
                    product=product,
                    user=user,
                    rating=rating,
                    title=f"Review for {product.title}",
                    comment=random.choice(review_texts),
                    is_verified_purchase=True,
                    is_approved=True
                )
        
        self.stdout.write('Created product reviews')

    def create_store_settings(self):
        """Create store settings"""
        settings, created = StoreSettings.objects.get_or_create(
            defaults={
                'store_name': 'RougeSecret Store',
                'store_description': 'Your one-stop shop for quality products',
                'contact_email': 'store@rougesecret.com',
                'contact_phone': '+1-555-0123',
                'free_shipping_threshold': Decimal('50.00'),
                'default_shipping_cost': Decimal('5.99'),
                'tax_rate': Decimal('0.0825'),
                'platform_commission_rate': Decimal('0.10')
            }
        )
        
        if created:
            self.stdout.write('Created store settings')

    def create_sample_orders(self, products):
        """Create sample orders"""
        # Get or create a customer
        customer, created = UserModel.objects.get_or_create(
            username='sample_customer',
            defaults={
                'email': 'customer@example.com',
                'is_active': True
            }
        )
        
        order_statuses = ['pending', 'processing', 'shipped', 'delivered']
        
        for i in range(3):
            order = Order.objects.create(
                customer=customer,
                status=random.choice(order_statuses),
                total_amount=Decimal('0.00'),
                shipping_address='123 Sample Street, Sample City, SC 12345',
                payment_method='credit_card',
                is_paid=True,
                paid_at=timezone.now()
            )
            
            # Add 1-3 items to each order
            num_items = random.randint(1, 3)
            selected_products = random.sample(products, min(num_items, len(products)))
            
            total_amount = Decimal('0.00')
            for product in selected_products:
                quantity = random.randint(1, 3)
                price = product.price
                item_total = price * quantity
                total_amount += item_total
                
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=quantity,
                    price_at_purchase=price,
                    total_price=item_total
                )
            
            # Update order total
            order.total_amount = total_amount
            order.save()
            
            self.stdout.write(f'Created order #{order.id} with {num_items} items') 