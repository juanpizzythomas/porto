import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import "./MobileLayout.css";
import { FiSearch } from "react-icons/fi";
import { IoMdNotificationsOutline } from "react-icons/io";
import { FaBars } from "react-icons/fa";
import Sidebar from "./Sidebar";
import mobileLogo from "../../assets/Landscape_Logo.png";

const MobileLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="mobile-app">
      {/* Top Bar */}
      <div className="mobile-top-bar">
        <button className="mobile-menu-toggle" onClick={toggleSidebar}>
          <FaBars />
        </button>
        
        <img src={mobileLogo} alt="Logo" className="mobile-logo" />
        <div className="mobile-top-icons">
          <FiSearch className="mobile-icon" />
          <IoMdNotificationsOutline className="mobile-icon" />
        </div>
      </div>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div className="mobile-sidebar-overlay" onClick={toggleSidebar}>
          <div 
            className="mobile-sidebar-content" 
            onClick={(e) => e.stopPropagation()}
          >
            <Sidebar onClose={toggleSidebar} />
          </div>
        </div>
      )}

      {/* Rest of your mobile layout */}
      <main className="mobile-main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default MobileLayout;