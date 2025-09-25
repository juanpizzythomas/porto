import React, { useEffect, useState } from "react";
import {
  FaHome, FaUser, FaComments, FaHeart, FaUsers, FaNewspaper,
  FaBookOpen, FaCalendar, FaStore, FaVideo, FaTimes,
} from "react-icons/fa";
import "./Sidebar.css";
import { Link, useLocation } from 'react-router-dom';
import { socialAPI } from "../../utils/api";

export default function Sidebar({ onClose }) {
  const [groups, setGroups] = useState([]);
  const location = useLocation();

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await socialAPI.getGroups();
        // Support for paginated or direct array response
        if (Array.isArray(res.data)) {
          setGroups(res.data);
        } else if (Array.isArray(res.data.results)) {
          setGroups(res.data.results);
        } else if (Array.isArray(res.data.data)) {
          setGroups(res.data.data);
        } else {
          setGroups([]);
        }
      } catch (err) {
        console.error('Error fetching groups:', err);
        setGroups([]);
      }
    };
    fetchGroups();
  }, []);

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <aside className="sidebar" role="navigation">
      {onClose && (
        <button className="sidebar-close-btn" onClick={onClose} aria-label="Close sidebar">
          <FaTimes />
        </button>
      )}
      <nav>
        <div className="nav-section">
          <Link to="/home/feed" className={`nav-item ${isActive('/home/feed') ? 'active' : ''}`}>
            <FaHome /> Feed
          </Link>
          <Link to="/home/profile" className={`nav-item ${isActive('/home/profile') ? 'active' : ''}`}>
            <FaUser /> Profile
          </Link>
          <Link to="/home/groups" className={`nav-item ${isActive('/home/groups') ? 'active' : ''}`}>
            <FaUsers /> Groups
          </Link>
          <div className="separator"></div>
        </div>
        
        <div className="nav-section">
          <strong>Features</strong>
          <button 
            onClick={() => window.open('/chat-new', '_blank')}
            className={`nav-item ${isActive('/home/chat') ? 'active' : ''}`}
            style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }}
          >
            <FaComments /> Messages
          </button>
          <button 
            onClick={() => window.open('/stories-new', '_blank')}
            className={`nav-item ${isActive('/home/stories') ? 'active' : ''}`}
            style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }}
          >
            <FaBookOpen /> Stories
          </button>
          <Link to="/home/card" className={`nav-item ${isActive('/home/card') ? 'active' : ''}`}>
            <FaHeart /> Start Swiping
          </Link>
          <Link to="/home/friends" className={`nav-item ${isActive('/home/friends') ? 'active' : ''}`}>
            <FaUsers /> Friends
          </Link>
          <Link to="/home/storefront" className={`nav-item ${isActive('/home/storefront') ? 'active' : ''}`}>
            <FaStore /> Storefront
          </Link>
          <div className="separator"></div>
        </div>
        
        <div className="nav-section">
          <strong>Groups</strong>
          {groups.slice(0, 5).map((group) => (
            <Link
              key={group.id}
              to={`/home/group/${group.id}`}
              className={`group-item ${isActive(`/home/group/${group.id}`) ? 'active' : ''}`}
            >
              <img
                src={group.avatar || "https://ui-avatars.com/api/?name=" + group.name}
                alt={group.name}
                className="group-avatar"
                onError={(e) => {
                  e.target.src = "https://ui-avatars.com/api/?name=" + group.name;
                }}
              />
              <span className="group-name">{group.name}</span>
            </Link>
          ))}
          {groups.length > 5 && (
            <Link to="/home/groups" className="group-item see-all">
              <span>See all groups</span>
            </Link>
          )}
        </div>
      </nav>
    </aside>
  );
}