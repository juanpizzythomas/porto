import React, { useState, useRef } from "react";
import { IoMdClose } from "react-icons/io";
import { IoMdCamera } from "react-icons/io";
import { IoMdText } from "react-icons/io";

const CreateStoryPopup = ({ isOpen, onClose, onSubmit }) => {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [mode, setMode] = useState("media"); // 'media' or 'text'
  const [textContent, setTextContent] = useState("");
  const [textColor, setTextColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  const colors = [
    "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff",
    "#000000", "#ffffff", "#ff9900", "#9900ff", "#0099ff", "#ff0099"
  ];

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setMode("media");
    }
  };

  const handleTextSubmit = () => {
    if (!textContent.trim()) {
      alert("Please enter some text for your story");
      return;
    }

    const newStory = {
      content: ({ action }) => (
        <div style={{
          background: bgColor,
          color: textColor,
          height: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
          textAlign: "center",
          fontSize: "2rem",
          fontWeight: "bold",
          fontFamily: "Arial, sans-serif"
        }}>
          {textContent}
        </div>
      ),
      duration: 5000
    };

    onSubmit(newStory);
  };

  const handleMediaSubmit = () => {
    if (!file) {
      alert("Please select an image or video");
      return;
    }
    
    const newStory = {
      url: previewUrl,
      type: file.type.startsWith("image") ? "image" : "video",
      header: {
        heading: "Your Story",
        subheading: "Just now",
        profileImage: "https://picsum.photos/100/100"
      },
      duration: 5000
    };
    
    onSubmit(newStory);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (mode === "text") {
        handleTextSubmit();
      } else {
        handleMediaSubmit();
      }
    } catch (error) {
      console.error('Error creating story:', error);
      alert('Failed to create story. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setPreviewUrl("");
    setTextContent("");
    setMode("media");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="story-popup-overlay">
      <div className="story-popup-container">
        <div className="story-popup-header">
          <h2>Create New Story</h2>
          <button className="story-popup-close" onClick={handleClose}>
            <IoMdClose size={24} />
          </button>
        </div>
        
        {/* Mode Selector */}
        <div className="story-mode-selector">
          <button
            className={`mode-button ${mode === "media" ? 'active' : ''}`}
            onClick={() => setMode("media")}
          >
            <IoMdCamera size={20} />
            <span>Media</span>
          </button>
          <button
            className={`mode-button ${mode === "text" ? 'active' : ''}`}
            onClick={() => setMode("text")}
          >
            <IoMdText size={20} />
            <span>Text</span>
          </button>
        </div>

        {mode === "media" ? (
          <div className="media-section">
            {previewUrl ? (
              <div className="media-preview">
                {file.type.startsWith("image") ? (
                  <img 
                    src={previewUrl} 
                    alt="Preview" 
                    className="preview-image"
                  />
                ) : (
                  <video 
                    src={previewUrl} 
                    controls
                    className="preview-video"
                  />
                )}
                <button
                  className="remove-media-btn"
                  onClick={() => {
                    setFile(null);
                    setPreviewUrl("");
                  }}
                >
                  <IoMdClose size={16} />
                </button>
              </div>
            ) : (
              <div className="media-upload-area" onClick={() => fileInputRef.current?.click()}>
                <IoMdCamera size={48} />
                <p>Click to upload image or video</p>
                <span>Supports: JPG, PNG, MP4, MOV</span>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>
        ) : (
          <div className="text-section">
            <textarea
              className="story-text-input"
              placeholder="Write your story text..."
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              maxLength={200}
            />
            <div className="text-controls">
              <div className="color-controls">
                <label>Text Color:</label>
                <div className="color-picker">
                  {colors.map((color) => (
                    <button
                      key={color}
                      className={`color-option ${textColor === color ? 'selected' : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setTextColor(color)}
                    />
                  ))}
                </div>
              </div>
              <div className="color-controls">
                <label>Background:</label>
                <div className="color-picker">
                  {colors.map((color) => (
                    <button
                      key={color}
                      className={`color-option ${bgColor === color ? 'selected' : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setBgColor(color)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="story-popup-actions">
          <button className="cancel-button" onClick={handleClose}>
            Cancel
          </button>
          <button 
            className="create-button" 
            onClick={handleSubmit}
            disabled={loading || (mode === "media" && !file) || (mode === "text" && !textContent.trim())}
          >
            {loading ? 'Creating...' : 'Create Story'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateStoryPopup;