import React, { useState, useEffect } from 'react';
import { socialAPI } from '../../utils/api';
import { Loading } from '../../layouts/common';
import PostCard from './PostCard';
import { toast } from 'react-toastify';
import './Feed.css';

const Feed = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Fetch posts
  const fetchPosts = async (pageNum = 1) => {
    try {
      setLoading(true);
      console.log('Fetching posts for page:', pageNum);
      const response = await socialAPI.getPosts({ page: pageNum });
      
      console.log('Feed API response:', response);
      console.log('Response data structure:', response?.data);
      
      if (response && response.data) {
        const newPosts = response.data.data?.posts || response.data.posts || [];
        const totalPages = response.data.data?.total_pages || response.data.total_pages || 1;
        
        console.log('New posts:', newPosts);
        console.log('Total pages:', totalPages);
        console.log('Posts count:', newPosts.length);
        
        if (pageNum === 1) {
          setPosts(newPosts);
        } else {
          setPosts(prev => [...prev, ...newPosts]);
        }
        
        setHasMore(pageNum < totalPages);
        setPage(pageNum);
      } else {
        console.log('No response data found');
        setPosts([]);
        setHasMore(false);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
      console.error('Error response:', error.response);
      console.error('Error message:', error.message);
      setError('Failed to load posts');
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  // Load more posts
  const loadMore = () => {
    if (!loading && hasMore) {
      console.log('Loading more posts, current page:', page);
      fetchPosts(page + 1);
    }
  };

  // Create new post
  const createPost = async (postData) => {
    try {
      console.log('Creating post with data:', postData);
      const newPost = await socialAPI.createPost(postData);
      console.log('Create post response:', newPost);
      if (newPost && newPost.data) {
        const postData = newPost.data.data || newPost.data;
        setPosts(prev => [postData, ...prev]);
        toast.success('Post created successfully!');
      }
    } catch (error) {
      console.error('Error creating post:', error);
      toast.error('Failed to create post');
    }
  };

  // Delete post
  const deletePost = async (postId) => {
    try {
      console.log('Deleting post:', postId);
      await socialAPI.deletePost(postId);
      setPosts(prev => prev.filter(post => post.id !== postId));
      toast.success('Post deleted successfully!');
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error('Failed to delete post');
    }
  };

  // React to post
  const reactToPost = async (postId, alreadyLiked) => {
    try {
      console.log('Reacting to post:', postId, 'alreadyLiked:', alreadyLiked);
      const response = await socialAPI.reactToPost(postId, { like: !alreadyLiked });
      console.log('Reaction response:', response);
      
      // Update the post in the list
      setPosts(prev => prev.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            is_liked_by_user: !alreadyLiked,
            reactions_count: alreadyLiked ? (post.reactions_count || 1) - 1 : (post.reactions_count || 0) + 1
          };
        }
        return post;
      }));
      
      toast.success(alreadyLiked ? "Post unliked" : "Post liked");
    } catch (error) {
      console.error('Error reacting to post:', error);
      toast.error('Failed to react to post');
    }
  };

  // Comment on post
  const commentPost = async (postId, comment) => {
    try {
      console.log('Commenting on post:', postId, 'comment:', comment);
      const newComment = await socialAPI.commentPost(postId, comment);
      console.log('Comment response:', newComment);
      // Update the post in the list
      setPosts(prev => prev.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            comments_count: (post.comments_count || 0) + 1
          };
        }
        return post;
      }));
      toast.success('Comment added successfully!');
    } catch (error) {
      console.error('Error commenting on post:', error);
      toast.error('Failed to add comment');
    }
  };

  // Pay for post
  const payForPost = async (postId, amount) => {
    try {
      console.log('Paying for post:', postId, 'amount:', amount);
      await socialAPI.payForPost(postId, amount);
      // Update the post to show it's been paid for
      setPosts(prev => prev.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            is_paid_by_user: true
          };
        }
        return post;
      }));
      toast.success('Payment successful! Post unlocked.');
    } catch (error) {
      console.error('Error paying for post:', error);
      toast.error('Payment failed. Please try again.');
    }
  };

  // Refresh posts
  const refreshPosts = async () => {
    console.log('Refreshing posts');
    await fetchPosts(1);
  };

  // Initial load
  useEffect(() => {
    console.log('Feed component mounted, fetching initial posts');
    fetchPosts();
  }, []);

  // Infinite scroll
  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + document.documentElement.scrollTop
        === document.documentElement.offsetHeight
      ) {
        loadMore();
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [page, loading, hasMore]);

  console.log('Feed render - posts count:', posts.length, 'loading:', loading, 'error:', error);

  if (loading && posts.length === 0) {
    return (
      <div className="feed-container">
        <Loading />
      </div>
    );
  }

  if (error) {
    return (
      <div className="feed-container">
        <div className="error-message">
          <p>{error}</p>
          <button onClick={() => fetchPosts()}>Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="feed-container">
      <div className="feed-content">
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onDelete={deletePost}
            onReact={reactToPost}
            onComment={commentPost}
            onPay={payForPost}
            onRefresh={refreshPosts}
          />
        ))}
        
        {loading && posts.length > 0 && (
          <div className="loading-more">
            <Loading size="small" />
          </div>
        )}
        
        {!hasMore && posts.length > 0 && (
          <div className="no-more-posts">
            <p>No more posts to load</p>
          </div>
        )}
        
        {posts.length === 0 && !loading && (
          <div className="no-posts">
            <p>No posts available</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Feed; 