import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  FiHome, 
  FiUsers, 
  FiDollarSign, 
  FiFlag,
  FiSettings,
  FiShoppingBag,
  FiBarChart2,
  FiShield
} from 'react-icons/fi';
import '../../styles/navigation/Sidebar.css';

const Sidebar = ({ isOpen }) => {
  const location = useLocation();
  
  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <aside className={`sidebar ${isOpen ? '' : 'closed'}`} role="navigation">
      <nav>
        <div className="nav-section">
          <NavLink to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
            <FiHome /> Dashboard
          </NavLink>
          <div className="separator"></div>
        </div>
        
        <div className="nav-section">
          <strong>Management</strong>
          <NavLink to="/users" className={`nav-item ${isActive('/users') ? 'active' : ''}`}>
            <FiUsers /> User Management
          </NavLink>
          <NavLink to="/earnings" className={`nav-item ${isActive('/earnings') ? 'active' : ''}`}>
            <FiDollarSign /> User Earnings
          </NavLink>
          <NavLink to="/reports" className={`nav-item ${isActive('/reports') ? 'active' : ''}`}>
            <FiFlag /> Content Reports
          </NavLink>
          <NavLink to="/product-approval" className={`nav-item ${isActive('/product-approval') ? 'active' : ''}`}>
            <FiShoppingBag /> Product Approval
          </NavLink>
          <div className="separator"></div>
        </div>
        
        <div className="nav-section">
          <strong>Analytics</strong>
          <NavLink to="/analytics" className={`nav-item ${isActive('/analytics') ? 'active' : ''}`}>
            <FiBarChart2 /> Analytics
          </NavLink>
          <div className="separator"></div>
        </div>
        
        <div className="nav-section">
          <strong>System</strong>
          <NavLink to="/settings" className={`nav-item ${isActive('/settings') ? 'active' : ''}`}>
            <FiSettings /> Settings
          </NavLink>
          <NavLink to="/security" className={`nav-item ${isActive('/security') ? 'active' : ''}`}>
            <FiShield /> Security
          </NavLink>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;