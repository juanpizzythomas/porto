from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django_store_front.models import Product, ProductCategory, ProductImage
from django_rest_authentication.models import UserModel
import uuid

User = get_user_model()

class Command(BaseCommand):
    help = 'Create test products for approval testing'

    def handle(self, *args, **options):
        # Get or create a test user
        try:
            seller = UserModel.objects.first()
            if not seller:
                seller = UserModel.objects.create_user(
                    username='testuser',
                    email='test@example.com',
                    password='testpass123'
                )
                self.stdout.write(f'Created test user: {seller.username}')
        except Exception as e:
            self.stdout.write(f'Using existing user or error: {e}')
            seller = None

        # Get or create a test category
        try:
            category = ProductCategory.objects.first()
            if not category:
                category = ProductCategory.objects.create(
                    name='Test Category',
                    slug='test-category',
                    description='Test category for products'
                )
                self.stdout.write(f'Created test category: {category.name}')
        except Exception as e:
            self.stdout.write(f'Using existing category or error: {e}')
            category = None

        # Create test products
        test_products = [
            {
                'title': 'Test Product 1 - Pending Approval',
                'description': 'This is a test product that needs approval from admin.',
                'short_description': 'Test product for approval workflow',
                'price': 29.99,
                'stock_quantity': 10,
                'is_approved': False,
            },
            {
                'title': 'Test Product 2 - Also Pending',
                'description': 'Another test product to demonstrate bulk approval functionality.',
                'short_description': 'Another test product',
                'price': 49.99,
                'stock_quantity': 5,
                'is_approved': False,
            },
            {
                'title': 'Test Product 3 - Already Approved',
                'description': 'This product is already approved and should appear on marketplace.',
                'short_description': 'Pre-approved test product',
                'price': 19.99,
                'stock_quantity': 20,
                'is_approved': True,
            }
        ]

        created_count = 0
        for product_data in test_products:
            try:
                # Generate unique SKU and slug
                sku = f"TEST-{uuid.uuid4().hex[:8].upper()}"
                slug = f"{product_data['title'].lower().replace(' ', '-')}-{uuid.uuid4().hex[:6]}"
                
                product = Product.objects.create(
                    seller=seller,
                    category=category,
                    title=product_data['title'],
                    slug=slug,
                    description=product_data['description'],
                    short_description=product_data['short_description'],
                    price=product_data['price'],
                    stock_quantity=product_data['stock_quantity'],
                    sku=sku,
                    is_approved=product_data['is_approved'],
                    is_active=True,
                    tags='test, demo, approval'
                )
                
                created_count += 1
                status = "APPROVED" if product.is_approved else "PENDING"
                self.stdout.write(
                    self.style.SUCCESS(
                        f'Created product: {product.title} (Status: {status})'
                    )
                )
                
            except Exception as e:
                self.stdout.write(
                    self.style.ERROR(f'Error creating product {product_data["title"]}: {e}')
                )

        self.stdout.write(
            self.style.SUCCESS(f'Successfully created {created_count} test products!')
        )
        self.stdout.write('You can now test the admin approval system.')
