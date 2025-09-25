import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./StoriesRow.css";
import { socialAPI } from "../../utils/api";
import { toast } from 'react-toastify';

// Import placeholder image
import place_holder from '../../assets/profile-user.png';

export default function StoriesRow() {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStories();
  }, []);

  const fetchStories = async () => {
    try {
      const storiesRes = await socialAPI.getStories();
      const storiesData = storiesRes.data || [];
      
      // Transform API data to match our format
      const transformedStories = storiesData.map(story => ({
        username: story.author_name || story.username,
        profileImage: story.author_profile_picture || `https://ui-avatars.com/api/?name=${story.author_name}&background=a30046&color=fff&size=128`,
        stories: story.media ? [{
          url: story.media,
          duration: 3000,
          time: story.created_at ? new Date(story.created_at).toLocaleString() : "Just now"
        }] : [],
        viewed: story.viewed || false
      }));

      setStories(transformedStories);
    } catch (error) {
      console.error('Error fetching stories:', error);
      // Use mock data when API fails
      setStories([
        {
          username: 'alice',
          profileImage: 'https://randomuser.me/api/portraits/women/1.jpg',
          stories: [
            { url: 'https://picsum.photos/1080/1920?random=1', duration: 2500, time: '12m' },
            { url: 'https://picsum.photos/1080/1921?random=1', duration: 2500, time: '12m' },
          ],
          viewed: false
        },
        {
          username: 'bob',
          profileImage: 'https://randomuser.me/api/portraits/men/2.jpg',
          stories: [
            { url: 'https://picsum.photos/1080/1922?random=2', duration: 2500, time: '20m' },
            { url: 'https://picsum.photos/1080/1923?random=2', duration: 2500, time: '20m' },
            { url: 'https://picsum.photos/1080/1924?random=2', duration: 2500, time: '20m' },
          ],
          viewed: true
        },
        {
          username: 'carol',
          profileImage: 'https://randomuser.me/api/portraits/women/3.jpg',
          stories: [
            { url: 'https://picsum.photos/1080/1925?random=3', duration: 2500, time: '1h' },
            { url: 'https://picsum.photos/1080/1928?random=3', duration: 2500, time: '1h' },
          ],
          viewed: false
        },
        {
          username: 'dave',
          profileImage: 'https://randomuser.me/api/portraits/men/4.jpg',
          stories: [
            { url: 'https://picsum.photos/1080/1926?random=4', duration: 2500, time: '2h' },
            { url: 'https://picsum.photos/1080/1927?random=4', duration: 2500, time: '2h' },
          ],
          viewed: false
        },
        {
          username: 'eve',
          profileImage: 'https://randomuser.me/api/portraits/women/5.jpg',
          stories: [
            { url: 'https://picsum.photos/1080/1929?random=5', duration: 2500, time: '3h' },
            { url: 'https://picsum.photos/1080/1930?random=5', duration: 2500, time: '3h' },
            { url: 'https://picsum.photos/1080/1931?random=5', duration: 2500, time: '3h' },
          ],
          viewed: false
        },
        {
          username: 'frank',
          profileImage: 'https://randomuser.me/api/portraits/men/6.jpg',
          stories: [
            { url: 'https://picsum.photos/1080/1932?random=6', duration: 2500, time: '4h' },
          ],
          viewed: false
        },
        {
          username: 'grace',
          profileImage: 'https://randomuser.me/api/portraits/women/7.jpg',
          stories: [
            { url: 'https://picsum.photos/1080/1933?random=7', duration: 2500, time: '5h' },
            { url: 'https://picsum.photos/1080/1934?random=7', duration: 2500, time: '5h' },
          ],
          viewed: false
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenStory = (idx) => {
    // Open story in new window like chat
    const storyWindow = window.open('/stories-new', '_blank', 'width=1200,height=800,scrollbars=yes,resizable=yes');
    if (storyWindow) {
      storyWindow.focus();
    } else {
      // Fallback to navigate if popup is blocked
      navigate('/stories-new');
    }
  };

  const handleCreateStory = () => {
    // Open story creation in new window
    const storyWindow = window.open('/stories-new', '_blank', 'width=1200,height=800,scrollbars=yes,resizable=yes');
    if (storyWindow) {
      storyWindow.focus();
    } else {
      // Fallback to navigate if popup is blocked
      navigate('/stories-new');
    }
  };

  if (loading) {
    return (
      <div className="stories-row-container">
        <div className="stories-row">
          <div className="story-loading-placeholder">
            <div className="loading-spinner"></div>
            <span>Loading stories...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stories-row-container">
      <div className="stories-row">
        <div 
          className="story-card your-story" 
          onClick={handleCreateStory}
          tabIndex={0}
          role="button"
          aria-label="Create your story"
        >
          <div className="story-avatar">
            <img src={place_holder} alt="You" />
            <span className="story-plus">+</span>
          </div>
          <span className="story-label">Your Story</span>
        </div>
        {stories.map((user, idx) => (
          <div
            className={`story-card ${user.viewed ? 'viewed' : ''}`}
            key={user.username}
            onClick={() => handleOpenStory(idx)}
            tabIndex={0}
            role="button"
            aria-label={`View ${user.username}'s stories`}
          >
            <div className="story-avatar">
              <img src={user.profileImage} alt={user.username} />
              {!user.viewed && <div className="unread-indicator"></div>}
            </div>
            <span className="story-label">{user.username}</span>
          </div>
        ))}
      </div>
    </div>
  );
}