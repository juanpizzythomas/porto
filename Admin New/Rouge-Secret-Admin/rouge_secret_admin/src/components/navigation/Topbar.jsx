import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiMenu, FiMessageCircle, FiSettings, FiUser } from 'react-icons/fi';
import { IoMdNotificationsOutline } from 'react-icons/io';
import '../../styles/navigation/Topbar.css';

const genderOptions = ["Male", "Female", "Other"];

const Topbar = ({ toggleSidebar }) => {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [selectedGender, setSelectedGender] = useState("Gender");
  const dropdownRef = useRef(null);
  const profileDropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <header className="top-bar">
      <div className="logo-container">
        <button
          className="sidebar-toggle-btn"
          aria-label="Open sidebar"
          onClick={toggleSidebar}
        >
          <FiMenu />
        </button>
        <div className="logo-text">
          <span className="logo-title">Rouge Secret</span>
          <span className="logo-subtitle">Admin Panel</span>
        </div>
      </div>
      
      <div className="center-bar">
        <div className="search-bar">
          <div className="nav-icons">
            <FiSearch />
          </div>
          <input type="text" placeholder="Type in Search" />
          <div className="gender-dropdown" ref={dropdownRef}>
            <button
              className="gender-btn"
              onClick={() => setDropdownOpen((open) => !open)}
              aria-haspopup="listbox"
              aria-expanded={dropdownOpen}
            >
              {selectedGender}
            </button>
            {dropdownOpen && (
              <ul className="gender-dropdown-list" role="listbox">
                {genderOptions.map((option) => (
                  <li
                    key={option}
                    className="gender-dropdown-item"
                    onClick={() => {
                      setSelectedGender(option);
                      setDropdownOpen(false);
                    }}
                    role="option"
                    aria-selected={selectedGender === option}
                  >
                    {option}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      
      <div className="nav-icons">
        <div className="nav-icon" tabIndex={0}><FiMessageCircle /></div>
        <div className="nav-icon" tabIndex={0}><IoMdNotificationsOutline /></div>
        <div className="profile-dropdown" ref={profileDropdownRef}>
          <div 
            className="user-avatar" 
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
          >
            A
          </div>
          {profileDropdownOpen && (
            <div className="profile-dropdown-menu">
              <div className="profile-dropdown-item" onClick={() => navigate('/profile')}>
                <FiUser /> Profile
              </div>
              <div className="profile-dropdown-item" onClick={() => navigate('/settings')}>
                <FiSettings /> Settings
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;