import React, { useEffect, useState } from "react";
import "./FriendsList.css";
import { Link } from "react-router-dom";
import axios from "axios";
import { BACKEND_URL } from '../../utils/api';
import { toast } from 'react-toastify';
import { 
  FaUserMinus, 
  FaUserPlus, 
  FaSearch, 
  FaUsers, 
  FaUserFriends,
  FaArrowLeft,
  FaHeart,
  FaEye
} from "react-icons/fa";

export default function FriendsList() {
  const [activeTab, setActiveTab] = useState("followers");
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ followers: 0, following: 0 });
  const [error, setError] = useState(null);
  const [processingFollow, setProcessingFollow] = useState(new Set());

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  useEffect(() => {
    fetchFollowData();
  }, []);

  const fetchFollowData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Fetch followers
      const followersResponse = await axios.get(
        `${BACKEND_URL}/auth/followers/`,
        getAuthHeaders()
      );
      
      // Fetch following
      const followingResponse = await axios.get(
        `${BACKEND_URL}/auth/following/`,
        getAuthHeaders()
      );

      const followersData = followersResponse.data.data || [];
      const followingData = followingResponse.data.data || [];
      
      setFollowers(followersData);
      setFollowing(followingData);
      setStats({
        followers: followersData.length,
        following: followingData.length
      });
    } catch (err) {
      console.error("Error fetching follow data:", err);
      setError("Failed to load connections. Please try again.");
      setFollowers([]);
      setFollowing([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUnfollow = async (userId) => {
    if (processingFollow.has(userId)) return;
    
    setProcessingFollow(prev => new Set(prev).add(userId));
    
    try {
      await axios.post(
        `${BACKEND_URL}/auth/unfollow/`,
        { user_id: userId },
        getAuthHeaders()
      );
      
      // Remove from following list
      setFollowing(prev => prev.filter(user => user.id !== userId));
      setStats(prev => ({ ...prev, following: prev.following - 1 }));
      
      toast.success("Unfollowed successfully");
      
    } catch (err) {
      console.error("Error unfollowing user:", err);
      toast.error("Failed to unfollow user");
    } finally {
      setProcessingFollow(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const handleFollow = async (userId) => {
    if (processingFollow.has(userId)) return;
    
    setProcessingFollow(prev => new Set(prev).add(userId));
    
    try {
      await axios.post(
        `${BACKEND_URL}/auth/follow/`,
        { user_id: userId },
        getAuthHeaders()
      );
      
      // Add the user to the following list immediately for better UX
      const userToAdd = followers.find(user => user.id === userId);
      if (userToAdd) {
        setFollowing(prev => [...prev, userToAdd]);
        setStats(prev => ({ ...prev, following: prev.following + 1 }));
      }
      
      toast.success("Followed successfully");
      
      // Also refresh the data to ensure consistency
      setTimeout(() => {
        fetchFollowData();
      }, 500);
      
    } catch (err) {
      console.error("Error following user:", err);
      toast.error("Failed to follow user");
    } finally {
      setProcessingFollow(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const filteredFollowers = followers.filter(user =>
    user.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredFollowing = following.filter(user =>
    user.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const currentList = activeTab === "followers" ? filteredFollowers : filteredFollowing;

  const getProfileImage = (user) => {
    return user.profile_image || 
           user.profile_picture || 
           `https://ui-avatars.com/api/?name=${user.first_name}+${user.last_name}&background=a30046&color=fff&size=128`;
  };

  if (loading) {
    return (
      <div className="friends-page">
        <div className="friends-loading">
          <div className="loading-spinner"></div>
          <p>Loading your connections...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="friends-page">
      {/* Header */}
      <div className="friends-header">
        <div className="friends-header-content">
          <Link to="/home" className="back-button">
            <FaArrowLeft />
          </Link>
          <div className="friends-title-section">
            <h1>Connections</h1>
            <p>Manage your followers and following</p>
          </div>
        </div>
        
        {/* Stats Cards */}
        <div className="friends-stats">
          <div 
            className={`stat-card ${activeTab === "followers" ? "active" : ""}`}
            onClick={() => setActiveTab("followers")}
          >
            <FaUsers className="stat-icon" />
            <div className="stat-info">
              <span className="stat-number">{stats.followers}</span>
              <span className="stat-label">Followers</span>
            </div>
          </div>
          
          <div 
            className={`stat-card ${activeTab === "following" ? "active" : ""}`}
            onClick={() => setActiveTab("following")}
          >
            <FaUserFriends className="stat-icon" />
            <div className="stat-info">
              <span className="stat-number">{stats.following}</span>
              <span className="stat-label">Following</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="friends-search-container">
        <div className="search-wrapper">
          <FaSearch className="search-icon" />
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="friends-search-input"
          />
        </div>
      </div>

      {/* Content */}
      <div className="friends-content">
        {error ? (
          <div className="friends-error">
            <p>{error}</p>
            <button onClick={fetchFollowData} className="retry-button">
              Try Again
            </button>
          </div>
        ) : currentList.length === 0 ? (
          <div className="friends-empty">
            <div className="empty-icon">
              {activeTab === "followers" ? <FaUsers /> : <FaUserFriends />}
            </div>
            <h3>No {activeTab} found</h3>
            <p>
              {activeTab === "followers" 
                ? "You don't have any followers yet. Start posting to attract followers!"
                : "You're not following anyone yet. Discover new people to follow!"
              }
            </p>
          </div>
        ) : (
          <div className="friends-list">
            {currentList.map((user) => (
              <div key={user.id} className="friend-card">
                <div className="friend-avatar-section">
                  <Link to={`/home/profile/${user.id}`} className="friend-avatar-link">
                    <img
                      src={getProfileImage(user)}
                      alt={`${user.first_name} ${user.last_name}`}
                      className="friend-avatar"
                    />
                  </Link>
                  <div className="friend-status">
                    {user.is_online && <div className="online-indicator"></div>}
                  </div>
                </div>
                
                <div className="friend-info">
                  <Link to={`/home/profile/${user.id}`} className="friend-name-link">
                    <h3 className="friend-name">
                      {user.first_name} {user.last_name}
                    </h3>
                    <span className="friend-username">@{user.username}</span>
                  </Link>
                  
                  {user.bio && (
                    <p className="friend-bio">{user.bio}</p>
                  )}
                  
                  <div className="friend-meta">
                    {user.location && (
                      <span className="friend-location">📍 {user.location}</span>
                    )}
                    {user.followers_count !== undefined && (
                      <span className="friend-followers">
                        <FaHeart /> {user.followers_count} followers
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="friend-actions">
                  {activeTab === "following" ? (
                    <button
                      className="unfollow-button"
                      onClick={() => handleUnfollow(user.id)}
                      disabled={processingFollow.has(user.id)}
                    >
                      <FaUserMinus />
                      {processingFollow.has(user.id) ? "..." : "Unfollow"}
                    </button>
                  ) : (
                    // Check if this user is already in the following list
                    following.some(followingUser => followingUser.id === user.id) ? (
                      <button
                        className="unfollow-button"
                        onClick={() => handleUnfollow(user.id)}
                        disabled={processingFollow.has(user.id)}
                      >
                        <FaUserMinus />
                        {processingFollow.has(user.id) ? "..." : "Unfollow"}
                      </button>
                    ) : (
                      <button
                        className="follow-button"
                        onClick={() => handleFollow(user.id)}
                        disabled={processingFollow.has(user.id)}
                      >
                        <FaUserPlus />
                        {processingFollow.has(user.id) ? "..." : "Follow"}
                      </button>
                    )
                  )}
                  
                  <Link 
                    to={`/home/friend-profile/${user.id}`} 
                    className="view-profile-button"
                  >
                    <FaEye />
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}