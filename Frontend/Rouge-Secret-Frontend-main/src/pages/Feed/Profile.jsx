import React, { useState, useEffect } from "react";
import { authAPI, socialAPI } from "../../utils/api";
import { toast } from "react-toastify";
import './Profile.css';
import { FaCamera, FaArrowLeft, FaEllipsisH, FaHeart, FaBookOpen, FaCalendar, FaComments, FaHome, FaStore } from 'react-icons/fa';
import { FiSearch } from 'react-icons/fi';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { FaRegCommentDots, FaUsers, FaRegHeart } from "react-icons/fa";
import man from '../../assets/man.jpg';
import placeholderCover from '../../assets/background_image.jpg'; // Use a real placeholder cover image
import { BACKEND_URL } from '../../layouts/theme';
import CreatePost from "../Feed/CreatePost"; // <-- Import CreatePost

// Demo products for My Storefront tab fallback
const demoProducts = [
  {
    id: 1,
    name: 'Demo Product 1',
    price: '$19.99',
    image: 'https://via.placeholder.com/100',
    description: 'A sample product for demo purposes.'
  },
  {
    id: 2,
    name: 'Demo Product 2',
    price: '$29.99',
    image: 'https://via.placeholder.com/100',
    description: 'Another sample product for demo.'
  }
];

