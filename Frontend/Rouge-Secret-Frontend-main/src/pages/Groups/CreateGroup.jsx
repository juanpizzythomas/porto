import React, { useState, useEffect } from 'react';
import { FaLock, FaGlobeAmericas } from 'react-icons/fa';
import { IoMdClose } from 'react-icons/io';
import './CreateGroup.css';
import userAvatar from '../../assets/man.jpg';
import { socialAPI, authAPI } from "../../utils/api";
import { toast } from "react-toastify";

const CreateGroup = ({ onClose }) => {
  const [groupName, setGroupName] = useState('');
  const [groupAbout, setGroupAbout] = useState('');
  const [privacy, setPrivacy] = useState('public');
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [coins, setCoins] = useState('');
  const [suggestedFriends, setSuggestedFriends] = useState([]);
  const [friendSearch, setFriendSearch] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchFriends = async () => {
      try {
        const res = await authAPI.getActiveUsers();
        if (Array.isArray(res.data)) {
          setSuggestedFriends(res.data);
        } else if (Array.isArray(res.data.data)) {
          setSuggestedFriends(res.data.data);
        } else {
          setSuggestedFriends([]);
        }
      } catch (err) {
        setSuggestedFriends([]);
      }
    };
    fetchFriends();
  }, []);

  useEffect(() => {
    // Fetch current user info
    const fetchCurrentUser = async () => {
      try {
        const res = await authAPI.getUserProfile();
        setCurrentUser(res.data.data);
      } catch (err) {
        setCurrentUser(null);
      }
    };
    fetchCurrentUser();
  }, []);

  const toggleFriendSelection = (friend) => {
    setSelectedFriends(prev =>
      prev.some(f => f.id === friend.id)
        ? prev.filter(f => f.id !== friend.id)
        : [...prev, friend]
    );
  };

  const handleCreateGroup = async () => {
    setError('');
    try {
      await socialAPI.createGroup({
        name: groupName,
        about: groupAbout,
        type: privacy,
        coins: privacy === 'private' ? coins : undefined,
        members: selectedFriends.map(f => f.id),
      });
      toast.success("Group created successfully!");
      onClose();
    } catch (err) {
      setError("Failed to create group. Please try again.");
      toast.error("Failed to create group");
    }
  };

  const filteredFriends = suggestedFriends.filter(friend =>
    (friend.first_name + " " + friend.last_name).toLowerCase().includes(friendSearch.toLowerCase()) ||
    friend.username?.toLowerCase().includes(friendSearch.toLowerCase())
  );

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="create-group-modal">
        <div className="modal-header">
          <h2>Create group</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">
            <IoMdClose size={20} />
          </button>
        </div>

        <div className="group-author">
          <img
            src={currentUser?.profile_image || userAvatar}
            alt="User"
            className="author-avatar"
            onError={e => { e.target.src = userAvatar; }}
          />
          <div>
            <div className="author-name">
              {currentUser
                ? `${currentUser.first_name} ${currentUser.last_name}`.trim() || currentUser.username
                : "User"}
            </div>
            <div className="author-role">Admin</div>
          </div>
        </div>

        <div className="group-form">
          <div className="form-section">
            <label htmlFor="group-name-input">Group name</label>
            <input
              id="group-name-input"
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Enter group name"
              className="group-name-input"
              required
              aria-required="true"
            />
          </div>

          <div className="form-section">
            <label htmlFor="group-about-input">Group description</label>
            <textarea
              id="group-about-input"
              value={groupAbout}
              onChange={(e) => setGroupAbout(e.target.value)}
              placeholder="Enter group description"
              className="group-about-input"
              rows={3}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #ddd",
                fontSize: 16,
                resize: "vertical"
              }}
            />
          </div>

          <div className="form-section">
            <label>Choose privacy</label>
            <div className="privacy-options">
              <div
                className={`privacy-option ${privacy === 'public' ? 'active' : ''}`}
                onClick={() => setPrivacy('public')}
                tabIndex={0}
                role="button"
                aria-pressed={privacy === 'public'}
              >
                <FaGlobeAmericas className="privacy-icon" />
                <div>
                  <div className="privacy-title">Public</div>
                  <div className="privacy-subtitle">Anyone can see who's in the group and what they post</div>
                </div>
              </div>
              <div
                className={`privacy-option ${privacy === 'private' ? 'active' : ''}`}
                onClick={() => setPrivacy('private')}
                tabIndex={0}
                role="button"
                aria-pressed={privacy === 'private'}
              >
                <FaLock className="privacy-icon" />
                <div>
                  <div className="privacy-title">Private</div>
                  <div className="privacy-subtitle">Only members can see who's in the group and what they post</div>
                </div>
              </div>
            </div>
            <p className="privacy-note">
              You can change this later in settings.
            </p>
          </div>

          {privacy === 'private' && (
            <div className="form-section">
              <label htmlFor="group-coins-input">Coins needed to join</label>
              <input
                id="group-coins-input"
                type="number"
                min="0"
                value={coins}
                onChange={e => setCoins(e.target.value)}
                placeholder="Enter coins required"
                className="group-coins-input"
                required
                aria-required="true"
              />
            </div>
          )}

          <div className="form-section">
            <label>Invite friends (optional)</label>
            <div className="friends-search-container">
              <input
                type="text"
                placeholder="Search for friends"
                className="friends-search-input"
                value={friendSearch}
                onChange={e => setFriendSearch(e.target.value)}
                aria-label="Search friends"
              />
            </div>
            <div className="suggested-friends-section">
              <div className="suggested-label">Suggested:</div>
              <div className="suggested-friends-list">
                {filteredFriends.map(friend => (
                  <div
                    key={friend.id}
                    className={`friend-item ${selectedFriends.some(f => f.id === friend.id) ? 'selected' : ''}`}
                    onClick={() => toggleFriendSelection(friend)}
                    tabIndex={0}
                    role="button"
                    aria-pressed={selectedFriends.some(f => f.id === friend.id)}
                  >
                    <div className="friend-avatar"></div>
                    <div className="friend-name">
                      {friend.first_name} {friend.last_name} {friend.username && <span style={{color:'#888', fontSize:12}}>({friend.username})</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div style={{ color: "red", textAlign: "center", marginBottom: 8 }}>
            {error}
          </div>
        )}

        <div className="modal-footer">
          <button className="cancel-btn" onClick={onClose}>Cancel</button>
          <button
            className={`create-btn ${groupName.trim() ? 'active' : ''}`}
            onClick={handleCreateGroup}
            disabled={!groupName.trim()}
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateGroup;