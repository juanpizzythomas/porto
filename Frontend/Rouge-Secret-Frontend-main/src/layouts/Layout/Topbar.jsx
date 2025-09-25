import React, { useState, useRef, useEffect } from "react";
import { FiSearch, FiMenu, FiMessageCircle, FiLogOut, FiSettings, FiUser } from "react-icons/fi";
import { IoMdNotificationsOutline } from "react-icons/io";
import { useNavigate } from "react-router-dom";
import "./Home.css";
import desktoplogo from "../../assets/Landscape_Logo.png";
import man from "../../assets/man.jpg";
import { authIntegration } from "../../utils/apiIntegration";

const genderOptions = ["Male", "Female", "Other"];

export default function TopBar({ onSidebarToggle }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [selectedGender, setSelectedGender] = useState("Gender");
  const dropdownRef = useRef(null);
  const profileDropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authIntegration.logout();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/auth');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <header className="top-bar">
      <div className="logo-container">
        <button
          className="sidebar-toggle-btn"
          aria-label="Open sidebar"
          onClick={onSidebarToggle}
        >
          <FiMenu />
        </button>
        <img src={desktoplogo} alt="Desktop Logo" className="desktop-logo" />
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
          <img 
            src={man} 
            alt="User avatar" 
            className="user-avatar" 
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
          />
          {profileDropdownOpen && (
            <div className="profile-dropdown-menu">
              <div className="profile-dropdown-item" onClick={() => navigate('/home/profile')}>
                <FiUser /> Profile
              </div>
              <div className="profile-dropdown-item" onClick={() => navigate('/home/settings')}>
                <FiSettings /> Settings
              </div>
              <div className="profile-dropdown-item" onClick={handleLogout}>
                <FiLogOut /> Logout
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}