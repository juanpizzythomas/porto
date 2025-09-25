import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { FiMenu, FiLogOut, FiSettings, FiUser } from "react-icons/fi";

const Topbar = ({ onSidebarToggle }) => {
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <header className="topbar">
      <div className="logo-container">
        <button
          className="sidebar-toggle-btn"
          aria-label="Toggle sidebar"
          onClick={onSidebarToggle}
        >
          <FiMenu />
        </button>
        <h1 className="logo-text">Rouge Secret Admin</h1>
      </div>
      
      <div className="topbar-right">
        <div className="profile-dropdown" ref={profileDropdownRef}>
          <button 
            className="profile-btn"
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
          >
            <span className="profile-name">{user?.name || user?.email || 'Admin'}</span>
            <FiUser className="ml-2" />
          </button>
          
          {profileDropdownOpen && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={() => navigate('/profile')}>
                <FiUser className="mr-2" /> Profile
              </button>
              <button className="dropdown-item" onClick={() => navigate('/settings')}>
                <FiSettings className="mr-2" /> Settings
              </button>
              <button className="dropdown-item" onClick={handleLogout}>
                <FiLogOut className="mr-2" /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;