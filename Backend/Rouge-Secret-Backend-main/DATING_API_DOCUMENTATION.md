# RougeSecret Dating API Documentation

## Overview
This document provides comprehensive API documentation for the RougeSecret dating features, covering all major functionalities including swiping, matching, preferences, location services, and analytics.

## Base URL
```
https://api.rougesecret.com/dating/
```

## Authentication
All endpoints require JWT authentication. Include the token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 1. Swiping System (`/swipe/`)

### Swipe on User
**POST** `/dating/swipe/`

Swipe right (like), left (pass), or super like on a user.

**Request Body:**
```json
{
    "swiped_on_username": "johndoe",
    "action": "like"  // "like", "pass", or "super_like"
}
```

**Response (Success):**
```json
{
    "status": "success",
    "message": "Swipe recorded successfully",
    "data": null
}
```

**Response (Match):**
```json
{
    "status": "success",
    "message": "It's a match!",
    "data": {
        "match_id": 123,
        "matched_user": "johndoe"
    }
}
```

**Response (Error):**
```json
{
    "status": "error",
    "message": "Already swiped on this user",
    "errors": null
}
```

---

## 2. Matching System (`/matches/`)

### Get User Matches
**GET** `/dating/matches/`

Retrieve all active matches for the authenticated user.

**Response:**
```json
{
    "status": "success",
    "message": "Matches retrieved successfully",
    "data": [
        {
            "id": 123,
            "user1_data": {
                "id": 1,
                "username": "johndoe",
                "first_name": "John",
                "last_name": "Doe",
                "gender": "male",
                "bio": "Love hiking and coffee",
                "profile_picture": "https://example.com/profile.jpg"
            },
            "user2_data": {
                "id": 2,
                "username": "janedoe",
                "first_name": "Jane",
                "last_name": "Doe",
                "gender": "female",
                "bio": "Adventure seeker",
                "profile_picture": "https://example.com/profile2.jpg"
            },
            "matched_at": "2024-01-15T10:30:00Z",
            "is_active": true
        }
    ]
}
```

---

## 3. Dating Preferences (`/preferences/`)

### Get User Preferences
**GET** `/dating/preferences/`

Retrieve the user's dating preferences.

**Response:**
```json
{
    "status": "success",
    "message": "Preferences retrieved successfully",
    "data": {
        "age_min": 25,
        "age_max": 35,
        "distance_max": 50,
        "interested_in": ["female", "trans"],
        "relationship_goals": ["serious", "casual"],
        "deal_breakers": ["smoking", "no_kids"],
        "interests": ["hiking", "cooking", "travel"]
    }
}
```

### Update User Preferences
**POST** `/dating/preferences/`

Create or update the user's dating preferences.

**Request Body:**
```json
{
    "age_min": 25,
    "age_max": 35,
    "distance_max": 50,
    "interested_in": ["female", "trans"],
    "relationship_goals": ["serious", "casual"],
    "deal_breakers": ["smoking", "no_kids"],
    "interests": ["hiking", "cooking", "travel"]
}
```

**Response:**
```json
{
    "status": "success",
    "message": "Preferences updated successfully",
    "data": {
        "age_min": 25,
        "age_max": 35,
        "distance_max": 50,
        "interested_in": ["female", "trans"],
        "relationship_goals": ["serious", "casual"],
        "deal_breakers": ["smoking", "no_kids"],
        "interests": ["hiking", "cooking", "travel"]
    }
}
```

---

## 4. Location Services (`/location/`)

### Update User Location
**POST** `/dating/location/`

Update the user's GPS location for distance-based matching.

**Request Body:**
```json
{
    "latitude": 40.7128,
    "longitude": -74.0060,
    "is_visible": true
}
```

**Response:**
```json
{
    "status": "success",
    "message": "Location updated successfully",
    "data": {
        "latitude": 40.7128,
        "longitude": -74.0060,
        "is_visible": true
    }
}
```

---

## 5. User Discovery (`/discovery/`)

### Get Discovery Users
**GET** `/dating/discovery/?limit=20`

Get users for swiping based on preferences and filters.

**Query Parameters:**
- `limit` (optional): Number of users to return (default: 20, max: 50)

**Response:**
```json
{
    "status": "success",
    "message": "Discovery users retrieved successfully",
    "data": [
        {
            "id": 2,
            "username": "janedoe",
            "first_name": "Jane",
            "last_name": "Doe",
            "gender": "female",
            "bio": "Adventure seeker",
            "profile_picture": "https://example.com/profile2.jpg",
            "distance": 15.5,
            "age": 28,
            "compatibility_score": 85
        }
    ]
}
```

---

## 6. Boost System (`/boost/`)

### Get Active Boosts
**GET** `/dating/boost/`

Retrieve user's active boosts.

**Response:**
```json
{
    "status": "success",
    "message": "Boosts retrieved successfully",
    "data": [
        {
            "boost_type": "boost",
            "coins_cost": 100,
            "expires_at": "2024-01-15T11:30:00Z",
            "is_active": true
        }
    ]
}
```

### Purchase Boost
**POST** `/dating/boost/`

Purchase a boost using coins.

**Request Body:**
```json
{
    "boost_type": "boost",  // "boost", "super_like", or "rewind"
    "coins_cost": 100
}
```

**Response:**
```json
{
    "status": "success",
    "message": "Boost purchased successfully",
    "data": {
        "boost_id": 456,
        "expires_at": "2024-01-15T11:30:00Z"
    }
}
```

---

## 7. Analytics (`/analytics/`)

### Get Dating Analytics
**GET** `/dating/analytics/`

Retrieve user's dating statistics and performance metrics.

**Response:**
```json
{
    "status": "success",
    "message": "Analytics retrieved successfully",
    "data": {
        "total_swipes_given": 150,
        "total_swipes_received": 120,
        "total_matches": 25,
        "total_conversations": 18,
        "average_match_rate": 16.67,
        "profile_views": 300,
        "last_active": "2024-01-15T10:30:00Z"
    }
}
```

---

## 8. Rewind Feature (`/rewind/`)

### Rewind Last Swipe
**POST** `/dating/rewind/`

Undo the last swipe action (requires rewind boost).

**Response:**
```json
{
    "status": "success",
    "message": "Swipe rewound successfully",
    "data": null
}
```

---

## 9. Super Like Status (`/super-like-status/`)

### Check Super Like Availability
**GET** `/dating/super-like-status/`

Check if user can use super like and get daily usage.

**Response:**
```json
{
    "status": "success",
    "message": "Super like status retrieved",
    "data": {
        "can_use_super_like": true,
        "today_super_likes_used": 0,
        "daily_limit": 1
    }
}
```

---

## Error Codes

### Common Error Responses

**400 - Bad Request:**
```json
{
    "status": "error",
    "message": "Invalid swipe data",
    "errors": {
        "action": ["Action must be one of: like, pass, super_like"]
    }
}
```

**401 - Unauthorized:**
```json
{
    "status": "error",
    "message": "Authentication required",
    "errors": null
}
```

**404 - Not Found:**
```json
{
    "status": "error",
    "message": "User not found",
    "errors": null
}
```

---

## Integration with Existing Systems

### Chat Integration
When users match, a private chat group is automatically created and both users are added as members. The chat group can be accessed through the existing chat API.

### Notification Integration
Match notifications are automatically sent to both users when a mutual match occurs.

### Payment Integration
Boost purchases are integrated with the existing coin system and wallet functionality.

---

## Rate Limiting
- Swipe endpoints: 100 requests per minute
- Discovery endpoints: 50 requests per minute
- Other endpoints: 200 requests per minute

---

## WebSocket Events
For real-time features, the following WebSocket events are available:
- `match_created`: When a new match is created
- `swipe_received`: When user receives a swipe
- `boost_expired`: When a boost expires

---

## Support
For dating API support and questions:
- Email: dating-support@rougesecret.com
- Documentation: https://docs.rougesecret.com/dating
- Status: https://status.rougesecret.com 