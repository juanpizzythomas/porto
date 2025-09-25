import React, { useState, useEffect } from 'react';
import { authAPI } from '../../utils/api';
import { Loading } from '../../layouts/common';
import './Friends.css';

const Friends = () => {
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchFriends = async () => {
      try {
        setLoading(true);
        const response = await authAPI.getFollowers();
        if (response && response.data) {
          setFriends(response.data.followers || []);
        }
      } catch (error) {
        setError('Failed to load friends');
        console.error('Error fetching friends:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchFriends();
  }, []);

  if (loading) {
    return (
      <div className="friends-container">
        <Loading />
      </div>
    );
  }

  if (error) {
    return (
      <div className="friends-container">
        <div className="error-message">
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="friends-container">
      <div className="friends-header">
        <h1>Friends</h1>
        <p>Your connections and followers</p>
      </div>
      
      <div className="friends-content">
        {friends.length === 0 ? (
          <div className="no-friends">
            <p>No friends found. Start connecting with people!</p>
          </div>
        ) : (
          <div className="friends-grid">
            {friends.map((friend) => (
              <div key={friend.id} className="friend-card">
                <img
                  src={friend.profile_picture || `https://ui-avatars.com/api/?name=${friend.username}`}
                  alt={friend.username}
                  className="friend-avatar"
                />
                <div className="friend-info">
                  <h3>{friend.username}</h3>
                  <p>{friend.bio || 'No bio available'}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Friends; 