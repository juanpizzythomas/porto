import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Stories from "react-insta-stories";
import CreateStoryPopup from "./CreateStoryPopup";
import "./Story.css";
import { IoArrowBack } from "react-icons/io5";
import { IoMdClose } from "react-icons/io";
import { authAPI, socialAPI } from "../../utils/api";
import { toast } from 'react-toastify';

const Story = () => {
  const navigate = useNavigate();
  const storiesRef = useRef(null);

  const [activeStory, setActiveStory] = useState(null);
  const [showPopup, setShowPopup] = useState(false);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [currentAuthorIndex, setCurrentAuthorIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [followedStories, setFollowedStories] = useState([]);
  const [yourStory, setYourStory] = useState({
    author: "Your Story",
    time: "Add to your story",
    hasContent: false,
    avatar: "https://randomuser.me/api/portraits/men/6.jpg"
  });

  // Mock story content with reliable image URLs
  const storyContents = {
    "Ben Horo": [
      createStoryObject("https://picsum.photos/1080/1920?random=1", "Ben Horo", "2h ago"),
      createStoryObject("https://picsum.photos/1080/1920?random=2", "Ben Horo", "1h ago"),
      createStoryObject("https://picsum.photos/1080/1920?random=3", "Ben Horo", "30m ago")
    ],
    "Ava Thompson": [
      createStoryObject("https://picsum.photos/1080/1920?random=4", "Ava Thompson", "45m ago"),
      createStoryObject("https://picsum.photos/1080/1920?random=5", "Ava Thompson", "30m ago")
    ],
    "Peter Pot": [
      createStoryObject("https://picsum.photos/1080/1920?random=6", "Peter Pot", "1h ago")
    ],
    "Amelie Shiba": [
      createStoryObject("https://picsum.photos/1080/1920?random=7", "Amelie Shiba", "30m ago"),
      createStoryObject("https://picsum.photos/1080/1920?random=8", "Amelie Shiba", "15m ago")
    ],
    "Ethan Reynolds": [
      createStoryObject("https://picsum.photos/1080/1920?random=9", "Ethan Reynolds", "3h ago")
    ]
  };

  useEffect(() => {
    fetchStories();
  }, []);

  const fetchStories = async () => {
    try {
      console.log('Fetching stories from API...');
      const storiesRes = await socialAPI.getStories();
      console.log('Stories API response:', storiesRes);
      
      const stories = storiesRes.data || [];
      console.log('Stories data:', stories);
      
      // Transform API data to match our format
      const transformedStories = stories.map(story => ({
        author: story.author_name || story.username || 'Unknown User',
        time: story.created_at ? new Date(story.created_at).toLocaleString() : "Just now",
        viewed: story.viewed || false,
        avatar: story.author_profile_picture || `https://ui-avatars.com/api/?name=${story.author_name || 'User'}&background=a30046&color=fff&size=128`
      }));

      console.log('Transformed stories:', transformedStories);
      setFollowedStories(transformedStories);
    } catch (error) {
      console.error('Error fetching stories:', error);
      // Use mock data when API fails
      const mockStories = [
        { author: "Ben Horo", time: "2h ago", viewed: false, avatar: "https://randomuser.me/api/portraits/men/1.jpg" },
        { author: "Ava Thompson", time: "45m ago", viewed: true, avatar: "https://randomuser.me/api/portraits/women/2.jpg" },
        { author: "Peter Pot", time: "1h ago", viewed: false, avatar: "https://randomuser.me/api/portraits/men/3.jpg" },
        { author: "Amelie Shiba", time: "30m ago", viewed: false, avatar: "https://randomuser.me/api/portraits/women/4.jpg" },
        { author: "Ethan Reynolds", time: "3h ago", viewed: false, avatar: "https://randomuser.me/api/portraits/men/5.jpg" }
      ];
      console.log('Using mock stories:', mockStories);
      setFollowedStories(mockStories);
    } finally {
      setLoading(false);
    }
  };

  function createStoryObject(url, author, time) {
    return {
      url,
      header: {
        heading: author,
        subheading: `Posted ${time}`,
        profileImage: `https://randomuser.me/api/portraits/${author.includes("Ava") || author.includes("Amelie") ? "women" : "men"}/${author.length}.jpg`
      },
      type: 'image',
      styles: { width: '100%', height: '100%', objectFit: 'cover' }
    };
  }

  const handleStoryClick = (author, index) => {
    console.log('Story clicked:', author, index);
    if (!storyContents[author]) {
      console.log('No story content found for:', author);
      return;
    }
    
    setActiveStory(storyContents[author]);
    setCurrentStoryIndex(0);
    setCurrentAuthorIndex(index);
    setIsPaused(false);

    if (index >= 0) {
      const updatedStories = [...followedStories];
      updatedStories[index].viewed = true;
      setFollowedStories(updatedStories);
    }
  };

  const handleAddStory = (newStory) => {
    console.log('Adding new story:', newStory);
    setYourStory(prev => ({ ...prev, hasContent: true }));
    setShowPopup(false);
    toast.success("Story created successfully!");
  };

  const handleStoryEnd = (storyIndex, allEnded) => {
    console.log('Story ended:', storyIndex, allEnded);
    if (!allEnded) {
      setCurrentStoryIndex(storyIndex + 1);
    } else if (currentAuthorIndex < followedStories.length - 1) {
      const nextIndex = currentAuthorIndex + 1;
      const nextAuthor = followedStories[nextIndex].author;
      if (storyContents[nextAuthor]) {
        setCurrentAuthorIndex(nextIndex);
        setActiveStory(storyContents[nextAuthor]);
        setCurrentStoryIndex(0);
        const updatedStories = [...followedStories];
        updatedStories[nextIndex].viewed = true;
        setFollowedStories(updatedStories);
      }
    } else {
      setActiveStory(null);
    }
  };

  const handlePrevious = (e) => {
    e.stopPropagation();
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1);
    } else if (currentAuthorIndex > 0) {
      const prevIndex = currentAuthorIndex - 1;
      const prevAuthor = followedStories[prevIndex].author;
      if (storyContents[prevAuthor]) {
        setCurrentAuthorIndex(prevIndex);
        setActiveStory(storyContents[prevAuthor]);
        setCurrentStoryIndex(storyContents[prevAuthor].length - 1);
      }
    }
  };

  const handleNext = (e) => {
    e.stopPropagation();
    storiesRef.current?.next();
  };

  const getNextStoryPreview = () => {
    if (currentAuthorIndex < followedStories.length - 1) {
      const nextAuthor = followedStories[currentAuthorIndex + 1].author;
      const nextStories = storyContents[nextAuthor];
      if (nextStories && nextStories.length > 0) {
        return nextStories[0].url;
      }
    }
    return null;
  };

  const getPreviousStoryPreview = () => {
    if (currentAuthorIndex > 0) {
      const prevAuthor = followedStories[currentAuthorIndex - 1].author;
      const prevStories = storyContents[prevAuthor];
      if (prevStories && prevStories.length > 0) {
        return prevStories[0].url;
      }
    }
    return null;
  };

  const handlePause = () => {
    setIsPaused(!isPaused);
    if (storiesRef.current) {
      if (isPaused) {
        storiesRef.current.play();
      } else {
        storiesRef.current.pause();
      }
    }
  };

  if (loading) {
    return (
      <div className="story-page-container">
        <div className="story-sidebar">
          <div className="story-loading">
            <div className="loading-spinner"></div>
            <p>Loading stories...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="story-page-container">
      <div className="story-sidebar">
        <div className="sidebar-header">
          <button className="back-button" onClick={() => navigate(-1)}>
            <IoArrowBack size={20} />
          </button>
          <h2>Stories</h2>
        </div>

        <div className="story-section">
          <div className="story-section-header">
            <span className="story-section-title">Settings</span>
            <span className="story-section-title">Archives</span>
          </div>
          <hr className="story-divider" />

          <h3 className="story-subtitle">Your Story</h3>
          <div
            className={`your-story-item ${!yourStory.hasContent ? 'empty' : ''}`}
            onClick={() => yourStory.hasContent ? handleStoryClick(yourStory.author, -1) : setShowPopup(true)}
          >
            <div className="story-avatar-container">
              <div className="story-avatar" style={{ backgroundImage: `url(${yourStory.avatar})` }}>
                {!yourStory.hasContent && <span className="add-icon">+</span>}
              </div>
            </div>
            <div className="story-info">
              <div className="story-author">{yourStory.author}</div>
              <div className="story-time">{yourStory.hasContent ? `Added ${yourStory.time}` : yourStory.time}</div>
            </div>
          </div>
        </div>

        <div className="story-section">
          <h3 className="story-subtitle">Followed Stories</h3>
          {followedStories.length > 0 ? (
            followedStories.map((story, index) => (
              <div
                key={index}
                className={`followed-story-item ${story.viewed ? 'viewed' : ''}`}
                onClick={() => handleStoryClick(story.author, index)}
              >
                <div className="story-avatar-container">
                  <div className="story-avatar" style={{ backgroundImage: `url(${story.avatar})` }}>
                    {!story.viewed && <div className="unread-indicator"></div>}
                  </div>
                </div>
                <div className="story-info">
                  <div className="story-author">{story.author}</div>
                  <div className="story-time">{story.time}</div>
                </div>
              </div>
            ))
          ) : (
            <div className="no-stories">
              <p>No stories available</p>
            </div>
          )}
        </div>
      </div>

      <div className="story-main-content">
        {activeStory ? (
          <div className="fixed-story-container">
            <div className="story-navigation-left" onClick={handlePrevious}>
              {getPreviousStoryPreview() && (
                <div className="story-preview" style={{ backgroundImage: `url(${getPreviousStoryPreview()})` }}></div>
              )}
            </div>

            <div className="story-viewer-container" onClick={handlePause}>
              <Stories
                ref={storiesRef}
                stories={activeStory}
                defaultInterval={3000}
                width="100%"
                height="100%"
                onStoryEnd={handleStoryEnd}
                currentIndex={currentStoryIndex}
                onAllStoriesEnd={() => setActiveStory(null)}
                storyStyles={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
                header={activeStory && activeStory[0] && activeStory[0].header ? {
                  heading: activeStory[0].header.heading,
                  subheading: activeStory[0].header.subheading,
                  profileImage: activeStory[0].header.profileImage
                } : undefined}
              />
            </div>

            <div className="story-navigation-right" onClick={handleNext}>
              {getNextStoryPreview() && (
                <div className="story-preview" style={{ backgroundImage: `url(${getNextStoryPreview()})` }}></div>
              )}
            </div>

            <button className="close-button" onClick={() => setActiveStory(null)}>
              <IoMdClose size={24} />
            </button>
          </div>
        ) : (
          <div className="story-placeholder">
            <h3>Select a story to view</h3>
            <p>Click on any story from the sidebar to start viewing</p>
          </div>
        )}
      </div>

      <CreateStoryPopup
        isOpen={showPopup}
        onClose={() => setShowPopup(false)}
        onSubmit={handleAddStory}
      />
    </div>
  );
};

export default Story;