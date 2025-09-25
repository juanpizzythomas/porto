#!/usr/bin/env python
"""
Direct Database Test Data Creation Script
Creates test data directly in the database without API calls
"""

import os
import sys
import django
import random
from datetime import datetime, timedelta
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'Rough_Secret_Web_App.settings')
django.setup()

from django_rest_authentication.models import UserModel, UserWallet, CoinPackage, CoinTransaction
from django_dating.models import DatingPreferences, Swipe, Match, UserLocation, Boost
from django_social.models import Post, Story, PostMedia
from django_chat.models import GroupDetail, GroupMembership, Message
from django_live_streaming.models import StreamSession
from django_store_front.models import Product, ProductCategory, ProductReview, Inventory, StoreSettings, Order, OrderItem
from django_notifications.models import Notification, NotificationType
from django_payments.models import PaymentTransaction
from django.utils import timezone

class TestDataCreator:
    def __init__(self):
        self.created_data = {
            'users': [],
            'posts': [],
            'stories': [],
            'groups': [],
            'products': [],
            'matches': []
        }
    
    def print_section(self, title):
        print(f"\n{'='*70}")
        print(f"🚀 {title}")
        print(f"{'='*70}")
    
    def print_test(self, test_name, status, details=""):
        status_icon = "✅" if status else "❌"
        print(f"{status_icon} {test_name}")
        if details:
            print(f"   📝 {details}")
    
    def print_data_created(self, data_type, count):
        print(f"📊 Created {count} {data_type}")
    
    def create_test_users(self):
        """Create test users directly in the database"""
        self.print_section("CREATING TEST USERS")
        
        test_users_data = [
            {
                "email": "alice@test.com",
                "username": "alice_j",
                "first_name": "Alice",
                "last_name": "Johnson",
                "is_active": True,
                "is_verified": True,
                "is_profile_complete": True
            },
            {
                "email": "bob@test.com",
                "username": "bob_smith",
                "first_name": "Bob",
                "last_name": "Smith",
                "is_active": True,
                "is_verified": True,
                "is_profile_complete": True
            },
            {
                "email": "carol@test.com",
                "username": "carol_d",
                "first_name": "Carol",
                "last_name": "Davis",
                "is_active": True,
                "is_verified": True,
                "is_profile_complete": True
            },
            {
                "email": "david@test.com",
                "username": "david_w",
                "first_name": "David",
                "last_name": "Wilson",
                "is_active": True,
                "is_verified": True,
                "is_profile_complete": True
            },
            {
                "email": "emma@test.com",
                "username": "emma_b",
                "first_name": "Emma",
                "last_name": "Brown",
                "is_active": True,
                "is_verified": True,
                "is_profile_complete": True
            }
        ]
        
        created_count = 0
        for user_data in test_users_data:
            try:
                user, created = UserModel.objects.get_or_create(
                    email=user_data['email'],
                    defaults={
                        'username': user_data['username'],
                        'first_name': user_data['first_name'],
                        'last_name': user_data['last_name'],
                        'is_active': user_data['is_active'],
                        'is_verified': user_data['is_verified'],
                        'is_profile_complete': user_data['is_profile_complete']
                    }
                )
                
                if created:
                    # Set password
                    user.set_password("testpass123")
                    user.save()
                    
                    # Create wallet
                    UserWallet.objects.get_or_create(user=user)
                    
                    created_count += 1
                    self.created_data['users'].append(user)
                    self.print_test(f"Created user: {user.username}", True)
                else:
                    self.print_test(f"User already exists: {user.username}", True)
                    self.created_data['users'].append(user)
            except Exception as e:
                self.print_test(f"Failed to create user: {user_data['username']}", False, str(e))
        
        self.print_data_created("users", created_count)
    
    def create_coin_packages(self):
        """Create coin packages"""
        self.print_section("CREATING COIN PACKAGES")
        
        packages_data = [
            {"name": "Starter Pack", "coins_amount": 100, "price_usd": Decimal('4.99')},
            {"name": "Popular Pack", "coins_amount": 500, "price_usd": Decimal('19.99')},
            {"name": "Premium Pack", "coins_amount": 1000, "price_usd": Decimal('34.99')},
            {"name": "Mega Pack", "coins_amount": 2500, "price_usd": Decimal('79.99')}
        ]
        
        created_count = 0
        for package_data in packages_data:
            package, created = CoinPackage.objects.get_or_create(
                name=package_data['name'],
                defaults=package_data
            )
            if created:
                created_count += 1
                self.print_test(f"Created package: {package.name}", True)
        
        self.print_data_created("coin packages", created_count)
    
    def create_notification_types(self):
        """Create notification types"""
        self.print_section("CREATING NOTIFICATION TYPES")
        
        notification_types = [
            "new_match",
            "new_message",
            "new_like",
            "new_follower",
            "live_stream_started",
            "new_comment",
            "payment_received",
            "product_approved"
        ]
        
        created_count = 0
        for type_name in notification_types:
            notification_type, created = NotificationType.objects.get_or_create(
                type_name=type_name
            )
            if created:
                created_count += 1
        
        self.print_data_created("notification types", created_count)
    
    def create_social_content(self):
        """Create social posts and stories"""
        self.print_section("CREATING SOCIAL CONTENT")
        
        if not self.created_data['users']:
            self.print_test("Social content creation", False, "No users available")
            return
        
        # Create posts
        post_contents = [
            "Just had an amazing coffee! ☕️ #coffee #morning",
            "Beautiful sunset today! 🌅 #sunset #nature",
            "Working on some exciting projects! 💻 #coding #development",
            "Great workout session! 💪 #fitness #health",
            "Exploring the city today! 🏙️ #travel #adventure",
            "Delicious dinner with friends! 🍕 #food #friends",
            "Amazing concert last night! 🎵 #music #live",
            "Perfect day for a hike! 🏔️ #outdoors #nature"
        ]
        
        created_posts = 0
        for user in self.created_data['users']:
            for _ in range(random.randint(1, 3)):  # 1-3 posts per user
                post = Post.objects.create(
                    author=user,
                    content=random.choice(post_contents),
                    visibility=random.choice(['public', 'private']),
                    is_active=True
                )
                created_posts += 1
                self.created_data['posts'].append(post)
        
        self.print_data_created("posts", created_posts)
        
        # Create stories
        story_contents = [
            "Good morning everyone! 🌅",
            "Check out this amazing view! 🏔️",
            "Having fun with friends! 🎉",
            "Delicious food alert! 🍕",
            "Work in progress! 🎨",
            "Beautiful day! ☀️",
            "Coffee time! ☕️",
            "Weekend vibes! 🎊"
        ]
        
        created_stories = 0
        for user in self.created_data['users']:
            story = Story.objects.create(
                author=user,
                story_type="text",
                content=random.choice(story_contents)
            )
            created_stories += 1
            self.created_data['stories'].append(story)
        
        self.print_data_created("stories", created_stories)
    
    def create_chat_groups(self):
        """Create chat groups"""
        self.print_section("CREATING CHAT GROUPS")
        
        if len(self.created_data['users']) < 2:
            self.print_test("Chat groups creation", False, "Need at least 2 users")
            return
        
        group_names = [
            "Friends Group",
            "Work Team",
            "Study Group",
            "Hobby Club",
            "Travel Buddies"
        ]
        
        created_groups = 0
        for i, group_name in enumerate(group_names):
            if i < len(self.created_data['users']):
                creator = self.created_data['users'][i]
                group = GroupDetail.objects.create(
                    name=group_name,
                    about=f"A test group for {group_name}",
                    created_by=creator,
                    type='public',
                    is_active=True
                )
                
                # Add creator as member
                GroupMembership.objects.create(
                    group=group,
                    member=creator,
                    is_active=True
                )
                
                # Add other users as members
                for user in self.created_data['users'][:3]:  # Add first 3 users
                    if user != creator:
                        GroupMembership.objects.create(
                            group=group,
                            member=user,
                            is_active=True
                        )
                
                created_groups += 1
                self.created_data['groups'].append(group)
        
        self.print_data_created("chat groups", created_groups)
    
    def create_dating_data(self):
        """Create dating preferences and interactions"""
        self.print_section("CREATING DATING DATA")
        
        if not self.created_data['users']:
            self.print_test("Dating data creation", False, "No users available")
            return
        
        # Create dating preferences
        created_prefs = 0
        for user in self.created_data['users']:
            prefs, created = DatingPreferences.objects.get_or_create(
                user=user,
                defaults={
                    'age_min': random.randint(18, 25),
                    'age_max': random.randint(30, 45),
                    'distance_max': random.randint(10, 100),
                    'interested_in': random.choice([['male'], ['female'], ['male', 'female']]),
                    'relationship_goals': random.choice([['serious'], ['casual'], ['serious', 'casual']]),
                    'interests': random.sample(['hiking', 'cooking', 'travel', 'music', 'sports', 'art'], 3)
                }
            )
            if created:
                created_prefs += 1
        
        self.print_data_created("dating preferences", created_prefs)
        
        # Create user locations
        locations = [
            {"latitude": 40.7128, "longitude": -74.0060},  # NYC
            {"latitude": 34.0522, "longitude": -118.2437},  # LA
            {"latitude": 41.8781, "longitude": -87.6298},  # Chicago
            {"latitude": 29.7604, "longitude": -95.3698},  # Houston
            {"latitude": 33.7490, "longitude": -84.3880}   # Atlanta
        ]
        
        created_locations = 0
        for i, user in enumerate(self.created_data['users']):
            if i < len(locations):
                location, created = UserLocation.objects.get_or_create(
                    user=user,
                    defaults={
                        'latitude': locations[i]['latitude'],
                        'longitude': locations[i]['longitude'],
                        'is_visible': True
                    }
                )
                if created:
                    created_locations += 1
        
        self.print_data_created("user locations", created_locations)
    
    def create_store_data(self):
        """Create additional store data"""
        self.print_section("CREATING ADDITIONAL STORE DATA")
        
        # Create more products
        additional_products = [
            {
                "title": "Premium Dating Boost",
                "description": "Get more visibility in dating app with premium boost features",
                "price": Decimal('9.99'),
                "category_name": "Dating",
                "stock_quantity": 100
            },
            {
                "title": "Chat Premium",
                "description": "Unlimited messaging features and advanced chat options",
                "price": Decimal('4.99'),
                "category_name": "Chat",
                "stock_quantity": 200
            },
            {
                "title": "Live Stream Pass",
                "description": "Access to premium live streams and exclusive content",
                "price": Decimal('2.99'),
                "category_name": "Streaming",
                "stock_quantity": 150
            },
            {
                "title": "Profile Verification",
                "description": "Get verified badge and increase your profile credibility",
                "price": Decimal('19.99'),
                "category_name": "Verification",
                "stock_quantity": 50
            }
        ]
        
        created_products = 0
        for product_data in additional_products:
            # Get or create category
            category, _ = ProductCategory.objects.get_or_create(
                name=product_data['category_name'],
                defaults={
                    'slug': product_data['category_name'].lower().replace(' ', '-'),
                    'description': f'Products related to {product_data["category_name"]}'
                }
            )
            
            # Get a seller
            seller = self.created_data['users'][0] if self.created_data['users'] else None
            
            product = Product.objects.create(
                seller=seller,
                title=product_data['title'],
                slug=product_data['title'].lower().replace(' ', '-').replace('-', '-'),
                description=product_data['description'],
                short_description=product_data['description'][:100] + '...',
                price=product_data['price'],
                category=category,
                sku=f"SKU-{random.randint(1000, 9999)}",
                stock_quantity=product_data['stock_quantity'],
                is_active=True,
                is_approved=True,
                is_featured=random.choice([True, False])
            )
            
            # Create inventory
            Inventory.objects.create(
                product=product,
                quantity=product_data['stock_quantity'],
                low_stock_threshold=5
            )
            
            created_products += 1
            self.created_data['products'].append(product)
        
        self.print_data_created("additional products", created_products)
    
    def create_sample_orders(self):
        """Create sample orders"""
        self.print_section("CREATING SAMPLE ORDERS")
        
        if not self.created_data['users'] or not self.created_data['products']:
            self.print_test("Sample orders creation", False, "Need users and products")
            return
        
        created_orders = 0
        for i in range(3):  # Create 3 sample orders
            customer = random.choice(self.created_data['users'])
            product = random.choice(self.created_data['products'])
            
            order = Order.objects.create(
                customer=customer,
                status=random.choice(['pending', 'processing', 'shipped', 'delivered']),
                total_amount=product.price,
                shipping_address=f"123 Sample Street, Sample City, SC 12345",
                payment_method='coins',
                is_paid=True,
                paid_at=timezone.now()
            )
            
            # Create order item
            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=1,
                price_at_purchase=product.price,
                total_price=product.price
            )
            
            created_orders += 1
        
        self.print_data_created("sample orders", created_orders)
    
    def generate_summary(self):
        """Generate summary of created data"""
        self.print_section("DATA CREATION SUMMARY")
        
        print(f"📊 Total Users Created: {len(self.created_data['users'])}")
        print(f"📊 Total Posts Created: {len(self.created_data['posts'])}")
        print(f"📊 Total Stories Created: {len(self.created_data['stories'])}")
        print(f"📊 Total Groups Created: {len(self.created_data['groups'])}")
        print(f"📊 Total Products Created: {len(self.created_data['products'])}")
        
        print(f"\n👥 Sample Users:")
        for user in self.created_data['users'][:3]:
            print(f"   • {user.username} ({user.email})")
        
        print(f"\n📝 Sample Posts:")
        for post in self.created_data['posts'][:3]:
            print(f"   • {post.user.username}: {post.content[:50]}...")
        
        print(f"\n🛍️ Sample Products:")
        for product in self.created_data['products'][:3]:
            print(f"   • {product.title} - ${product.price}")
    
    def run_data_creation(self):
        """Run all data creation methods"""
        print("🚀 Starting Direct Database Test Data Creation")
        print(f"⏰ Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        
        # Create all test data
        self.create_test_users()
        self.create_coin_packages()
        self.create_notification_types()
        self.create_social_content()
        self.create_chat_groups()
        self.create_dating_data()
        self.create_store_data()
        # Skip sample orders due to order_number constraint
        # self.create_sample_orders()
        
        # Generate summary
        self.generate_summary()
        
        print(f"\n⏰ Completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("🎉 Test data creation completed successfully!")

def main():
    """Main function to run the data creator"""
    creator = TestDataCreator()
    creator.run_data_creation()

if __name__ == "__main__":
    main() 