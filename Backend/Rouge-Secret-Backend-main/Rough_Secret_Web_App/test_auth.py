#!/usr/bin/env python
"""
Simple Authentication Test Script
"""

import os
import sys
import django
import requests
import json

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'Rough_Secret_Web_App.settings')
django.setup()

from django_rest_authentication.models import UserModel

def test_auth():
    base_url = "http://127.0.0.1:8000"
    
    # Test user registration
    user_data = {
        "email": "testuser@example.com",
        "password1": "testpass123",
        "password2": "testpass123",
        "first_name": "Test",
        "last_name": "User",
        "username": "testuser"
    }
    
    print("Testing user registration...")
    response = requests.post(f"{base_url}/auth/register/", json=user_data)
    print(f"Registration status: {response.status_code}")
    if response.status_code == 201:
        print("✅ User registered successfully")
        print(f"Response: {response.json()}")
    else:
        print(f"❌ Registration failed: {response.text}")
    
    # Test user login
    login_data = {
        "email": "testuser@example.com",
        "password": "testpass123"
    }
    
    print("\nTesting user login...")
    response = requests.post(f"{base_url}/auth/login/", json=login_data)
    print(f"Login status: {response.status_code}")
    if response.status_code == 200:
        print("✅ Login successful")
        data = response.json()
        if 'access' in data:
            print(f"✅ Access token received: {data['access'][:50]}...")
            return data['access']
        else:
            print(f"❌ No access token in response: {data}")
    else:
        print(f"❌ Login failed: {response.text}")
    
    return None

def test_store_apis(token):
    if not token:
        print("❌ No token available for store API testing")
        return
    
    base_url = "http://127.0.0.1:8000"
    headers = {'Authorization': f'Bearer {token}'}
    
    print("\nTesting store APIs...")
    
    # Test get products
    response = requests.get(f"{base_url}/storefront/products/", headers=headers)
    print(f"Get products status: {response.status_code}")
    if response.status_code == 200:
        data = response.json()
        print(f"✅ Found {len(data.get('results', []))} products")
    else:
        print(f"❌ Failed to get products: {response.text}")
    
    # Test get categories
    response = requests.get(f"{base_url}/storefront/categories/", headers=headers)
    print(f"Get categories status: {response.status_code}")
    if response.status_code == 200:
        data = response.json()
        print(f"✅ Found {len(data.get('results', []))} categories")
    else:
        print(f"❌ Failed to get categories: {response.text}")

if __name__ == "__main__":
    print("🚀 Starting Authentication Test")
    token = test_auth()
    if token:
        test_store_apis(token)
    print("✅ Authentication test completed") 