const Profile = () => {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('posts');
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [showCommentsModal, setShowCommentsModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showAddStoryModal, setShowAddStoryModal] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [friendsCount, setFriendsCount] = useState(0);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [coverPhoto, setCoverPhoto] = useState(placeholderCover);
  const [commentInputs, setCommentInputs] = useState({});
  const [showCommentsFor, setShowCommentsFor] = useState(null);
  const [postComments, setPostComments] = useState({});
  const [loadingComments, setLoadingComments] = useState({});
  const [storeItems, setStoreItems] = useState([]);
  const navigate = useNavigate();

  // Define functions at the top level of the component
  const fetchUserPosts = async () => {
    if (!user?.id) {
      console.log('User ID not available yet, skipping posts fetch');
      console.log(user);
      return;
    }
    setLoading(true);
    try {
      const postsRes = await socialAPI.getUserPosts(user.id);
      setPosts(Array.isArray(postsRes.data.data.posts) ? postsRes.data.data.posts : []);
    } catch (error) {
      setPosts([]);
      toast.error("Failed to load posts");
    }
    setLoading(false);
  };

  const fetchUserMedias = async () => {
    try {
      const mediasRes = await socialAPI.getUserMedias();
      setPhotos(mediasRes.data.data.photos || []);
      setVideos(mediasRes.data.data.videos || []);
    } catch (error) {
      setPhotos([]);
      setVideos([]);
      toast.error("Failed to load media");
    }
  };

  const fetchFollowInfo = async () => {
    try {
      const followingRes = await authAPI.getFollowing();
      setFriendsCount((followingRes.data.data || []).length);
    } catch (error) {
      setFriendsCount(0);
      toast.error("Failed to load follow info");
    }
  };

  const fetchStoreItems = async () => {
    try {
      // Try to fetch store items if the API exists
      if (socialAPI.getUserStorefront) {
        const storeRes = await socialAPI.getUserStorefront();
        setStoreItems(storeRes.data.data || []);
      } else {
        setStoreItems([]);
      }
    } catch (error) {
      setStoreItems([]);
      console.log("Storefront API not available or failed");
    }
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);

    const fetchUserData = async () => {
      try {
        const userRes = await authAPI.getUserProfile();
        setUser(userRes.data.data);
        setCoverPhoto(userRes.data.data.cover_picture || placeholderCover);
      } catch (error) {
        setUser(null);
        setCoverPhoto(placeholderCover);
        toast.error("Failed to load user data");
      }
    };

    fetchUserData();
    setLoading(false);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fetch posts and media after user data is loaded
  useEffect(() => {
    if (user) {
      fetchUserPosts();
      fetchUserMedias();
      fetchFollowInfo();
      fetchStoreItems();
    }
  }, [user]);

  // Handle new post creation
  const handlePostCreated = (newPost) => {
    setPosts(prev => [newPost, ...prev]);
    setShowCreatePost(false);
  };

  const handleBack = () => navigate('/home/feed');

  // Modal components
  const LikesModal = () => (
    <div className="modal-overlay" onClick={() => setShowLikesModal(false)}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h3>Likes</h3>
        <ul>
          <li>John Doe</li>
          <li>Jane Smith</li>
        </ul>
        <button onClick={() => setShowLikesModal(false)}>Close</button>
      </div>
    </div>
  );

  const CommentsModal = () => (
    <div className="modal-overlay" onClick={() => setShowCommentsModal(false)}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h3>Comments</h3>
        <ul>
          <li><b>Alice:</b> Nice pic!</li>
          <li><b>Mark:</b> Looks great!</li>
        </ul>
        <input type="text" placeholder="Add a comment..." style={{ width: '100%', marginTop: 8 }} />
        <button onClick={() => setShowCommentsModal(false)}>Close</button>
      </div>
    </div>
  );

  // Edit Profile Modal
  const EditProfileModal = () => {
    // Only include fields that exist in your backend user model
    const [form, setForm] = useState({
      username: user?.username || "",
      bio: user?.bio || "",
      location: user?.location || "",
      website: user?.website || "",
    });
    const [profileImageFile, setProfileImageFile] = useState(null);
    const [coverPictureFile, setCoverPictureFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Update form when user data changes
    useEffect(() => {
      if (user) {
        setForm({
          username: user.username || "",
          bio: user.bio || "",
          location: user.location || "",
          website: user.website || "",
        });
      }
    }, [user]);

    const handleChange = (e) => {
      const { name, value, files } = e.target;
      if (name === "profile_picture" && files && files[0]) {
        setProfileImageFile(files[0]);
      } else if (name === "cover_picture" && files && files[0]) {
        setCoverPictureFile(files[0]);
      } else {
        setForm({ ...form, [name]: value });
      }
    };

    const handleSubmit = async (e) => {
      e.preventDefault();
      setSubmitting(true);
      const formData = new FormData();
      // Only append fields that exist in backend
      formData.append("bio", form.bio);
      formData.append("location", form.location);
      formData.append("website", form.website);
      if (profileImageFile) formData.append("profile_picture", profileImageFile);
      if (coverPictureFile) formData.append("cover_picture", coverPictureFile);

      try {
        // Update user profile
        await authAPI.updateUserProfile(formData);
        
        // Always fetch the latest user data after update
        const userRes = await authAPI.getUserProfile();
        setUser(userRes.data.data);
        setCoverPhoto(userRes.data.data.cover_picture || placeholderCover);
        setShowEditProfileModal(false);
        toast.success("Profile updated successfully!");
      } catch (err) {
        toast.error(err?.response?.data?.message || "Failed to update profile");
      }
      setSubmitting(false);
    };

    return (
      <div className="modal-overlay" onClick={() => setShowEditProfileModal(false)}>
        <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
          <h3>Edit Profile</h3>
          <form onSubmit={handleSubmit} className="edit-profile-form">
            <div style={{ textAlign: "center", marginBottom: 16, position: "relative" }}>
              {/* Cover Photo Upload */}
              <label htmlFor="cover_picture" style={{ cursor: "pointer", display: "block", marginBottom: 12, position: "relative" }}>
                <img
                  src={
                    coverPictureFile
                      ? URL.createObjectURL(coverPictureFile)
                      : user?.cover_picture || coverPhoto || placeholderCover
                  }
                  alt="Cover"
                  style={{ width: "100%", height: 110, objectFit: "cover", borderRadius: 10, border: "2px solid #eee" }}
                />
                <input
                  type="file"
                  id="cover_picture"
                  name="cover_picture"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={handleChange}
                />
                {/* Profile Photo Upload - absolute center over cover */}
                <label htmlFor="profile_picture" style={{
                  cursor: "pointer",
                  position: "absolute",
                  left: "50%",
                  bottom: -40,
                  transform: "translateX(-50%)",
                  display: "inline-block",
                  zIndex: 2,
                }}>
                  <img
                    src={
                      profileImageFile
                        ? URL.createObjectURL(profileImageFile)
                        : user?.profile_picture || man
                    }
                    alt="Profile"
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: "50%",
                      objectFit: "cover",
                      border: "3px solid #fff",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.10)",
                      background: "#fff"
                    }}
                  />
                  <input
                    type="file"
                    id="profile_picture"
                    name="profile_picture"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={handleChange}
                  />
                </label>
              </label>
              <div style={{ height: 40 }} /> {/* Spacer for profile image overlap */}
            </div>
            <input
              type="text"
              name="username"
              placeholder="Username"
              value={form.username}
              onChange={handleChange}
              style={{ width: "100%", marginBottom: 10, padding: 8, borderRadius: 6, border: "1px solid #eee" }}
            />
            <textarea
              name="bio"
              placeholder="Bio"
              value={form.bio}
              onChange={handleChange}
              rows={2}
              style={{ width: "100%", marginBottom: 10, padding: 8, borderRadius: 6, border: "1px solid #eee" }}
            />
            <input
              type="text"
              name="location"
              placeholder="Location"
              value={form.location}
              onChange={handleChange}
              style={{ width: "100%", marginBottom: 10, padding: 8, borderRadius: 6, border: "1px solid #eee" }}
            />
            <input
              type="text"
              name="website"
              placeholder="Website"
              value={form.website}
              onChange={handleChange}
              style={{ width: "100%", marginBottom: 16, padding: 8, borderRadius: 6, border: "1px solid #eee" }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" onClick={() => setShowEditProfileModal(false)} style={{ padding: "8px 16px", borderRadius: 6, border: "none", background: "#eee" }}>
                Cancel
              </button>
              <button type="submit" style={{ padding: "8px 16px", borderRadius: 6, border: "none", background: "#1877f2", color: "#fff" }} disabled={submitting}>
                {submitting ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // Add similar modals for AddStory, Photo, Video, Friend, Storefront if needed

  if (loading || !user) return <div className="loading">Loading profile...</div>;

  // Mobile Tabs Content
  const renderMobileTabContent = () => {
    switch (activeTab) {
      case 'photos':
        return (
          <div className="photos-grid-section">
            <h3>Photos</h3>
            <div className="photos-grid">
              {photos.length > 0 ? photos.map((photo, idx) => (
                <img key={photo.id || idx} src={photo.url} alt={`Photo ${idx + 1}`} className="photo-grid-item" onClick={() => setShowPhotoModal(true)} />
              )) : <div>No photos uploaded yet.</div>}
            </div>
          </div>
        );
      case 'videos':
        return (
          <div className="videos-section">
            <h3>Videos</h3>
            <div className="videos-grid">
              {videos.length > 0 ? videos.map((video, idx) => (
                <video key={video.id || idx} src={video.url} controls className="video-grid-item" />
              )) : <div>No videos uploaded yet.</div>}
            </div>
          </div>
        );
      case 'friend':
        return (
          <div className="friend-section">
            <h3>Friends</h3>
            <FriendsListOnlyFollowing />
          </div>
        );
      default:
        return null;
    }
  };

  // Web Tabs Content
  const renderWebTabContent = () => {
    switch (activeTab) {
      case 'posts':
        return (
          <>
            {/* Create Post Box (keep your modal logic as is) */}
            <div className="create-post-box">
              <img
                src={user.profile_picture || man}
                alt="Your avatar"
                className="post-user-img"
                style={{ marginRight: 12 }}
              />
              <button
                className="create-post-btn"
                onClick={() => setShowCreatePost(true)}
              >
                What's on your mind?
              </button>
            </div>
            {showCreatePost && (
              <div className="modal-overlay" onClick={() => setShowCreatePost(false)}>
                <div className="modal-content" onClick={e => e.stopPropagation()}>
                  <CreatePost
                    user={user}
                    onClose={() => setShowCreatePost(false)}
                    onPostCreated={handlePostCreated}
                  />
                </div>
              </div>
            )}

            {/* Posts Feed */}
            <div className="posts-section">
              <h3>Posts</h3>
              {posts.length > 0 ? (
                <div className="profile-posts-list">
                  {posts.map(post => {
                    const locked = post.is_paid && (!post.payments || post.payments.length === 0);
                    return (
                      <div className="profile-post-item post" key={post.id}>
                        <div className="post-header">
                          <img
                            src={user.profile_picture || man}
                            alt={user.username}
                            className="user-avatar"
                            style={{ width: 46, height: 46 }}
                          />
                          <div>
                            <strong>{user.username}</strong>
                            <div className="time">
                              {post.created_at
                                ? (post.created_at.includes("T")
                                  ? post.created_at.split("T")[0]
                                  : post.created_at.split(" ")[0])
                                : ""}
                            </div>
                          </div>
                        </div>
                        {/* Images */}
                        {post.media && Array.isArray(post.media) && post.media.length > 0 && (
                          <div className="post-images" data-count={post.media.length}>
                            {post.media
                              .filter(mediaItem => mediaItem.media_type === "image")
                              .slice(0, 4)
                              .map((mediaItem, idx, arr) => {
                                // If this is the 4th image and there are more, show overlay
                                if (idx === 3 && post.media.filter(m => m.media_type === "image").length > 4) {
                                  return (
                                    <div key={mediaItem.id || idx} className="post-image-more" style={{ position: "relative", display: "inline-block" }}>
                                      <img src={mediaItem.media || mediaItem.file} alt="Post content" className="post-image" />
                                      <div style={{
                                        position: "absolute",
                                        top: 0, left: 0, right: 0, bottom: 0,
                                        background: "rgba(0,0,0,0.55)",
                                        color: "#fff",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: 32,
                                        fontWeight: 700,
                                        borderRadius: 8
                                      }}>
                                        +{post.media.filter(m => m.media_type === "image").length - 4}
                                      </div>
                                    </div>
                                  );
                                }
                                return (
                                  <img key={mediaItem.id || idx} src={mediaItem.media || mediaItem.file} alt="Post content" className="post-image" />
                                );
                              })}
                          </div>
                        )}
                        <p style={{ filter: locked ? "blur(4px)" : "none" }}>{post.content}</p>
                        <div className="post-actions">
                          <div
                            className="post-icons like"
                            style={{ cursor: "pointer", color: post.is_liked_by_user ? "#e25555" : "#888" }}
                            onClick={() => handleReact(post.id, post.is_liked_by_user)}
                          >
                            {post.is_liked_by_user ? <FaHeart /> : <FaRegHeart />}
                            <span className="like-count">
                              {post.reactions_count || 0}
                            </span>
                          </div>
                          <div
                            className="post-icons"
                            style={{ cursor: "pointer" }}
                            onClick={() => handleOpenComments(post.id)}
                          >
                            <FaRegCommentDots />
                            <span className="count">
                              {post.comments_count || 0}
                            </span>
                          </div>
                        </div>
                        <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
                          <input
                            type="text"
                            placeholder="Add a comment..."
                            value={commentInputs[post.id] || ""}
                            onChange={e => handleCommentChange(post.id, e.target.value)}
                            data-post-id={post.id}
                            style={{
                              width: "70%",
                              borderRadius: 18,
                              border: "1px solid #eee",
                              padding: "8px 14px",
                              fontSize: 15,
                              background: "#f8f9fa"
                            }}
                          />
                          <button
                            onClick={() => handleCommentSubmit(post.id)}
                            disabled={!commentInputs[post.id] || !commentInputs[post.id].trim()}
                            style={{
                              padding: "6px 18px",
                              borderRadius: 18,
                              background: "#1877f2",
                              color: "#fff",
                              border: "none",
                              fontWeight: 500,
                              fontSize: 15,
                              cursor: "pointer",
                              opacity: (!commentInputs[post.id] || !commentInputs[post.id].trim()) ? 0.6 : 1
                            }}
                            type="button"
                          >
                            Comment
                          </button>
                        </div>
                        {showCommentsFor === post.id && (
                          <div
                            className="modal-overlay"
                            style={{
                              position: "fixed",
                              top: 0, left: 0, right: 0,
                              bottom: 0,
                              background: "rgba(0,0,0,0.35)",
                              zIndex: 1000,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center"
                            }}
                            onClick={() => setShowCommentsFor(null)}
                          >
                            <div
                              className="comments-modal"
                              style={{
                                background: "#fff",
                                borderRadius: 12,
                                maxWidth: 420,
                                width: "90%",
                                maxHeight: "70vh",
                                overflowY: "auto",
                                boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
                                padding: 24,
                                position: "relative"
                              }}
                              onClick={e => e.stopPropagation()}
                            >
                              <button
                                style={{
                                  position: "absolute",
                                  top: 10,
                                  right: 16,
                                  background: "none",
                                  border: "none",
                                  fontSize: 24,
                                  cursor: "pointer",
                                  color: "#888"
                                }}
                                onClick={() => setShowCommentsFor(null)}
                                aria-label="Close"
                              >
                                &times;
                              </button>
                              <h3 style={{ margin: "0 0 16px 0", fontWeight: 600, fontSize: 20 }}>Comments</h3>
                              {loadingComments[post.id] ? (
                                <div style={{ color: "#888", textAlign: "center", marginTop: 24 }}>Loading comments...</div>
                              ) : postComments[post.id]?.length > 0 ? (
                                postComments[post.id].map((c, idx) => (
                                  <div
                                    key={c.id || idx}
                                    style={{
                                      display: "flex",
                                      alignItems: "flex-start",
                                      gap: 12,
                                      marginBottom: 18,
                                      borderBottom: "1px solid #f0f0f0",
                                      paddingBottom: 10
                                    }}
                                  >
                                    <img
                                      src={c.author?.profile_picture || man}
                                      alt={c.author?.username || "User"}
                                      style={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: "50%",
                                        objectFit: "cover",
                                        border: "1px solid #eee"
                                      }}
                                      onError={e => { e.target.src = man; }}
                                    />
                                    <div>
                                      <div style={{ fontWeight: 500, fontSize: 15 }}>
                                        {c.author?.username || "John Doe"}
                                      </div>
                                      <div style={{ fontSize: 14, color: "#444", margin: "2px 0 4px 0" }}>
                                        {c.comment}
                                      </div>
                                      <div style={{ fontSize: 12, color: "#888" }}>
                                        {c.created_at ? new Date(c.created_at).toLocaleString() : ""}
                                      </div>
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div style={{ color: "#888", textAlign: "center", marginTop: 24 }}>No comments yet.</div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="no-posts">No posts to display yet.</p>
              )}
            </div>
          </>
        );
      case 'about':
        return (
          <div className="about-section improved-about-section">
            <div className="about-cards-grid">
              <div className="about-card">
                <FaBookOpen className="about-icon" />
                <div>
                  <strong>Bio:</strong>
                  <div className="about-value">{user.bio || "No bio added yet."}</div>
                </div>
              </div>
              <div className="about-card">
                <FaCalendar className="about-icon" />
                <div>
                  <strong>Education:</strong>
                  <div className="about-value">{user.education || "Not set"}</div>
                </div>
              </div>
              <div className="about-card">
                <FaHome className="about-icon" />
                <div>
                  <strong>Location:</strong>
                  <div className="about-value">{user.location || "Not set"}</div>
                </div>
              </div>
              <div className="about-card">
                <FaStore className="about-icon" />
                <div>
                  <strong>Website:</strong>
                  <div className="about-value">
                    {user.website ? (
                      <a href={user.website} target="_blank" rel="noopener noreferrer">{user.website}</a>
                    ) : "No website"}
                  </div>
                </div>
              </div>
              <div className="about-card">
                <FaHeart className="about-icon" />
                <div>
                  <strong>Interests:</strong>
                  <div className="about-value">{user.interests || "Not set"}</div>
                </div>
              </div>
              <div className="about-card">
                <FaComments className="about-icon" />
                <div>
                  <strong>Contact:</strong>
                  <div className="about-value">{user.email || "Not public"}</div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'photos':
        return (
          <div className="photos-section">
            <h3>Photos</h3>
            <div className="photos-grid">
              {photos.length > 0 ? photos.map((photo, idx) => (
                <img key={idx} src={photo.url} alt={`Photo ${idx + 1}`} className="photo-grid-item" />
              )) : <div>No photos uploaded yet.</div>}
            </div>
          </div>
        );
      case 'videos':
        return (
          <div className="videos-section">
            <h3>Videos</h3>
            <div className="videos-grid">
              {videos.length > 0 ? videos.map((video, idx) => (
                <video key={idx} src={video.url} controls className="video-grid-item" />
              )) : <div>No videos uploaded yet.</div>}
            </div>
          </div>
        );
      case 'friend':
        // Show only the "following" list (people I follow) using FriendsList logic
        return (
          <div className="friend-section">
            <h3>Friends</h3>
            <FriendsListOnlyFollowing />
          </div>
        );
      case 'storefront':
        return (
          <div className="storefront-section">
            <h3>My Storefront</h3>
            <div className="store-items">
              {storeItems.length > 0 ? storeItems.map((product, idx) => (
                <div className="store-item" key={product.id || idx}>
                  <img src={product.img || product.image || 'https://via.placeholder.com/100'} alt={product.name} />
                  <p style={{ fontWeight: 600 }}>{product.name}</p>
                  <p style={{ color: '#1877f2', margin: 0 }}>{product.price}</p>
                  <button className="buy-btn">View</button>
                </div>
              )) : <div>No products found.</div>}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const handleReact = async (postId, alreadyLiked) => {
    try {
      console.log('Reacting to post:', postId, 'alreadyLiked:', alreadyLiked);
      const response = await socialAPI.reactToPost(postId, { like: !alreadyLiked });
      console.log('Reaction response:', response);
      await fetchUserPosts();
      toast.success(alreadyLiked ? "Post unliked" : "Post liked");
    } catch (err) {
      console.error('Reaction error:', err);
      toast.error(err?.response?.data?.message || "Failed to react to post");
    }
  };

  const handleCommentChange = (postId, value) => {
    setCommentInputs((prev) => ({ ...prev, [postId]: value }));
  };

  const handleCommentSubmit = async (postId) => {
    try {
      await socialAPI.commentPost(postId, commentInputs[postId]);
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
      await fetchUserPosts();
      // Refresh comments if modal is open
      if (showCommentsFor === postId) {
        await fetchPostComments(postId);
      }
    } catch (err) {
      toast.error("Failed to add comment");
    }
  };

  const fetchPostComments = async (postId) => {
    setLoadingComments(prev => ({ ...prev, [postId]: true }));
    try {
      const response = await socialAPI.getPostDetails(postId);
      console.log('Post details response:', response);
      console.log('Post data:', response.data.data);
      
      // Try different possible field names for comments
      let comments = response.data.data.comments || [];
      if (!comments.length) {
        comments = response.data.data.comment || [];
      }
      if (!comments.length) {
        // Check if comments are nested differently
        const postData = response.data.data;
        console.log('All available fields:', Object.keys(postData));
        for (const key of Object.keys(postData)) {
          if (key.toLowerCase().includes('comment')) {
            console.log(`Found comment-related field: ${key}`, postData[key]);
            if (Array.isArray(postData[key])) {
              comments = postData[key];
              break;
            }
          }
        }
      }
      
      console.log('Comments found:', comments);
      setPostComments(prev => ({ ...prev, [postId]: comments }));
    } catch (error) {
      console.error('Failed to fetch comments:', error);
      setPostComments(prev => ({ ...prev, [postId]: [] }));
    }
    setLoadingComments(prev => ({ ...prev, [postId]: false }));
  };

  const handleOpenComments = async (postId) => {
    setShowCommentsFor(postId);
    if (!postComments[postId]) {
      await fetchPostComments(postId);
    }
  };

  return (
    <div className={`profile-page ${isMobile ? 'mobile-view' : 'web-view'}`}>
      {isMobile && (
        <div className="mobile-header">
          <button className="back-button" onClick={handleBack}><FaArrowLeft /></button>
          <div className="search-container">
            <FiSearch className="search-icon" />
            <input type="text" placeholder="Search" className="search-input" />
          </div>
        </div>
      )}

      {/* Cover Photo */}
      <div
        className="cover-photo"
        style={{
          backgroundImage: `url(${coverPhoto || placeholderCover})`,
          backgroundPosition: 'center center',
          backgroundSize: 'cover',
          backgroundRepeat: 'no-repeat',
          minHeight: 220,
          borderRadius: 12,
          marginBottom: 0,
          position: 'relative'
        }}
      >
        <button
          className="add-photo-btn"
          style={{
            position: 'absolute',
            right: 18,
            bottom: 18,
            background: '#fff',
            borderRadius: '50%',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            border: 'none',
            padding: 10,
            cursor: 'pointer'
          }}
          onClick={() => setShowPhotoModal(true)}
          title="Change cover photo"
        >
          <FaCamera color="#1877f2" />
        </button>
      </div>

      <div className="profile-main-content">
        {isMobile ? (
          // ...existing mobile layout...
          <div className="mobile-profile-info">
            <div className="profile-picture-container">
              <img src={user.profile_picture} alt="Profile" className="main-profile-pic" />
            </div>
            <h2 className="mobile-user-name">{user.username}</h2>
            <p className="mobile-friends-count">{friendsCount} friends</p>
            <div className="mobile-actions">
              <button className="add-story-btn" onClick={() => setShowAddStoryModal(true)}>+ Add to story</button>
              <button className="edit-profile-btn" onClick={() => setShowEditProfileModal(true)}>Edit Profile</button>
              <button className="more-options-btn"><FaEllipsisH /></button>
            </div>
            <div className="mobile-tabs">
              <button className={`mobile-tab ${activeTab === 'photos' ? 'active' : ''}`} onClick={() => setActiveTab('photos')}>Photos</button>
              <button className={`mobile-tab ${activeTab === 'videos' ? 'active' : ''}`} onClick={() => setActiveTab('videos')}>Videos</button>
              <button className={`mobile-tab ${activeTab === 'friend' ? 'active' : ''}`} onClick={() => setActiveTab('friend')}>Friend</button>
            </div>
            <div className="mobile-basic-info">
              <h3>Basic Info</h3>
              <div><strong>Bio:</strong> <span>{user.bio || <span style={{color:'#888'}}>No bio added yet.</span>}</span></div>
              <div><strong>Location:</strong> <span>{user.location || <span style={{color:'#888'}}>Not set</span>}</span></div>
              <div><strong>Website:</strong> <span>{user.website ? <a href={user.website} target="_blank" rel="noopener noreferrer">{user.website}</a> : <span style={{color:'#888'}}>No website</span>}</span></div>
            </div>
            {renderMobileTabContent()}
            {/* Mobile post input replaced with CreatePost modal */}
            <div className="post-input-container" style={{ marginTop: 16 }}>
              <img src={user.profile_picture || man} alt="User" className="post-user-img" />
              <button
                className="add-post-btn"
                onClick={() => setShowCreatePost(true)}
                style={{ flex: 1, marginLeft: 8, background: "#f0f2f5", border: "none", borderRadius: 20, padding: "8px 16px", textAlign: "left" }}
              >
                What's on your mind?
              </button>
            </div>
            {showCreatePost && (
              <div className="modal-overlay" onClick={() => setShowCreatePost(false)}>
                <div className="modal-content" onClick={e => e.stopPropagation()}>
                  <CreatePost
                    user={user}
                    onClose={() => setShowCreatePost(false)}
                    onPostCreated={handlePostCreated}
                  />
                </div>
              </div>
            )}
            {/* Mobile posts */}
            <div className="mobile-posts">
              {posts.length > 0 ? (
                posts.map(post => (
                  <div className="profile-post-item post-item" key={post.id}>
                    <div className="post-header">
                      <img
                        src={user.profile_picture || man}
                        alt={user.username}
                        className="post-user-img"
                      />
                      <div>
                        <div className="post-author">{user.username}</div>
                        <div className="post-date">
                          {post.created_at ? new Date(post.created_at).toLocaleString() : ""}
                        </div>
                      </div>
                    </div>
                    <div className="post-content" style={{ margin: "12px 0" }}>
                      {post.content}
                    </div>
                    {/* If your post has images */}
                    {post.media && Array.isArray(post.media) && post.media.length > 0 && (
                      <div className="post-image-container">
                        {post.media.map((mediaItem, idx) =>
                          mediaItem.media_type === "image" ? (
                            <img
                              key={idx}
                              src={mediaItem.media || mediaItem.file}
                              alt="Post content"
                              className="post-image"
                            />
                          ) : null
                        )}
                      </div>
                    )}
                    {/* Like/Comment Buttons */}
                    <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
                      <button 
                        className="like-btn"
                        onClick={() => handleReact(post.id, post.is_liked_by_user)}
                        style={{ 
                          display: "flex", 
                          alignItems: "center", 
                          gap: 4,
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: post.is_liked_by_user ? "#e25555" : "#888"
                        }}
                      >
                        {post.is_liked_by_user ? <FaHeart /> : <FaRegHeart />}
                        <span>{post.reactions_count || 0}</span>
                      </button>
                      <button 
                        className="comment-btn"
                        onClick={() => handleOpenComments(post.id)}
                        style={{ 
                          display: "flex", 
                          alignItems: "center", 
                          gap: 4,
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#888"
                        }}
                      >
                        <FaRegCommentDots />
                        <span>{post.comments_count || 0}</span>
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="no-posts">No posts to display yet.</p>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="profile-info-section">
              <div className="profile-picture-container">
                <img src={user.profile_picture || man} alt="Profile" className="main-profile-pic" />
                <button className="add-photo-btn" onClick={() => setShowPhotoModal(true)}><FaCamera /></button>
              </div>
              <div className="profile-details">
                <h2>{user.username}</h2>
                <p>{friendsCount} Follower</p>
              </div>
              <div className="profile-actions">
                <button className="home-link-btn" onClick={handleBack}>Back to Home</button>
                <button className="edit-profile-btn" onClick={() => setShowEditProfileModal(true)}>Edit Profile</button>
                <button className="share-profile-btn">Share Profile</button>
              </div>
            </div>
            <div className="profile-nav">
              <button className={`nav-tab ${activeTab === 'posts' ? 'active' : ''}`} onClick={() => setActiveTab('posts')}>Posts</button>
              <button className={`nav-tab ${activeTab === 'about' ? 'active' : ''}`} onClick={() => setActiveTab('about')}>About</button>
              <button className={`nav-tab ${activeTab === 'photos' ? 'active' : ''}`} onClick={() => setActiveTab('photos')}>Photos</button>
              <button className={`nav-tab ${activeTab === 'videos' ? 'active' : ''}`} onClick={() => setActiveTab('videos')}>Videos</button>
              <button className={`nav-tab ${activeTab === 'friend' ? 'active' : ''}`} onClick={() => setActiveTab('friend')}>Friend</button>
              <button className={`nav-tab ${activeTab === 'storefront' ? 'active' : ''}`} onClick={() => setActiveTab('storefront')}>My Storefront</button>
            </div>
            <div className="profile-content-sections">
              <div className="profile-sidebar">
                <div className="basic-info-box">
                  <h3>Basic Info</h3>
                  <div><strong>Bio:</strong> <span>{user.bio || <span style={{color:'#888'}}>No bio added yet.</span>}</span></div>
                  <div><strong>Location:</strong> <span>{user.location || <span style={{color:'#888'}}>Not set</span>}</span></div>
                  <div><strong>Website:</strong> <span>{user.website ? <a href={user.website} target="_blank" rel="noopener noreferrer">{user.website}</a> : <span style={{color:'#888'}}>No website</span>}</span></div>
                </div>
                <div className="basic-info-box" style={{ marginTop: 10 }}>
                  <h3>Photos</h3>
                  <div className="photos-grid-section">
                    <div className="photos-grid">
                      {photos.slice(0, 4).map((photo, idx) => {
                        if (idx === 3 && photos.length > 4) {
                          return (
                            <div key={photo.id || idx} className="photo-grid-item photo-more-overlay" style={{ position: "relative", cursor: "pointer" }} onClick={() => setShowPhotoModal(true)}>
                              <img src={photo.url} alt={`Photo ${idx + 1}`} className="photo-grid-item" />
                              <div className="photo-more-count" style={{
                                position: "absolute",
                                top: 0, left: 0, right: 0, bottom: 0,
                                background: "rgba(0,0,0,0.55)",
                                color: "#fff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 28,
                                fontWeight: 700,
                                borderRadius: 8
                              }}>
                                +{photos.length - 4}
                              </div>
                            </div>
                          );
                        }
                        return (
                          <img key={photo.id || idx} src={photo.url} alt={`Photo ${idx + 1}`} className="photo-grid-item" onClick={() => setShowPhotoModal(true)} />
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
              <div className="profile-posts-section">
                {activeTab === 'about' ? (
                  <div className="about-section improved-about-section">
                    <div className="about-cards-grid">
                      <div className="about-card">
                        <FaBookOpen className="about-icon" />
                        <div>
                          <strong>Bio:</strong>
                          <div className="about-value">{user.bio || "No bio added yet."}</div>
                        </div>
                      </div>
                      <div className="about-card">
                        <FaCalendar className="about-icon" />
                        <div>
                          <strong>Education:</strong>
                          <div className="about-value">{user.education || "Not set"}</div>
                        </div>
                      </div>
                      <div className="about-card">
                        <FaHome className="about-icon" />
                        <div>
                          <strong>Location:</strong>
                          <div className="about-value">{user.location || "Not set"}</div>
                        </div>
                      </div>
                      <div className="about-card">
                        <FaStore className="about-icon" />
                        <div>
                          <strong>Website:</strong>
                          <div className="about-value">
                            {user.website ? (
                              <a href={user.website} target="_blank" rel="noopener noreferrer">{user.website}</a>
                            ) : "No website"}
                          </div>
                        </div>
                      </div>
                      <div className="about-card">
                        <FaHeart className="about-icon" />
                        <div>
                          <strong>Interests:</strong>
                          <div className="about-value">{user.interests || "Not set"}</div>
                        </div>
                      </div>
                      <div className="about-card">
                        <FaComments className="about-icon" />
                        <div>
                          <strong>Contact:</strong>
                          <div className="about-value">{user.email || "Not public"}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  renderWebTabContent()
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      {showLikesModal && <LikesModal />}
      {showCommentsModal && <CommentsModal />}
      {showEditProfileModal && <EditProfileModal />}
      {/* Add more modals as needed */}
    </div>
  );
};

// Helper component to show only "following" users in a list view
function FriendsListOnlyFollowing() {
  const [following, setFollowing] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchFollowInfo = async () => {
      setLoading(true);
      try {
        const res = await authAPI.getFollowing();
        setFollowing(res.data.data || []);
      } catch (e) {
        setFollowing([]);
      }
      setLoading(false);
    };
    fetchFollowInfo();
  }, []);

  const filteredFollowing = following.filter(
    (friend) =>
      (friend.first_name && friend.first_name.toLowerCase().includes(search.toLowerCase())) ||
      (friend.last_name && friend.last_name.toLowerCase().includes(search.toLowerCase())) ||
      (friend.username && friend.username.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <input
        type="text"
        placeholder="Search friends..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          marginBottom: 12,
          width: "100%",
          padding: 8,
          borderRadius: 6,
          border: "1px solid #eee",
        }}
      />
      {loading ? (
        <div style={{ color: "#888", fontSize: 18, margin: "20px auto" }}>Loading...</div>
      ) : (
        <table style={{ width: "100%", background: "#fff", borderRadius: 12, boxShadow: "0 2px 12px rgba(0,0,0,0.06)", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f8f9fa" }}>
              <th style={{ textAlign: "left", padding: "12px 16px", fontWeight: 700, fontSize: 16, color: "#222" }}>User</th>
              <th style={{ textAlign: "left", padding: "12px 16px", fontWeight: 700, fontSize: 16, color: "#222" }}>Username</th>
              <th style={{ textAlign: "left", padding: "12px 16px", fontWeight: 700, fontSize: 16, color: "#222" }}>Bio</th>
            </tr>
          </thead>
          <tbody>
            {filteredFollowing.length === 0 ? (
              <tr>
                <td colSpan={3} style={{ color: "#888", fontSize: 18, textAlign: "center", padding: 32 }}>
                  No friends found.
                </td>
              </tr>
            ) : (
              filteredFollowing.map((friend) => (
                <tr key={friend.id} style={{ borderBottom: "1px solid #f0f2f5" }}>
                  <td style={{ padding: "12px 16px" }}>
                    <Link to={`/home/profile/${friend.id}`} style={{ display: "flex", alignItems: "center", textDecoration: "none", color: "#222" }}>
                      <img
                        src={friend.profile_picture || "https://ui-avatars.com/api/?name=" + friend.username}
                        alt={friend.first_name}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: "50%",
                          objectFit: "cover",
                          marginRight: 12,
                          border: "2px solid #eee",
                        }}
                      />
                      <span style={{ fontWeight: 600 }}>{friend.first_name} {friend.last_name}</span>
                    </Link>
                  </td>
                  <td style={{ padding: "12px 16px", color: "#1877f2" }}>@{friend.username}</td>
                  <td style={{ padding: "12px 16px", color: "#444" }}>{friend.bio}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default Profile;
