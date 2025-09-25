import React, { useState, useEffect } from 'react';
import { authAPI, socialAPI } from '../../utils/api';
import { CiImageOn } from "react-icons/ci";
import { PiPaperclipHorizontalThin } from "react-icons/pi";
import { IoClose } from "react-icons/io5";
import { FaEye, FaEyeSlash, FaTag, FaExclamationTriangle } from "react-icons/fa";
import "./CreatePost.css";
import userAvatar from "../../assets/man.jpg";

function CreatePost({ onClose, groupId, onPostCreated, post }) {
  const [postContent, setPostContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [coins, setCoins] = useState('');
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [imagePreview, setImagePreview] = useState([]);
  
  // New fields from Post model
  const [visibility, setVisibility] = useState('public');
  const [contentRating, setContentRating] = useState('general');
  const [isNsfw, setIsNsfw] = useState(false);
  const [requiresAgeVerification, setRequiresAgeVerification] = useState(false);
  const [tags, setTags] = useState('');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  useEffect(() => {
    // Fetch user data from auth/user
    const fetchUser = async () => {
      try {
        const res = await authAPI.getUserProfile();
        setUser(res.data.data || res.data); // adjust if your API returns user in data.data or data
      } catch {
        setUser(null);
      }
    };
    fetchUser();
  }, []);

  const handleInputChange = (e) => {
    setPostContent(e.target.value);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file => {
      const isValidType = file.type.startsWith('image/') || file.type.startsWith('video/');
      const isValidSize = file.size <= 10 * 1024 * 1024; // 10MB limit
      return isValidType && isValidSize;
    });

    if (validFiles.length !== files.length) {
      setError('Some files were invalid. Only images and videos up to 10MB are allowed.');
      setTimeout(() => setError(''), 5000);
    }

    setSelectedFiles(prev => [...prev, ...validFiles]);

    // Create previews for images
    validFiles.forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setImagePreview(prev => [...prev, { file, preview: e.target.result }]);
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreview(prev => prev.filter((_, i) => i !== index));
  };

  const handlePostSubmit = async () => {
    if (postContent.trim() !== '' || selectedFiles.length > 0) {
      setIsPosting(true);
      setError('');
      try {
        const formData = new FormData();
        formData.append('content', postContent);
        formData.append('is_paid', isPaid);
        if (isPaid) {
          formData.append('price', coins);
        }
        if (groupId) {
          formData.append('group', groupId);
        }

        // Add new fields
        formData.append('visibility', visibility);
        formData.append('content_rating', contentRating);
        formData.append('is_nsfw', isNsfw);
        formData.append('requires_age_verification', requiresAgeVerification);
        formData.append('is_active', true); // Always set to true for new posts

        // Add tags if provided
        if (tags.trim()) {
          const tagArray = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
          tagArray.forEach(tag => {
            formData.append('tag_names', tag);
          });
        }

        // Append media files
        selectedFiles.forEach((file, index) => {
          formData.append('media_files', file);
        });

        // Use axios directly for FormData
        const token = localStorage.getItem('token');
        const apiUrl = `${process.env.REACT_APP_BACKEND_URL || 'http://127.0.0.1:8001'}/social/posts/create/`;
        
        console.log('Uploading to:', apiUrl);
        console.log('Token:', token ? 'Present' : 'Missing');
        console.log('Files to upload:', selectedFiles.length);
        console.log('FormData contents:');
        for (let [key, value] of formData.entries()) {
          console.log(key, value);
        }
        
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData
        });

        console.log('Response status:', response.status);
        console.log('Response headers:', response.headers);
        
        if (!response.ok) {
          const errorData = await response.json();
          console.error('Error response:', errorData);
          throw new Error(errorData.message || errorData.detail || 'Failed to create post');
        }

        const result = await response.json();
        setIsPosting(false);
        setPostContent('');
        setIsPaid(false);
        setCoins('');
        setSelectedFiles([]);
        setImagePreview([]);
        setVisibility('public');
        setContentRating('general');
        setIsNsfw(false);
        setRequiresAgeVerification(false);
        setTags('');
        setShowAdvancedOptions(false);
        
        // Show success message
        const message = selectedFiles.length > 0 
          ? `Post created successfully with ${selectedFiles.length} media file${selectedFiles.length > 1 ? 's' : ''}!`
          : 'Post created successfully!';
        
        // You can add toast notification here if you have react-toastify installed
        console.log(message);
        
        if (onPostCreated) onPostCreated();
        onClose();
      } catch (err) {
        setIsPosting(false);
        setError(err.message || "Failed to create post. Please try again.");
      }
    }
  };

  // Fix: If post is undefined, treat as not locked (false)
  const locked = post && typeof post.is_paid === "boolean"
    ? post.is_paid && (!post.payments || post.payments.length === 0)
    : false;

  return (
    <div className="modal-overlay">
      <div className="create-post-modal">
        <div className="modal-header">
          <h3 className="modal-title">Create post</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        
        <div className="post-author">
          <img
            src={user?.profile_picture || userAvatar}
            alt="User"
            className="post-author-avatar"
            onError={e => { e.target.src = userAvatar; }}
          />
          <div>
            <div className="post-author-name">{user?.username || "User"}</div>
            <div className="post-privacy">
              <select 
                value={visibility} 
                onChange={(e) => setVisibility(e.target.value)}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
              <span>▼</span>
            </div>
          </div>
        </div>
        
        <div className="post-input-container">
          <textarea 
            className="post-input-text" 
            placeholder={`What's on your mind, ${user?.username || "User"}?`}
            value={postContent}
            onChange={handleInputChange}
          />
        </div>

        {/* Image Preview */}
        {imagePreview.length > 0 && (
          <div className="image-preview-container">
            <div className="image-preview-grid">
              {imagePreview.map((item, index) => (
                <div key={index} className="image-preview-item">
                  <img 
                    src={item.preview} 
                    alt={`Preview ${index + 1}`}
                  />
                  <button
                    onClick={() => removeFile(index)}
                  >
                    <IoClose size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Basic Options */}
        <div style={{ padding: "0 16px 12px 16px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15 }}>
            <input
              type="checkbox"
              checked={isPaid}
              onChange={() => setIsPaid((prev) => !prev)}
              style={{ marginRight: 6 }}
            />
            Paid Post
          </label>
          {isPaid && (
            <input
              type="number"
              min="1"
              className="group-coins-input"
              placeholder="Enter coins required"
              value={coins}
              onChange={e => setCoins(e.target.value)}
              style={{
                marginTop: 8,
                width: "100%",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #eee",
                fontSize: 15
              }}
            />
          )}
        </div>

        {/* Advanced Options Toggle */}
        <div style={{ padding: "0 16px 12px 16px" }}>
          <button
            type="button"
            className="advanced-options-toggle"
            onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
          >
            {showAdvancedOptions ? 'Hide' : 'Show'} Advanced Options
          </button>
        </div>

        {/* Advanced Options */}
        {showAdvancedOptions && (
          <div className="advanced-options-section">
            {/* Content Rating */}
            <div>
              <label>Content Rating</label>
              <select
                value={contentRating}
                onChange={(e) => setContentRating(e.target.value)}
              >
                <option value="general">General</option>
                <option value="teen">Teen</option>
                <option value="mature">Mature</option>
                <option value="nsfw">NSFW</option>
              </select>
            </div>

            {/* NSFW Toggle */}
            <div>
              <label className="nsfw-toggle">
                <input
                  type="checkbox"
                  checked={isNsfw}
                  onChange={() => setIsNsfw((prev) => !prev)}
                />
                <FaExclamationTriangle />
                NSFW Content
              </label>
            </div>

            {/* Age Verification */}
            <div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15 }}>
                <input
                  type="checkbox"
                  checked={requiresAgeVerification}
                  onChange={() => setRequiresAgeVerification((prev) => !prev)}
                />
                Requires Age Verification
              </label>
            </div>

            {/* Tags */}
            <div>
              <label>
                <FaTag style={{ marginRight: 4 }} />
                Tags (comma separated)
              </label>
              <input
                type="text"
                placeholder="fun, social, lifestyle"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
          </div>
        )}
        
        <div className="post-options">
          <span className="add-to-post-label">Add to your post</span>
          <div className="post-icons">
            <label htmlFor="file-upload" style={{ cursor: "pointer", position: "relative" }}>
              <CiImageOn className="post-icon" />
              {selectedFiles.length > 0 && (
                <span style={{
                  position: "absolute",
                  top: "-8px",
                  right: "-8px",
                  background: "#1877f2",
                  color: "white",
                  borderRadius: "50%",
                  width: "20px",
                  height: "20px",
                  fontSize: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "bold"
                }}>
                  {selectedFiles.length}
                </span>
              )}
            </label>
            <input
              id="file-upload"
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleFileSelect}
              style={{ display: "none" }}
            />
            <PiPaperclipHorizontalThin className="post-icon" />
          </div>
        </div>
        
        {error && (
          <div style={{ color: "red", margin: "8px 0", textAlign: "center" }}>
            {error}
          </div>
        )}

        <div className="post-button-container">
          <button 
            className={`post-button${isPosting ? ' posting' : ''}`}
            onClick={handlePostSubmit}
            disabled={isPosting || (!postContent.trim() && selectedFiles.length === 0) || (isPaid && !coins) || locked}
            type="button"
          >
            {isPosting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CreatePost;