import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { socialAPI, paymentsAPI } from '../../utils/api';
import { toast } from 'react-toastify';

// Common Components
import { Card, Button } from '../../layouts/common';

// Icons
import { FaRegCommentDots, FaHeart, FaRegHeart, FaMoneyBillWave } from 'react-icons/fa';
import { MdSend, MdMoreVert } from 'react-icons/md';

// Assets
import man from '../../assets/man.jpg';

const PostCard = ({ post, onDelete, onUpdate, onRefresh }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [showAllMedia, setShowAllMedia] = useState(false);
  const [postComments, setPostComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  console.log('PostCard render - post data:', post);
  console.log('PostCard render - user:', user);

  const isOwnPost = user?.id === post.author?.id;
  const isLiked = post.is_liked_by_user || false;
  const isUnlocked = !post.is_paid || post.is_paid_by_user;

  console.log('PostCard - isOwnPost:', isOwnPost, 'isLiked:', isLiked, 'isUnlocked:', isUnlocked);

  const handleLike = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      console.log('PostCard - handling like for post:', post.id, 'current like status:', isLiked);
      await socialAPI.reactToPost(post.id, { like: !isLiked });
      onRefresh(); // Refresh to get updated post data
    } catch (error) {
      console.error('PostCard - like error:', error);
      toast.error('Failed to update reaction');
    } finally {
      setLoading(false);
    }
  };

  const handleComment = async () => {
    if (!commentInput.trim() || loading) return;
    
    setLoading(true);
    try {
      console.log('PostCard - adding comment to post:', post.id, 'comment:', commentInput);
      await socialAPI.commentPost(post.id, commentInput);
      setCommentInput('');
      onRefresh(); // Refresh to get updated post data
      toast.success('Comment added successfully!');
    } catch (error) {
      console.error('PostCard - comment error:', error);
      toast.error('Failed to add comment');
    } finally {
      setLoading(false);
    }
  };

  const handlePayForPost = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      console.log('PostCard - paying for post:', post.id, 'price:', post.price);
      await paymentsAPI.payForPost(post.id, post.price);
      onRefresh(); // Refresh to get updated post data
      toast.success('Payment successful! Post unlocked.');
    } catch (error) {
      console.error('PostCard - payment error:', error);
      toast.error('Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    
    setLoading(true);
    try {
      console.log('PostCard - deleting post:', post.id);
      await socialAPI.deletePost(post.id);
      onDelete(post.id);
    } catch (error) {
      console.error('PostCard - delete error:', error);
      toast.error('Failed to delete post');
    } finally {
      setLoading(false);
    }
  };

  const fetchPostComments = async () => {
    setLoadingComments(true);
    try {
      console.log('PostCard - fetching comments for post:', post.id);
      const response = await socialAPI.getPostDetails(post.id);
      console.log('PostCard - post details response:', response);
      
      // Try different possible field names for comments
      let comments = response.data.data?.comments || response.data.comments || [];
      if (!comments.length) {
        comments = response.data.data?.comment || response.data.comment || [];
      }
      if (!comments.length) {
        // Check if comments are nested differently
        const postData = response.data.data || response.data;
        console.log('PostCard - all available fields:', Object.keys(postData));
        for (const key of Object.keys(postData)) {
          if (key.toLowerCase().includes('comment')) {
            console.log(`PostCard - found comment-related field: ${key}`, postData[key]);
            if (Array.isArray(postData[key])) {
              comments = postData[key];
              break;
            }
          }
        }
      }
      
      console.log('PostCard - comments found:', comments);
      setPostComments(comments);
    } catch (error) {
      console.error('PostCard - failed to fetch comments:', error);
      setPostComments([]);
    }
    setLoadingComments(false);
  };

  const handleShowComments = async () => {
    if (!showComments && postComments.length === 0) {
      await fetchPostComments();
    }
    setShowComments(!showComments);
  };

  const renderMedia = (media, index) => {
    if (!media) return null;

    // Handle different media field structures
    const mediaUrl = media.file || media.media || media.url;
    const mediaType = media.media_type || media.type;
    
    if (!mediaUrl) return null;

    const isImage = mediaType?.startsWith('image/') || mediaType === 'image';
    const isVideo = mediaType?.startsWith('video/') || mediaType === 'video';

    if (isImage) {
      return (
        <div key={index} className="post-media">
          <img
            src={mediaUrl}
            alt="Post media"
            className="post-image"
            onClick={() => setShowAllMedia(true)}
          />
        </div>
      );
    }

    if (isVideo) {
      return (
        <div key={index} className="post-media">
          <video
            src={mediaUrl}
            controls
            className="post-video"
          />
        </div>
      );
    }

    return null;
  };

  const renderLockedOverlay = () => (
    <div className="locked-overlay">
      <div className="locked-content">
        <div className="lock-icon">
          <svg width="32" height="32" fill="none" stroke="#1877f2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
            <rect x="3" y="11" width="18" height="8" rx="4" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <span className="locked-title">Locked Content</span>
        <span className="locked-description">
          Pay <span className="price">{post.price}</span> coins to unlock
        </span>
        <Button
          variant="primary"
          size="small"
          onClick={handlePayForPost}
          loading={loading}
        >
          Unlock Content
        </Button>
      </div>
    </div>
  );

  return (
    <Card variant="elevated" padding="default" className="post-card">
      {/* Post Header */}
      <div className="post-header">
        <div className="post-author">
          <img
            src={post.author?.profile_picture || man}
            alt={post.author?.username || 'User'}
            className="author-avatar"
            onError={e => { e.target.src = man; }}
          />
          <div className="author-info">
            <h4 className="author-name">{post.author?.username || 'Unknown User'}</h4>
            {post.group && (
              <div style={{ fontSize: 13, color: '#888' }}>
                in <b>{typeof post.group === 'object' ? post.group.name : post.group}</b>
              </div>
            )}
            <span className="post-time">
              {post.created_at ? new Date(post.created_at).toLocaleDateString() : ''}
            </span>
          </div>
        </div>
        
        {isOwnPost && (
          <div className="post-actions">
            <Button
              variant="ghost"
              size="small"
              onClick={handleDelete}
              loading={loading}
            >
              <MdMoreVert />
            </Button>
          </div>
        )}
      </div>

      {/* Post Content */}
      <div className="post-content">
        {post.content && (
          <p className="post-text" style={{ filter: !isUnlocked ? "blur(4px)" : "none" }}>
            {post.content}
          </p>
        )}
        
        {post.media && post.media.length > 0 && (
          <div className="post-media-container">
            {post.media.slice(0, showAllMedia ? undefined : 3).map(renderMedia)}
            {post.media.length > 3 && !showAllMedia && (
              <div 
                className="more-media-overlay"
                onClick={() => setShowAllMedia(true)}
              >
                <span>+{post.media.length - 3} more</span>
              </div>
            )}
            {!isUnlocked && renderLockedOverlay()}
          </div>
        )}
      </div>

      {/* Post Stats */}
      <div className="post-stats">
        <span>{post.reactions_count || 0} reactions</span>
        <span>{post.comments_count || 0} comments</span>
        {post.is_paid && (
          <span className="paid-indicator">
            <FaMoneyBillWave /> Paid Content
          </span>
        )}
      </div>

      {/* Post Actions */}
      <div className="post-actions-bar">
        <Button
          variant="ghost"
          size="small"
          onClick={handleLike}
          loading={loading}
          className={isLiked ? 'liked' : ''}
        >
          {isLiked ? <FaHeart /> : <FaRegHeart />}
          Like
        </Button>
        
        <Button
          variant="ghost"
          size="small"
          onClick={handleShowComments}
        >
          <FaRegCommentDots />
          Comment
        </Button>
        
        <Button
          variant="ghost"
          size="small"
        >
          <MdSend />
          Share
        </Button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="comments-section">
          <div className="comments-list">
            {loadingComments ? (
              <div style={{ textAlign: 'center', padding: '20px' }}>Loading comments...</div>
            ) : postComments.length > 0 ? (
              postComments.map((comment, index) => (
                <div key={comment.id || index} className="comment">
                  <img
                    src={comment.author?.profile_picture || man}
                    alt={comment.author?.username || 'User'}
                    className="comment-avatar"
                    onError={e => { e.target.src = man; }}
                  />
                  <div className="comment-content">
                    <div className="comment-header">
                      <span className="comment-author">{comment.author?.username || 'Unknown User'}</span>
                      <span className="comment-time">
                        {comment.created_at ? new Date(comment.created_at).toLocaleDateString() : ''}
                      </span>
                    </div>
                    <p className="comment-text">{comment.comment}</p>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '20px', color: '#888' }}>No comments yet.</div>
            )}
          </div>
          
          <div className="comment-input">
            <input
              type="text"
              placeholder="Write a comment..."
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleComment()}
            />
            <Button
              variant="primary"
              size="small"
              onClick={handleComment}
              loading={loading}
              disabled={!commentInput.trim()}
            >
              Post
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

export default PostCard; 