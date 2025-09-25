import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FiHome, FiUsers, FiDollarSign, FiFileText } from "react-icons/fi";

const Sidebar = ({ isOpen }) => {
  const location = useLocation();

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: <FiHome /> },
    { path: "/users", label: "User Management", icon: <FiUsers /> },
    { path: "/earnings", label: "User Earnings", icon: <FiDollarSign /> },
    { path: "/reports", label: "Content Reports", icon: <FiFileText /> },
  ];

  return (
    <div className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
      <div className="sidebar-header">
        <h2 className="sidebar-title">Rouge Secret</h2>
        <p className="sidebar-subtitle">Admin Panel</p>
      </div>
      
      <nav className="sidebar-nav">
        <ul className="nav-list">
          {navItems.map((item) => (
            <li key={item.path} className="nav-item">
              <Link
                to={item.path}
                className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
};

export default Sidebar;