import React, { useState, useEffect } from 'react';
import './FriendProfile.css';
import { 
  FaCamera, 
  FaImage, 
  FaVideo, 
  FaSmile, 
  FaPaperclip, 
  FaArrowLeft, 
  FaEllipsisH,
  FaLock
} from 'react-icons/fa';
import { FiSearch } from 'react-icons/fi';
import { useNavigate, useParams } from 'react-router-dom';
import { authAPI, socialAPI } from '../../utils/api';
import { toast } from 'react-toastify';

import man from '../../assets/man.jpg';
import backgroundImage from '../../assets/background_image.jpg';
import PaymentPopup from '../../layouts/PopUps/PaymentPopup';

const FriendProfile = () => {
  console.log('FriendProfile component mounted');
  
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('posts');
  const [postContent, setPostContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [friends, setFriends] = useState([]);
  const [storeItems, setStoreItems] = useState([]);
  const [userWallet, setUserWallet] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const navigate = useNavigate();
  const { userId } = useParams();

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);

    console.log('FriendProfile useEffect triggered with userId:', userId);
    console.log('Current URL:', window.location.href);

    const fetchUserData = async () => {
      try {
        console.log('Fetching user data for userId:', userId);
        
        // First, get current user to check if this is their own profile
        const currentUserRes = await authAPI.getUserProfile();
        const currentUser = currentUserRes.data;
        console.log('Current user:', currentUser);
        
        // Check if the userId matches current user's ID or username
        if (userId === currentUser.id?.toString() || userId === currentUser.username) {
          console.log('This is own profile, redirecting...');
          // Redirect to own profile page
          navigate('/home/profile', { replace: true });
          return;
        }

        // Fetch the target user's profile
        let targetUser;
        try {
          console.log('Trying to fetch user by username:', userId);
          // Try to fetch by username first
          const userRes = await authAPI.getUserByUsername(userId);
          targetUser = userRes.data;
          console.log('User found by username:', targetUser);
        } catch (error) {
          console.log('Username fetch failed, trying by ID:', userId);
          // If username fails, try by ID
          try {
            const userRes = await authAPI.getUserById(userId);
            targetUser = userRes.data;
            console.log('User found by ID:', targetUser);
          } catch (idError) {
            console.error('User not found by ID either:', idError);
            console.log('Creating mock user for testing...');
            
            // Create a mock user for testing when backend is not available
            targetUser = {
              id: userId,
              username: `user_${userId}`,
              email: `user${userId}@example.com`,
              first_name: `User ${userId}`,
              last_name: 'Test',
              profile_picture: null,
              bio: 'This is a test user profile with some interesting content about their life and interests.',
              location: 'New York, NY',
              website: 'https://example.com',
              is_verified: false,
              is_private: false,
              followers_count: 156,
              following_count: 89,
              posts_count: 23,
              cover_picture: null
            };
            
            console.log('Mock user created:', targetUser);
          }
        }

        setUser(targetUser);
        
        // Check if current user is following this user
        try {
          const followingRes = await authAPI.getFollowing();
          const following = followingRes.data || [];
          setIsFollowing(following.some(f => f.id === targetUser.id || f.username === targetUser.username));
        } catch (error) {
          setIsFollowing(false);
        }

        // Fetch friend's media
        try {
          const mediasRes = await socialAPI.getUserMedias(targetUser.id);
          setPhotos(mediasRes.data.photos || []);
          setVideos(mediasRes.data.videos || []);
        } catch (error) {
          console.log('Error fetching media, using mock data');
          // Create mock photos when backend is not available
          const mockPhotos = [
            { id: 1, url: 'https://via.placeholder.com/300x300/FF6B6B/FFFFFF?text=Photo+1', is_paid: false },
            { id: 2, url: 'https://via.placeholder.com/300x300/4ECDC4/FFFFFF?text=Photo+2', is_paid: true, price: 20 },
            { id: 3, url: 'https://via.placeholder.com/300x300/45B7D1/FFFFFF?text=Photo+3', is_paid: false },
            { id: 4, url: 'https://via.placeholder.com/300x300/96CEB4/FFFFFF?text=Photo+4', is_paid: true, price: 15 },
            { id: 5, url: 'https://via.placeholder.com/300x300/FFEAA7/FFFFFF?text=Photo+5', is_paid: false },
            { id: 6, url: 'https://via.placeholder.com/300x300/DDA0DD/FFFFFF?text=Photo+6', is_paid: false }
          ];
          setPhotos(mockPhotos);
          setVideos([]);
        }

        // Fetch friend's following (for Friend tab)
        try {
          const followingRes = await authAPI.getFollowing(targetUser.id);
          setFriends(followingRes.data || []);
        } catch (error) {
          setFriends([]);
        }

        // Fetch friend's store items
        try {
          if (socialAPI.getUserStorefront) {
            const storeRes = await socialAPI.getUserStorefront(targetUser.id);
            setStoreItems(storeRes.data || []);
          } else {
            setStoreItems([]);
          }
        } catch (error) {
          setStoreItems([]);
        }

        // Fetch current user's wallet for payment checks
        try {
          const walletRes = await authAPI.getWallet();
          setUserWallet(walletRes.data);
        } catch (error) {
          console.error('Error fetching wallet:', error);
        }

        // Fetch user posts
        try {
          const postsRes = await socialAPI.getUserPosts(targetUser.id);
          setPosts(Array.isArray(postsRes.data) ? postsRes.data : []);
        } catch (error) {
          console.error('Error fetching posts:', error);
          // Create mock posts when backend is not available
          const mockPosts = [
            {
              id: 1,
              content: 'This is a test post from the friend profile. It contains some interesting content that users might want to read.',
              created_at: new Date().toISOString(),
              is_paid: false,
              price: 0,
              media: [],
              likes_count: 12,
              comments_count: 3,
              is_liked: false
            },
            {
              id: 2,
              content: 'This is a premium post that requires payment to view.',
              created_at: new Date(Date.now() - 86400000).toISOString(),
              is_paid: true,
              price: 50,
              media: [
                {
                  id: 1,
                  media_type: 'image',
                  media: 'https://via.placeholder.com/400x300/4A90E2/FFFFFF?text=Premium+Content',
                  file: 'https://via.placeholder.com/400x300/4A90E2/FFFFFF?text=Premium+Content'
                }
              ],
              likes_count: 8,
              comments_count: 1,
              is_liked: false
            }
          ];
          setPosts(mockPosts);
        }

      } catch (error) {
        console.error('Error fetching user data:', error);
        toast.error("Failed to load user data");
        navigate('/home/friends');
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [userId, navigate]);

  const handlePostSubmit = () => {
    if (!postContent.trim()) return;
    setPostContent('');
  };

  const handleBack = () => {
    navigate('/home/friends');
  };

  const handleUnlockPhoto = (photo) => {
    setSelectedPhoto(photo);
    setShowPaymentModal(true);
  };

  const handleProceedPayment = () => {
    setShowPaymentModal(false);
    const amount = selectedPhoto ? selectedPhoto.price || 10 : 10;
    const actionType = selectedPhoto ? 'unlock_photo' : 'unlock_post';
    const item = selectedPhoto;
    navigate('/payment', { state: { amount, actionType, item } });
  };

  const handleFollow = async () => {
    if (!user) return;
    
    try {
      if (isFollowing) {
        await authAPI.unfollowUser(user.id);
        setIsFollowing(false);
        toast.success("Unfollowed successfully");
      } else {
        await authAPI.followUser(user.id);
        setIsFollowing(true);
        toast.success("Followed successfully");
      }
    } catch (error) {
      console.error('Error following/unfollowing:', error);
      toast.error("Failed to update follow status");
    }
  };

  const isPostLocked = (post) => {
    return post.is_paid && post.price && post.price > 0;
  };

  const canUnlockPost = (post) => {
    if (!isPostLocked(post)) return false;
    return userWallet && userWallet.balance >= (post.price || 0);
  };

  if (loading) {
    return (
      <div className="loading">
        <h2>Loading profile for user: {userId}</h2>
        <p>Please wait...</p>
        <button onClick={() => navigate('/home/friends')}>Back to Friends</button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="loading">
        <h2>User not found</h2>
        <p>User ID: {userId}</p>
        <p>Current URL: {window.location.href}</p>
        <button onClick={() => navigate('/home/friends')}>Back to Friends</button>
      </div>
    );
  }

  return (
    <div className={`profile-page ${isMobile ? 'mobile-view' : 'web-view'}`}>
      {isMobile && (
        <div className="mobile-header">
          <button className="back-button" onClick={handleBack}>
            <FaArrowLeft />
          </button>
          <div className="search-container">
            <FiSearch className="search-icon" />
            <input type="text" placeholder="Search" className="search-input" />
          </div>
        </div>
      )}
      
      <div 
        className="cover-photo" 
        style={{ 
          backgroundImage: `url(${user.cover_picture || backgroundImage})`,
          backgroundPosition: 'top top',
          backgroundSize: 'cover',
          backgroundRepeat: 'no-repeat'
        }}
      ></div>
      
      <div className="profile-main-content">
        {isMobile ? (
          <div className="mobile-profile-info">
            <div className="profile-picture-container">
              <img
                src={user.profile_picture || man}
                alt="Profile"
                className="main-profile-pic"
              />
            </div>

            <h2 className="mobile-user-name">{user.first_name} {user.last_name}</h2>
            <p className="mobile-friends-count">{user.followers_count || 0} friends</p>

            <div className="mobile-actions">
              <button className="add-story-btn" onClick={handleFollow}>
                {isFollowing ? 'Unfollow' : 'Follow'}
              </button>
              <button className="edit-profile-btn">Message</button>
              <button className="more-options-btn"><FaEllipsisH/></button>
            </div>

            <div className="mobile-tabs">
              <button className={`mobile-tab ${activeTab === 'photos' ? 'active' : ''}`}
                      onClick={() => setActiveTab('photos')}>
                Photos
              </button>
              <button className={`mobile-tab ${activeTab === 'videos' ? 'active' : ''}`}
                      onClick={() => setActiveTab('videos')}>
                Videos
              </button>
              <button className={`mobile-tab ${activeTab === 'friend' ? 'active' : ''}`}
                      onClick={() => setActiveTab('friend')}>
                Friend
              </button>
            </div>

            <div className="mobile-basic-info">
              <h3>Basic Info</h3>
              <div><strong>Bio:</strong> <span>{user.bio || <span style={{color:'#888'}}>No bio added yet.</span>}</span></div>
              <div><strong>Location:</strong> <span>{user.location || <span style={{color:'#888'}}>Not set</span>}</span></div>
              <div><strong>Website:</strong> <span>{user.website ? <a href={user.website} target="_blank" rel="noopener noreferrer">{user.website}</a> : <span style={{color:'#888'}}>No website</span>}</span></div>
            </div>

            <div className="photos-grid-section">
              <h3>Photos</h3>
              <div className="photos-grid">
                {photos.length > 0 ? photos.map((photo, index) => (
                  photo.is_paid ? (
                    <div 
                      key={photo.id || index} 
                      className="photo-grid-item locked"
                      onClick={() => handleUnlockPhoto(photo)}
                    >
                      <img src={photo.url || photo.media} alt={`Locked Photo ${index + 1}`} className="blurred" />
                      <div className="lock-overlay">
                        <FaLock className="lock-icon" />
                        <span>Unlock with coins</span>
                      </div>
                    </div>
                  ) : (
                    <img 
                      key={photo.id || index} 
                      src={photo.url || photo.media} 
                      alt={`Photo ${index + 1}`} 
                      className="photo-grid-item"
                    />
                  )
                )) : <div>No photos uploaded yet.</div>}
              </div>
            </div>

            <div className="post-input-container">
              <img
                  src={user.profile_picture || man}
                  alt="User"
                  className="post-user-img"
              />
              <input
                  type="text"
                  placeholder="What's on your mind?"
                  className="post-input"
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
              />
              <button className="add-post-btn" onClick={handlePostSubmit}>+</button>
            </div>

            <div className="mobile-posts">
              {posts.map(post => (
                  <div className="post-item" key={post.id}>
                    <div className="post-header">
                      <img
                          src={user.profile_picture || man}
                          alt="User"
                          className="post-user-img"
                      />
                      <div>
                        <p className="post-author">
                          {user.first_name} {user.last_name} 
                          {isPostLocked(post) ? (
                            <span className="locked-post-content">
                              🔒 This is a premium post
                            </span>
                          ) : (
                            <span>{post.content}</span>
                          )}
                        </p>
                        <p className="post-date">{post.created_at ? new Date(post.created_at).toLocaleString() : ''}</p>
                      </div>
                      <button className="post-options-btn"><FaEllipsisH/></button>
                    </div>

                    {post.media && Array.isArray(post.media) && post.media.length > 0 && (
                        <div className="post-image-container">
                          {post.media.map((mediaItem, idx) =>
                            mediaItem.media_type === "image" ? (
                              isPostLocked(post) ? (
                                <div key={idx} className="locked-media-container">
                                  <img
                                    src={mediaItem.media || mediaItem.file}
                                    alt="Post content"
                                    className="post-image locked"
                                  />
                                  <div className="lock-overlay">
                                    <FaLock className="lock-icon" />
                                    <div className="lock-info">
                                      <span className="lock-price">
                                        💰 {post.price || 10} coins
                                      </span>
                                      <button 
                                        className="unlock-btn"
                                        onClick={() => handleUnlockPhoto(post)}
                                        disabled={!canUnlockPost(post)}
                                      >
                                        {canUnlockPost(post) ? 'Unlock' : 'Insufficient Coins'}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <img
                                  key={idx}
                                  src={mediaItem.media || mediaItem.file}
                                  alt="Post content"
                                  className="post-image"
                                />
                              )
                            ) : null
                          )}
                        </div>
                    )}
                  </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="profile-info-section">
              <div className="profile-picture-container">
                <img
                    src={user.profile_picture || man}
                    alt="Profile"
                    className="main-profile-pic"
                />
               </div>
              
              <div className="profile-details">
                <h2>{user.first_name} {user.last_name}</h2>
                <p>{user.followers_count || 0} Friends</p>
              </div>
              
              <div className="profile-actions">
                <button className="edit-profile-btn" onClick={handleFollow}>
                  {isFollowing ? 'Unfollow' : 'Add Friend +'}
                </button>
                <button className="share-profile-btn">message</button>
              </div>
            </div>
            
            <div className="profile-nav">
              <button 
                className={`nav-tab ${activeTab === 'posts' ? 'active' : ''}`}
                onClick={() => setActiveTab('posts')}
              >
                Posts
              </button>
              <button 
                className={`nav-tab ${activeTab === 'about' ? 'active' : ''}`}
                onClick={() => setActiveTab('about')}
              >
                About
              </button>
              <button 
                className={`nav-tab ${activeTab === 'photos' ? 'active' : ''}`}
                onClick={() => setActiveTab('photos')}
              >
                Photos
              </button>
              <button 
                className={`nav-tab ${activeTab === 'videos' ? 'active' : ''}`}
                onClick={() => setActiveTab('videos')}
              >
                Videos
              </button>
              <button 
                className={`nav-tab ${activeTab === 'friend' ? 'active' : ''}`}
                onClick={() => setActiveTab('friend')}
              >
                Friend
              </button>
              <button 
                className={`nav-tab ${activeTab === 'storefront' ? 'active' : ''}`}
                onClick={() => setActiveTab('storefront')}
              >
                Storefront
              </button>
            </div>
            
            <div className="profile-content-sections">
              <div className="profile-sidebar">
                <div className="basic-info-box">
                  <h3>Basic Info</h3>
                  <div><strong>Bio:</strong> <span>{user.bio || <span style={{color:'#888'}}>No bio added yet.</span>}</span></div>
                  <div><strong>Location:</strong> <span>{user.location || <span style={{color:'#888'}}>Not set</span>}</span></div>
                  <div><strong>Website:</strong> <span>{user.website ? <a href={user.website} target="_blank" rel="noopener noreferrer">{user.website}</a> : <span style={{color:'#888'}}>No website</span>}</span></div>
                </div>

                <div className="basic-info-box" style={{ marginTop: 10}}>
                  <h3>Photos</h3>
                  <div className="photos-grid-section">
                    <div className="photos-grid">
                      {photos.slice(0, 4).map((photo, index) => (
                        photo.is_paid ? (
                          <div 
                            key={photo.id || index} 
                            className="photo-grid-item locked"
                            onClick={() => handleUnlockPhoto(photo)}
                          >
                            <img src={photo.url || photo.media} alt={`Locked Photo ${index + 1}`} className="blurred" />
                            <div className="lock-overlay">
                              <FaLock className="lock-icon" />
                            </div>
                          </div>
                        ) : (
                          <img 
                            key={photo.id || index} 
                            src={photo.url || photo.media} 
                            alt={`Photo ${index + 1}`} 
                            className="photo-grid-item"
                          />
                        )
                      ))}
                    </div>
                    <button className="see-all-photos-btn">See All Photos</button>
                  </div>
                </div>
              </div>

              <div className="profile-posts-section">
                {activeTab === 'posts' && (
                  <>
                    <div className="create-post-box">
                      <div className="post-input-row">
                        <img src={user.profile_picture || man} alt="User" className="post-user-img" />
                        <input
                          type="text"
                          placeholder="What's on your mind?"
                          value={postContent}
                          onChange={(e) => setPostContent(e.target.value)}
                        />
                      </div>
                      <div className="post-actions-row">
                        <div className="post-attachments">
                          <button className="attachment-btn">
                            <FaImage /> Photo
                          </button>
                          <button className="attachment-btn">
                            <FaVideo /> Video
                          </button>
                          <button className="attachment-btn">
                            <FaSmile /> Feeling
                          </button>
                        </div>
                        <button 
                          className="post-submit-btn"
                          onClick={handlePostSubmit}
                          disabled={!postContent.trim()}
                        >
                          Post
                        </button>
                      </div>
                    </div>

                    <div className="posts-section">
                      <h3>Posts</h3>
                      {posts.length > 0 ? (
                        posts.map(post => (
                          <div className="post-item" key={post.id}>
                            <div className="post-header">
                              <img
                                  src={user.profile_picture || man}
                                  alt="User"
                                  className="post-user-img"
                              />
                              <div>
                                <p className="post-author">
                                  {user.first_name} {user.last_name} 
                                  {isPostLocked(post) ? (
                                    <span className="locked-post-content">
                                      🔒 This is a premium post
                                    </span>
                                  ) : (
                                    <span>{post.content}</span>
                                  )}
                                </p>
                                <p className="post-date">{post.created_at ? new Date(post.created_at).toLocaleString() : ''}</p>
                              </div>
                              <button className="post-options-btn"><FaEllipsisH/></button>
                            </div>

                            {post.media && Array.isArray(post.media) && post.media.length > 0 && (
                              <div className="post-image-container">
                                {post.media.map((mediaItem, idx) =>
                                  mediaItem.media_type === "image" ? (
                                    isPostLocked(post) ? (
                                      <div key={idx} className="locked-media-container">
                                        <img
                                          src={mediaItem.media || mediaItem.file}
                                          alt="Post content"
                                          className="post-image locked"
                                        />
                                        <div className="lock-overlay">
                                          <FaLock className="lock-icon" />
                                          <div className="lock-info">
                                            <span className="lock-price">
                                              💰 {post.price || 10} coins
                                            </span>
                                            <button 
                                              className="unlock-btn"
                                              onClick={() => handleUnlockPhoto(post)}
                                              disabled={!canUnlockPost(post)}
                                            >
                                              {canUnlockPost(post) ? 'Unlock' : 'Insufficient Coins'}
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    ) : (
                                      <img
                                        key={idx}
                                        src={mediaItem.media || mediaItem.file}
                                        alt="Post content"
                                        className="post-image"
                                      />
                                    )
                                  ) : null
                                )}
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        <p className="no-posts">No posts to display yet.</p>
                      )}
                    </div>
                  </>
                )}

                {activeTab === 'photos' && (
                  <div className="photos-section">
                    <h3>Photos</h3>
                    <div className="full-photos-grid">
                      {photos.length > 0 ? photos.map((photo, index) => (
                        photo.is_paid ? (
                          <div 
                            key={photo.id || index} 
                            className="photo-grid-item locked"
                            onClick={() => handleUnlockPhoto(photo)}
                          >
                            <img src={photo.url || photo.media} alt={`Locked Photo ${index + 1}`} className="blurred" />
                            <div className="lock-overlay">
                              <FaLock className="lock-icon" />
                              <span>Unlock with coins</span>
                            </div>
                          </div>
                        ) : (
                          <img 
                            key={photo.id || index} 
                            src={photo.url || photo.media} 
                            alt={`Photo ${index + 1}`} 
                            className="photo-grid-item"
                          />
                        )
                      )) : <div>No photos uploaded yet.</div>}
                    </div>
                  </div>
                )}

                {activeTab === 'videos' && (
                  <div className="videos-section">
                    <h3>Videos</h3>
                    <div className="videos-grid">
                      {videos.length > 0 ? videos.map((video, index) => (
                        <video key={video.id || index} src={video.url || video.media} controls className="video-grid-item" />
                      )) : <div>No videos uploaded yet.</div>}
                    </div>
                  </div>
                )}

                {activeTab === 'friend' && (
                  <div className="friend-section">
                    <h3>Friends</h3>
                    <div className="friends-grid">
                      {friends.length > 0 ? friends.map(friend => (
                        <div className="friend-card" key={friend.id}>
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
                      )) : <div>No friends found.</div>}
                    </div>
                  </div>
                )}

                {activeTab === 'storefront' && (
                  <div className="storefront-section">
                    <h3>Store Items</h3>
                    <div className="store-items">
                      {storeItems.length > 0 ? storeItems.map((item, index) => (
                        <div key={item.id || index} className="store-item">
                          <img src={item.image} alt={item.name} />
                          <h4>{item.name}</h4>
                          <p>{item.description}</p>
                          <span className="price">{item.price} coins</span>
                          <button className="buy-btn">Buy Now</button>
                        </div>
                      )) : <div>No store items available.</div>}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <PaymentPopup
          title="Unlock Premium Photo"
          message="This exclusive photo requires 10 coins to view."
          amount={10}
          onClose={() => setShowPaymentModal(false)}
          onProceed={handleProceedPayment}
        />
      )}
    </div>
  );
};

export default FriendProfile;