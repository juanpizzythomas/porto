import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Topbar from '../components/common/Topbar';
import Sidebar from '../components/common/Sidebar';
import '../styles/layout.css';
import '../styles/topbar.css';
import '../styles/sidebar.css';

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="admin-layout">
      <Sidebar isOpen={sidebarOpen} />
      
      <div className={`main-container ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
        <Topbar onSidebarToggle={toggleSidebar} />
        
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;