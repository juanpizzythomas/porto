import React, { useState, useRef, useEffect } from "react";
import { authAPI, socialAPI } from '../../utils/api';
import { toast } from 'react-toastify';
import "../../layouts/Layout/Home.css";
import { FaRegCommentDots, FaHome, FaHeart, FaUsers, FaRegHeart } from "react-icons/fa";
import { MdSend } from "react-icons/md";
import { FiMessageCircle } from "react-icons/fi";
import { FaMoneyBillWave } from "react-icons/fa";
import { CiImageOn, CiLocationOn, CiFaceSmile } from "react-icons/ci";
import { PiPaperclipHorizontalThin } from "react-icons/pi";
import man from "../../assets/man.jpg";
import CreatePost from "../Feed/CreatePost";
import StoriesRow from "../Story/StoriesRow";

const Post = () => {
  const [posts, setPosts] = useState([]);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [showAllMediaFor, setShowAllMediaFor] = useState(null);
  const [user, setUser] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [showCommentsFor, setShowCommentsFor] = useState(null);
  const [postComments, setPostComments] = useState({});
  const [loadingComments, setLoadingComments] = useState({});
  const [wallet, setWallet] = useState(null);
  const fileInputRef = useRef(null);

  // Fetch user info
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await authAPI.getUserProfile();
        setUser(res.data.data || res.data);
        localStorage.setItem("user", JSON.stringify(res.data.data || res.data));
      } catch (error) {
        console.error('Failed to fetch user:', error);
        setUser(null);
      }
    };
    fetchUser();
  }, []);

  // Fetch wallet balance
  useEffect(() => {
    const fetchWallet = async () => {
      try {
        const res = await authAPI.getWallet();
        setWallet(res.data.data || res.data);
      } catch (error) {
        console.error('Failed to fetch wallet:', error);
        setWallet(null);
      }
    };
    fetchWallet();
  }, []);

  const fetchPosts = async () => {
    try {
      console.log('Fetching posts...');
      const res = await socialAPI.getPosts();
      console.log('Posts response:', res);
      
      // Handle different response structures
      const postsData = res.data.data?.posts || res.data.posts || res.data.results || [];
      console.log('Posts data:', postsData);
      console.log('Posts data type:', typeof postsData);
      console.log('Posts data length:', postsData?.length);
      console.log('Posts data is array:', Array.isArray(postsData));
      
      if (Array.isArray(postsData)) {
        console.log('Individual posts:');
        postsData.forEach((post, index) => {
          console.log(`Post ${index}:`, post);
          if (!post) {
            console.warn(`Post ${index} is null/undefined`);
          }
        });
      }
      
      const filteredPosts = Array.isArray(postsData) ? postsData.filter(post => post && typeof post === 'object') : [];
      console.log('Filtered posts:', filteredPosts);
      
      setPosts(filteredPosts);
    } catch (err) {
      console.error('Failed to fetch posts:', err);
      setPosts([]);
      toast.error('Failed to load posts');
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handlePostCreated = (newPost) => {
    setPosts(prev => [newPost, ...prev]);
    setShowCreatePost(false);
  };

  // Locked content overlay component
  const LockedOverlay = ({ price, postId, onPaymentSuccess, isTextOnly = false, wallet }) => {
    const [isPaying, setIsPaying] = useState(false);
    const [paymentError, setPaymentError] = useState('');

    const handlePayment = async () => {
      console.log('Payment button clicked!');
      console.log('Post ID:', postId);
      console.log('Price:', price);
      console.log('Wallet:', wallet);
      console.log('Has enough coins:', wallet && wallet.balance >= price);
      
      setIsPaying(true);
      setPaymentError('');
      
      try {
        console.log('Making payment API call...');
        console.log('Paying for post:', postId, 'amount:', price);
        const response = await socialAPI.payForPost(postId, Number(price));
        console.log('Payment API response:', response);
        toast.success('Payment successful! Post unlocked.');
        if (onPaymentSuccess) {
          console.log('Calling onPaymentSuccess callback...');
          onPaymentSuccess();
        }
      } catch (err) {
        console.error('Payment error:', err);
        console.error('Error response:', err.response);
        console.error('Error data:', err.response?.data);
        const errorMessage = err.response?.data?.message || err.response?.data?.detail || 'Payment failed. Please try again.';
        setPaymentError(errorMessage);
        toast.error(errorMessage);
      } finally {
        setIsPaying(false);
      }
    };

    const hasEnoughCoins = wallet && wallet.balance >= price;
    const buttonText = isPaying ? "Processing..." : 
                     !hasEnoughCoins ? `Need ${price - (wallet?.balance || 0)} more coins` :
                     `Unlock for ${price} coins`;

    if (isTextOnly) {
      // Render as a simple payment button for text-only posts
      return (
        <div style={{ textAlign: "center" }}>
          {wallet && (
            <div style={{ 
              fontSize: "14px", 
              color: "#666", 
              marginBottom: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "4px"
            }}>
              💰 {wallet.balance || 0} coins available
            </div>
          )}
          
          {paymentError && (
            <div style={{ 
              color: "#ff6b6b", 
              fontSize: 14, 
              marginBottom: 12, 
              textAlign: "center"
            }}>
              {paymentError}
            </div>
          )}
          
          <button
            onClick={handlePayment}
            disabled={isPaying || !hasEnoughCoins}
            style={{
              background: hasEnoughCoins ? "#1877f2" : "#e0e0e0",
              color: hasEnoughCoins ? "white" : "#666",
              border: "none",
              borderRadius: 8,
              padding: "10px 20px",
              fontSize: 15,
              fontWeight: 600,
              cursor: (isPaying || !hasEnoughCoins) ? "not-allowed" : "pointer",
              opacity: (isPaying || !hasEnoughCoins) ? 0.7 : 1,
              transition: "background-color 0.2s"
            }}
            onMouseEnter={(e) => {
              if (!isPaying && hasEnoughCoins) e.target.style.background = "#166fe5";
            }}
            onMouseLeave={(e) => {
              if (!isPaying && hasEnoughCoins) e.target.style.background = "#1877f2";
            }}
          >
            {buttonText}
          </button>
        </div>
      );
    }

    // Render as overlay for media posts
    return (
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          zIndex: 2,
          borderRadius: 16,
          background: "rgba(22,22,22,0.18)",
          backdropFilter: "blur(2px)"
        }}
      >
        <div style={{
          background: "rgba(255,255,255,0.92)",
          borderRadius: 50,
          width: 64,
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 10,
          boxShadow: "0 4px 16px 0 rgba(0,0,0,0.10)"
        }}>
          <svg width="32" height="32" fill="none" stroke="#1877f2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
            <rect x="3" y="11" width="18" height="8" rx="4" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <span style={{ fontWeight: 700, fontSize: 20, color: "#fff", marginBottom: 2 }}>Locked Content</span>
        <span style={{ fontSize: 15, color: "#fff", marginBottom: 8 }}>
          Pay <span style={{ color: "#1877f2", fontWeight: 600 }}>{price}</span> coins to unlock
        </span>
        
        {wallet && (
          <span style={{ fontSize: 13, color: "#fff", marginBottom: 16, opacity: 0.9 }}>
            💰 {wallet.balance || 0} coins available
          </span>
        )}
        
        {paymentError && (
          <div style={{ 
            color: "#ff6b6b", 
            fontSize: 14, 
            marginBottom: 12, 
            textAlign: "center",
            maxWidth: "200px"
          }}>
            {paymentError}
          </div>
        )}
        
        <button
          onClick={handlePayment}
          disabled={isPaying || !hasEnoughCoins}
          style={{
            background: hasEnoughCoins ? "#1877f2" : "#e0e0e0",
            color: hasEnoughCoins ? "white" : "#666",
            border: "none",
            borderRadius: 8,
            padding: "10px 20px",
            fontSize: 15,
            fontWeight: 600,
            cursor: (isPaying || !hasEnoughCoins) ? "not-allowed" : "pointer",
            opacity: (isPaying || !hasEnoughCoins) ? 0.7 : 1,
            transition: "background-color 0.2s"
          }}
          onMouseEnter={(e) => {
            if (!isPaying && hasEnoughCoins) e.target.style.background = "#166fe5";
          }}
          onMouseLeave={(e) => {
            if (!isPaying && hasEnoughCoins) e.target.style.background = "#1877f2";
          }}
        >
          {buttonText}
        </button>
      </div>
    );
  };

  const handleReact = async (postId, alreadyLiked) => {
    try {
      console.log('Reacting to post:', postId, 'alreadyLiked:', alreadyLiked);
      await socialAPI.reactToPost(postId, { like: !alreadyLiked });
      await fetchPosts(); // Refresh posts to get updated data
      toast.success(alreadyLiked ? "Post unliked" : "Post liked");
    } catch (err) {
      console.error('Reaction error:', err);
      toast.error("Failed to react to post");
    }
  };

  const handleCommentChange = (postId, value) => {
    setCommentInputs((prev) => ({ ...prev, [postId]: value }));
  };

  const handleCommentSubmit = async (postId) => {
    try {
      console.log('Adding comment to post:', postId, 'comment:', commentInputs[postId]);
      await socialAPI.commentPost(postId, commentInputs[postId]);
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
      await fetchPosts(); // Refresh posts to get updated data
      toast.success('Comment added successfully!');
    } catch (err) {
      console.error('Comment error:', err);
      toast.error("Failed to post comment");
    }
  };

  const fetchPostComments = async (postId) => {
    setLoadingComments(prev => ({ ...prev, [postId]: true }));
    try {
      console.log('Fetching comments for post:', postId);
      const response = await socialAPI.getPostDetails(postId);
      console.log('Post details response:', response);
      
      // Try different possible field names for comments
      let comments = response.data.data?.comments || response.data.comments || [];
      if (!comments.length) {
        comments = response.data.data?.comment || response.data.comment || [];
      }
      if (!comments.length) {
        // Check if comments are nested differently
        const postData = response.data.data || response.data;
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
    <main className="main-content">
      <StoriesRow />
      
      {/* Post Header: image and text box side by side, open modal on click */}
      <div
        className="post-input-container"
        style={{ cursor: "pointer" }}
        onClick={() => setShowCreatePost(true)}
      >
        <div
          className="post-input"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            background: "#fff",
            borderRadius: 5,
            padding: "12px 16px",
            boxShadow: "0 1px 4px rgba(0,0,0,0.04)"
          }}
        >
          <img
            src={user?.profile_picture || man}
            alt="User"
            className="user-avatar"
            style={{ width: 60, height: 60, marginRight: 0, objectFit: "cover", borderRadius: "50%" }}
            onError={e => { e.target.src = man; }}
          />
          <input
            type="text"
            placeholder={`What's on your mind, ${user?.username || "User"}?`}
            style={{
              fontSize: 17,
              padding: "12px 18px",
              borderRadius: 15,
              border: "1px solid #eee",
              background: "#f0f2f5",
              width: "100%",
              marginLeft: 0,
              cursor: "pointer"
            }}
            readOnly
          />
        </div>
      </div>
      {showCreatePost && user && (
        <CreatePost
          user={user}
          onClose={() => setShowCreatePost(false)}
          onPostCreated={handlePostCreated}
        />
      )}
      {showCreatePost && !user && (
        <div style={{ textAlign: "center", margin: 32 }}>Loading...</div>
      )}

      {/* Mobile Navigation */}
      <div className="mobile-nav-buttons">
        <button className="mobile-nav-button active"><FaHome /><span>Home</span></button>
        <button 
          onClick={() => window.open('/chat-new', '_blank')}
          className="mobile-nav-button"
          style={{ background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <FiMessageCircle /><span>Chat</span>
        </button>
        <button className="mobile-nav-button"><FaHeart /><span>Swipe</span></button>
        <button className="mobile-nav-button"><FaUsers /><span>Friends</span></button>
        <button className="mobile-nav-button"><FaMoneyBillWave /><span>Payments</span></button>
      </div>

      {/* Posts Feed */}
      {posts && posts.length > 0 ? (
        posts
          .filter(post => post && typeof post === 'object') // Filter out null/undefined posts
          .map((post) => {
            // Add null checks for post properties
            if (!post) return null;
            
            const locked = post.is_paid && !post.is_paid_by_user;

            // Helper for rendering a single media item
            const renderMedia = (item, idx, style = {}) => {
              // Handle different media field structures
              const mediaUrl = item.file || item.media || item.url;
              const mediaType = item.media_type || item.type;
              
              if (!mediaUrl) return null;

              const isImage = mediaType?.startsWith('image/') || mediaType === 'image';
              const isVideo = mediaType?.startsWith('video/') || mediaType === 'video';

              if (isImage) {
                return (
                  <img
                    key={item.id || idx}
                    src={mediaUrl}
                    alt="media"
                    style={{
                      width: "100%",
                      height: 260,
                      objectFit: "cover",
                      borderRadius: 14,
                      ...style,
                    }}
                  />
                );
              } else if (isVideo) {
                return (
                  <video
                    key={item.id || idx}
                    src={mediaUrl}
                    controls={!locked}
                    style={{
                      width: "100%",
                      height: 260,
                      objectFit: "cover",
                      borderRadius: 14,
                      ...style,
                    }}
                  />
                );
              }
              return null;
            };

            return (
              <div className="post" key={post.id}>
                <div className="post-header">
                  <img 
                    src={post.author?.profile_picture || man} 
                    alt={post.author?.username || "User"} 
                    className="user-avatar" 
                    style={{ width: 60, height: 60 }} 
                  />
                  <div>
                    <strong>{post.author?.username || "Anonymous"}</strong>
                    <div className="time">
                      {post.created_at
                        ? (post.created_at.includes("T")
                          ? post.created_at.split("T")[0]
                          : post.created_at.split(" ")[0])
                        : ""}
                    </div>
                    {post.group_name && (
                      <div className="post-group" style={{ fontSize: 13, color: "#888", display: "flex", alignItems: "center", gap: 4 }}>
                        <FaUsers style={{ fontSize: 13, marginRight: 2 }} />
                        <span>{post.group_name}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="post-media-wrapper">
                  {post.media?.length > 0 && (() => {
                    const mediaCount = post.media.length;

                    // 1 media: full width
                    if (mediaCount === 1) {
                      return (
                        <div className="post-media-grid one">
                          {renderMedia(post.media[0], 0)}
                          {locked && <LockedOverlay price={post.price} postId={post.id} onPaymentSuccess={fetchPosts} wallet={wallet} />}
                        </div>
                      );
                    }

                    // 2 media: side by side
                    if (mediaCount === 2) {
                      return (
                        <div className="post-media-grid two">
                          {post.media.map((item, idx) => renderMedia(item, idx))}
                          {locked && <LockedOverlay price={post.price} postId={post.id} onPaymentSuccess={fetchPosts} wallet={wallet} />}
                        </div>
                      );
                    }

                    // 3 or 4 media: 2x2 grid
                    if (mediaCount === 3 || mediaCount === 4) {
                      return (
                        <div className="post-media-grid four">
                          {post.media.slice(0, 4).map((item, idx) => renderMedia(item, idx))}
                          {locked && <LockedOverlay price={post.price} postId={post.id} onPaymentSuccess={fetchPosts} wallet={wallet} />}
                        </div>
                      );
                    }

                    // More than 4 media: 2x2 grid, last one overlays "+N more"
                    if (mediaCount > 4) {
                      return (
                        <div className="post-media-grid four">
                          {post.media.slice(0, 3).map((item, idx) => renderMedia(item, idx))}
                          <div className="post-media-more" onClick={() => setShowAllMediaFor(post.id)}>
                            {renderMedia(post.media[3], 3)}
                            <div className="post-media-more-overlay">
                              +{mediaCount - 4} more
                            </div>
                          </div>
                          {locked && <LockedOverlay price={post.price} postId={post.id} onPaymentSuccess={fetchPosts} wallet={wallet} />}
                          {showAllMediaFor === post.id && (
                            <div className="post-media-modal" onClick={() => setShowAllMediaFor(null)}>
                              <div className="post-media-modal-content" onClick={e => e.stopPropagation()}>
                                {post.media.map((item, idx) => renderMedia(item, idx, { height: 220 }))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  })()}
                </div>
                <p style={{ filter: locked ? "blur(4px)" : "none" }}>{post.content}</p>
                
                {/* Payment button for locked posts without media */}
                {locked && !post.media?.length && (
                  <div style={{ 
                    margin: "12px 0", 
                    padding: "16px", 
                    background: "#f8f9fa", 
                    borderRadius: "8px",
                    border: "1px solid #e9ecef",
                    textAlign: "center"
                  }}>
                    <div style={{ marginBottom: "8px", fontSize: "14px", color: "#666" }}>
                      This is a paid post
                    </div>
                    <LockedOverlay 
                      price={post.price} 
                      postId={post.id} 
                      onPaymentSuccess={fetchPosts}
                      isTextOnly={true}
                      wallet={wallet}
                    />
                  </div>
                )}
                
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
                  <div className="post-icons"><MdSend /><span> Share</span></div>
                </div>
                <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Add a comment..."
                    value={commentInputs[post.id] || ""}
                    onChange={e => handleCommentChange(post.id, e.target.value)}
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
          })
      ) : (
        <div style={{ textAlign: "center", margin: 32, color: "#888" }}>
          No posts available
        </div>
      )}
    </main>
  );
};

export default Post;