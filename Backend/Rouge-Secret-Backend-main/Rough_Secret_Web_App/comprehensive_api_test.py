#!/usr/bin/env python
"""
Comprehensive API Testing and Real-time Data Creation Script
Tests all APIs and creates realistic data in the database
"""

import os
import sys
import django
import requests
import json
import time
import random
from datetime import datetime, timedelta
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'Rough_Secret_Web_App.settings')
django.setup()

from django_rest_authentication.models import UserModel, UserWallet, CoinPackage
from django_dating.models import DatingPreferences, Swipe, Match, UserLocation, Boost
from django_social.models import Post, Story, PostMedia
from django_chat.models import GroupDetail, GroupMembership, Message
from django_live_streaming.models import StreamSession
from django_store_front.models import Product, Order, StoreSettings
from django_notifications.models import Notification, NotificationType
from django_payments.models import PaymentTransaction
from django.utils import timezone

class ComprehensiveAPITester:
    def __init__(self):
        self.base_url = "http://127.0.0.1:8000"
        self.session = requests.Session()
        self.test_users = {}
        self.auth_tokens = {}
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
    
    def make_request(self, method, endpoint, data=None, token=None, expected_status=200, files=None):
        """Make HTTP request and return response"""
        url = f"{self.base_url}{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'
        
        try:
            if method.upper() == 'GET':
                response = self.session.get(url, headers=headers)
            elif method.upper() == 'POST':
                if files:
                    headers.pop('Content-Type', None)
                    response = self.session.post(url, data=data, files=files, headers=headers)
                else:
                    response = self.session.post(url, json=data, headers=headers)
            elif method.upper() == 'PUT':
                response = self.session.put(url, json=data, headers=headers)
            elif method.upper() == 'PATCH':
                response = self.session.patch(url, json=data, headers=headers)
            elif method.upper() == 'DELETE':
                response = self.session.delete(url, headers=headers)
            
            return response, response.status_code == expected_status
        except Exception as e:
            print(f"❌ Request failed: {str(e)}")
            return None, False
    
    def create_test_users(self):
        """Create multiple test users for comprehensive testing"""
        self.print_section("CREATING TEST USERS")
        
        test_users_data = [
            {
                "email": "alice@test.com",
                "password1": "testpass123",
                "password2": "testpass123",
                "first_name": "Alice",
                "last_name": "Johnson",
                "username": "alice_j"
            },
            {
                "email": "bob@test.com",
                "password1": "testpass123",
                "password2": "testpass123",
                "first_name": "Bob",
                "last_name": "Smith",
                "username": "bob_smith"
            },
            {
                "email": "carol@test.com",
                "password1": "testpass123",
                "password2": "testpass123",
                "first_name": "Carol",
                "last_name": "Davis",
                "username": "carol_d"
            },
            {
                "email": "david@test.com",
                "password1": "testpass123",
                "password2": "testpass123",
                "first_name": "David",
                "last_name": "Wilson",
                "username": "david_w"
            },
            {
                "email": "emma@test.com",
                "password1": "testpass123",
                "password2": "testpass123",
                "first_name": "Emma",
                "last_name": "Brown",
                "username": "emma_b"
            }
        ]
        
        created_count = 0
        for user_data in test_users_data:
            response, success = self.make_request('POST', '/auth/register/', user_data)
            if success:
                created_count += 1
                self.test_users[user_data['username']] = user_data
                self.print_test(f"Created user: {user_data['username']}", True)
            else:
                self.print_test(f"Failed to create user: {user_data['username']}", False)
        
        self.print_data_created("users", created_count)
        
        # Login all users
        self.print_section("LOGGING IN USERS")
        for username, user_data in self.test_users.items():
            login_data = {
                "email": user_data['email'],
                "password": "testpass123"
            }
            
            response, success = self.make_request('POST', '/auth/login/', login_data)
            if success and response:
                try:
                    data = response.json()
                    if 'access' in data:
                        self.auth_tokens[username] = data['access']
                        self.print_test(f"Logged in: {username}", True)
                    else:
                        self.print_test(f"Login failed for: {username}", False)
                except:
                    self.print_test(f"Login failed for: {username}", False)
            else:
                self.print_test(f"Login failed for: {username}", False)
    
    def test_authentication_apis(self):
        """Test Authentication APIs"""
        self.print_section("AUTHENTICATION APIs")
        
        if not self.auth_tokens:
            self.print_test("Authentication APIs", False, "No users logged in")
            return
        
        token = list(self.auth_tokens.values())[0]
        
        # Test Get User Profile
        response, success = self.make_request('GET', '/auth/profile/', token=token)
        self.print_test("Get User Profile", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Test Update User Profile
        update_data = {
            "first_name": "Updated",
            "last_name": "User",
            "bio": "This is my updated bio from API testing",
            "date_of_birth": "1990-01-01",
            "gender": "female",
            "phone_number": "+1234567890"
        }
        response, success = self.make_request('PATCH', '/auth/profile/', update_data, token)
        self.print_test("Update User Profile", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Test Password Change
        password_data = {
            "old_password": "testpass123",
            "new_password1": "newpass123",
            "new_password2": "newpass123"
        }
        response, success = self.make_request('POST', '/auth/password/change/', password_data, token)
        self.print_test("Change Password", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Test Password Reset Request
        reset_data = {"email": "alice@test.com"}
        response, success = self.make_request('POST', '/auth/password/reset/', reset_data)
        self.print_test("Password Reset Request", success, f"Status: {response.status_code if response else 'Failed'}")
    
    def test_dating_apis(self):
        """Test Dating APIs and create dating data"""
        self.print_section("DATING APIs")
        
        if not self.auth_tokens:
            self.print_test("Dating APIs", False, "No authentication token available")
            return
        
        # Create dating preferences for each user
        dating_prefs = [
            {
                "age_min": 25,
                "age_max": 35,
                "distance_max": 50,
                "interested_in": ["male"],
                "relationship_goals": ["serious", "casual"],
                "interests": ["hiking", "cooking", "travel", "music"]
            },
            {
                "age_min": 22,
                "age_max": 30,
                "distance_max": 30,
                "interested_in": ["female"],
                "relationship_goals": ["serious"],
                "interests": ["sports", "movies", "dancing"]
            },
            {
                "age_min": 28,
                "age_max": 40,
                "distance_max": 40,
                "interested_in": ["male", "female"],
                "relationship_goals": ["casual", "friendship"],
                "interests": ["art", "photography", "coffee"]
            }
        ]
        
        created_prefs = 0
        for i, (username, token) in enumerate(self.auth_tokens.items()):
            if i < len(dating_prefs):
                response, success = self.make_request('POST', '/dating/preferences/', dating_prefs[i], token)
                if success:
                    created_prefs += 1
                    self.print_test(f"Created dating preferences for {username}", True)
                else:
                    self.print_test(f"Failed to create dating preferences for {username}", False)
        
        self.print_data_created("dating preferences", created_prefs)
        
        # Update user locations
        locations = [
            {"latitude": 40.7128, "longitude": -74.0060, "is_visible": True},  # NYC
            {"latitude": 34.0522, "longitude": -118.2437, "is_visible": True},  # LA
            {"latitude": 41.8781, "longitude": -87.6298, "is_visible": True},  # Chicago
            {"latitude": 29.7604, "longitude": -95.3698, "is_visible": True},  # Houston
            {"latitude": 33.7490, "longitude": -84.3880, "is_visible": True}   # Atlanta
        ]
        
        for i, (username, token) in enumerate(self.auth_tokens.items()):
            if i < len(locations):
                response, success = self.make_request('POST', '/dating/location/', locations[i], token)
                self.print_test(f"Updated location for {username}", success)
        
        # Test discovery
        token = list(self.auth_tokens.values())[0]
        response, success = self.make_request('GET', '/dating/discovery/', token=token)
        self.print_test("Get Discovery Users", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Test analytics
        response, success = self.make_request('GET', '/dating/analytics/', token=token)
        self.print_test("Get Dating Analytics", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Create some swipes and matches
        self.create_dating_interactions()
    
    def create_dating_interactions(self):
        """Create realistic dating interactions"""
        self.print_section("CREATING DATING INTERACTIONS")
        
        if len(self.auth_tokens) < 2:
            return
        
        tokens = list(self.auth_tokens.values())
        users = list(self.auth_tokens.keys())
        
        # Create swipes
        swipe_count = 0
        for i in range(min(10, len(tokens))):
            for j in range(i + 1, min(i + 3, len(tokens))):
                swipe_data = {
                    "swiped_user_id": j + 1,  # Assuming user IDs are sequential
                    "swipe_type": random.choice(["like", "super_like", "pass"]),
                    "message": "Hey there! 👋" if random.choice([True, False]) else ""
                }
                
                response, success = self.make_request('POST', '/dating/swipe/', swipe_data, tokens[i])
                if success:
                    swipe_count += 1
                
                # Add some delay to simulate real usage
                time.sleep(0.1)
        
        self.print_data_created("swipes", swipe_count)
        
        # Test get matches
        response, success = self.make_request('GET', '/dating/matches/', token=tokens[0])
        self.print_test("Get Matches", success, f"Status: {response.status_code if response else 'Failed'}")
    
    def test_social_apis(self):
        """Test Social APIs and create social content"""
        self.print_section("SOCIAL APIs")
        
        if not self.auth_tokens:
            self.print_test("Social APIs", False, "No authentication token available")
            return
        
        # Create posts for each user
        post_contents = [
            "Just had an amazing coffee! ☕️ #coffee #morning",
            "Beautiful sunset today! 🌅 #sunset #nature",
            "Working on some exciting projects! 💻 #coding #development",
            "Great workout session! 💪 #fitness #health",
            "Exploring the city today! 🏙️ #travel #adventure"
        ]
        
        created_posts = 0
        for i, (username, token) in enumerate(self.auth_tokens.items()):
            for j in range(random.randint(1, 3)):  # 1-3 posts per user
                post_data = {
                    "content": random.choice(post_contents),
                    "visibility": random.choice(["public", "friends", "private"]),
                    "location": f"Location {j + 1}" if random.choice([True, False]) else ""
                }
                
                response, success = self.make_request('POST', '/social/posts/create/', post_data, token)
                if success:
                    created_posts += 1
                    self.created_data['posts'].append({
                        'user': username,
                        'content': post_data['content']
                    })
                
                time.sleep(0.1)
        
        self.print_data_created("posts", created_posts)
        
        # Create stories
        story_contents = [
            "Good morning everyone! 🌅",
            "Check out this amazing view! 🏔️",
            "Having fun with friends! 🎉",
            "Delicious food alert! 🍕",
            "Work in progress! 🎨"
        ]
        
        created_stories = 0
        for username, token in self.auth_tokens.items():
            story_data = {
                "story_type": "text",
                "content": random.choice(story_contents),
                "duration": random.randint(5, 15)
            }
            
            response, success = self.make_request('POST', '/social/stories/create/', story_data, token)
            if success:
                created_stories += 1
                self.created_data['stories'].append({
                    'user': username,
                    'content': story_data['content']
                })
        
        self.print_data_created("stories", created_stories)
        
        # Test get posts feed
        token = list(self.auth_tokens.values())[0]
        response, success = self.make_request('GET', '/social/posts/', token=token)
        self.print_test("Get Posts Feed", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Test get stories feed
        response, success = self.make_request('GET', '/social/stories/', token=token)
        self.print_test("Get Stories Feed", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Test like/unlike posts
        if self.created_data['posts']:
            response, success = self.make_request('POST', f'/social/posts/{1}/like/', {}, token)
            self.print_test("Like Post", success, f"Status: {response.status_code if response else 'Failed'}")
    
    def test_chat_apis(self):
        """Test Chat APIs and create chat data"""
        self.print_section("CHAT APIs")
        
        if len(self.auth_tokens) < 2:
            self.print_test("Chat APIs", False, "Need at least 2 users for chat testing")
            return
        
        tokens = list(self.auth_tokens.values())
        users = list(self.auth_tokens.keys())
        
        # Create group chat
        group_data = {
            "name": "Test Group Chat",
            "description": "A test group for API testing",
            "is_private": False
        }
        
        response, success = self.make_request('POST', '/chat/groups/create/', group_data, tokens[0])
        if success:
            self.print_test("Create Group Chat", True)
            self.created_data['groups'].append("Test Group Chat")
        else:
            self.print_test("Create Group Chat", False)
        
        # Get groups
        response, success = self.make_request('GET', '/chat/groups/', token=tokens[0])
        self.print_test("Get Groups", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Create direct messages
        messages = [
            "Hey! How are you doing?",
            "Great to meet you! 👋",
            "What are your plans for the weekend?",
            "That sounds amazing! 😊",
            "Let's catch up soon!"
        ]
        
        created_messages = 0
        for i in range(min(5, len(tokens) - 1)):
            message_data = {
                "recipient_id": i + 2,  # Assuming user IDs are sequential
                "content": random.choice(messages),
                "message_type": "text"
            }
            
            response, success = self.make_request('POST', '/chat/messages/send/', message_data, tokens[0])
            if success:
                created_messages += 1
            
            time.sleep(0.1)
        
        self.print_data_created("messages", created_messages)
        
        # Get conversations
        response, success = self.make_request('GET', '/chat/conversations/', token=tokens[0])
        self.print_test("Get Conversations", success, f"Status: {response.status_code if response else 'Failed'}")
    
    def test_live_streaming_apis(self):
        """Test Live Streaming APIs"""
        self.print_section("LIVE STREAMING APIs")
        
        if not self.auth_tokens:
            self.print_test("Live Streaming APIs", False, "No authentication token available")
            return
        
        token = list(self.auth_tokens.values())[0]
        
        # Create stream session
        stream_data = {
            "title": "Test Live Stream",
            "description": "Testing live streaming functionality",
            "is_private": False,
            "category": "entertainment"
        }
        
        response, success = self.make_request('POST', '/live/streams/create/', stream_data, token)
        self.print_test("Create Stream Session", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Get active streams
        response, success = self.make_request('GET', '/live/streams/', token=token)
        self.print_test("Get Active Streams", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Get stream analytics
        response, success = self.make_request('GET', '/live/analytics/', token=token)
        self.print_test("Get Stream Analytics", success, f"Status: {response.status_code if response else 'Failed'}")
    
    def test_store_apis(self):
        """Test Store APIs and create store data"""
        self.print_section("STORE APIs")
        
        if not self.auth_tokens:
            self.print_test("Store APIs", False, "No authentication token available")
            return
        
        token = list(self.auth_tokens.values())[0]
        
        # Create products
        products = [
            {
                "name": "Premium Dating Boost",
                "description": "Get more visibility in dating app",
                "price": "9.99",
                "category": "dating",
                "is_active": True
            },
            {
                "name": "Chat Premium",
                "description": "Unlimited messaging features",
                "price": "4.99",
                "category": "chat",
                "is_active": True
            },
            {
                "name": "Live Stream Pass",
                "description": "Access to premium live streams",
                "price": "2.99",
                "category": "streaming",
                "is_active": True
            }
        ]
        
        created_products = 0
        for product_data in products:
            response, success = self.make_request('POST', '/store/products/create/', product_data, token)
            if success:
                created_products += 1
                self.created_data['products'].append(product_data['name'])
        
        self.print_data_created("products", created_products)
        
        # Get products
        response, success = self.make_request('GET', '/store/products/', token=token)
        self.print_test("Get Products", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Create order
        if created_products > 0:
            order_data = {
                "product_id": 1,
                "quantity": 1,
                "payment_method": "coins"
            }
            
            response, success = self.make_request('POST', '/store/orders/create/', order_data, token)
            self.print_test("Create Order", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Get orders
        response, success = self.make_request('GET', '/store/orders/', token=token)
        self.print_test("Get Orders", success, f"Status: {response.status_code if response else 'Failed'}")
    
    def test_payment_apis(self):
        """Test Payment APIs"""
        self.print_section("PAYMENT APIs")
        
        if not self.auth_tokens:
            self.print_test("Payment APIs", False, "No authentication token available")
            return
        
        token = list(self.auth_tokens.values())[0]
        
        # Get coin packages
        response, success = self.make_request('GET', '/pay/coin-packages/', token=token)
        self.print_test("Get Coin Packages", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Get user wallet
        response, success = self.make_request('GET', '/pay/wallet/', token=token)
        self.print_test("Get User Wallet", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Create payment transaction
        payment_data = {
            "amount": "10.00",
            "payment_method": "stripe",
            "package_id": 1
        }
        
        response, success = self.make_request('POST', '/pay/transactions/create/', payment_data, token)
        self.print_test("Create Payment Transaction", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Get transaction history
        response, success = self.make_request('GET', '/pay/transactions/', token=token)
        self.print_test("Get Transaction History", success, f"Status: {response.status_code if response else 'Failed'}")
    
    def test_notification_apis(self):
        """Test Notification APIs"""
        self.print_section("NOTIFICATION APIs")
        
        if not self.auth_tokens:
            self.print_test("Notification APIs", False, "No authentication token available")
            return
        
        token = list(self.auth_tokens.values())[0]
        
        # Get notifications
        response, success = self.make_request('GET', '/notify/notifications/', token=token)
        self.print_test("Get Notifications", success, f"Status: {response.status_code if response else 'Failed'}")
        
        # Mark notification as read
        if success and response:
            try:
                data = response.json()
                if data.get('results') and len(data['results']) > 0:
                    notification_id = data['results'][0]['id']
                    response, success = self.make_request('PATCH', f'/notify/notifications/{notification_id}/read/', {}, token)
                    self.print_test("Mark Notification as Read", success, f"Status: {response.status_code if response else 'Failed'}")
            except:
                self.print_test("Mark Notification as Read", False, "No notifications to mark as read")
        
        # Get notification settings
        response, success = self.make_request('GET', '/notify/settings/', token=token)
        self.print_test("Get Notification Settings", success, f"Status: {response.status_code if response else 'Failed'}")
    
    def create_database_data(self):
        """Create additional data directly in the database"""
        self.print_section("CREATING DATABASE DATA")
        
        try:
            # Create coin packages
            packages = [
                {"name": "Starter Pack", "coins_amount": 100, "price_usd": Decimal('4.99')},
                {"name": "Popular Pack", "coins_amount": 500, "price_usd": Decimal('19.99')},
                {"name": "Premium Pack", "coins_amount": 1000, "price_usd": Decimal('34.99')}
            ]
            
            created_packages = 0
            for package_data in packages:
                package, created = CoinPackage.objects.get_or_create(
                    name=package_data['name'],
                    defaults=package_data
                )
                if created:
                    created_packages += 1
            
            self.print_data_created("coin packages", created_packages)
            
            # Create notification types
            notification_types = [
                "new_match",
                "new_message",
                "new_like",
                "new_follower",
                "live_stream_started"
            ]
            
            created_types = 0
            for type_name in notification_types:
                notification_type, created = NotificationType.objects.get_or_create(
                    name=type_name
                )
                if created:
                    created_types += 1
            
            self.print_data_created("notification types", created_types)
            
            # Create store settings
            store_settings, created = StoreSettings.objects.get_or_create(
                defaults={
                    "store_name": "RougeSecret Store",
                    "store_description": "Premium features and coins",
                    "is_active": True
                }
            )
            
            if created:
                self.print_test("Created Store Settings", True)
            
        except Exception as e:
            self.print_test("Database Data Creation", False, f"Error: {str(e)}")
    
    def generate_test_report(self):
        """Generate a comprehensive test report"""
        self.print_section("TEST REPORT SUMMARY")
        
        print(f"📊 Total Users Created: {len(self.test_users)}")
        print(f"📊 Total Posts Created: {len(self.created_data['posts'])}")
        print(f"📊 Total Stories Created: {len(self.created_data['stories'])}")
        print(f"📊 Total Groups Created: {len(self.created_data['groups'])}")
        print(f"📊 Total Products Created: {len(self.created_data['products'])}")
        print(f"📊 Total Matches Created: {len(self.created_data['matches'])}")
        
        print(f"\n🔑 Authentication Tokens: {len(self.auth_tokens)}")
        print(f"🌐 Base URL: {self.base_url}")
        
        print(f"\n📝 Created Data Details:")
        for data_type, items in self.created_data.items():
            if items:
                print(f"   • {data_type.title()}: {len(items)} items")
                if data_type == 'posts':
                    for post in items[:3]:  # Show first 3 posts
                        print(f"     - {post['user']}: {post['content'][:50]}...")
    
    def run_comprehensive_tests(self):
        """Run all comprehensive tests"""
        print("🚀 Starting Comprehensive API Testing and Data Creation")
        print(f"⏰ Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        
        # Create test users and authenticate
        self.create_test_users()
        
        # Test all API endpoints
        self.test_authentication_apis()
        self.test_dating_apis()
        self.test_social_apis()
        self.test_chat_apis()
        self.test_live_streaming_apis()
        self.test_store_apis()
        self.test_payment_apis()
        self.test_notification_apis()
        
        # Create additional database data
        self.create_database_data()
        
        # Generate report
        self.generate_test_report()
        
        print(f"\n⏰ Completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("🎉 Comprehensive API testing and data creation completed!")

def main():
    """Main function to run the comprehensive API tester"""
    tester = ComprehensiveAPITester()
    tester.run_comprehensive_tests()

if __name__ == "__main__":
    main() 