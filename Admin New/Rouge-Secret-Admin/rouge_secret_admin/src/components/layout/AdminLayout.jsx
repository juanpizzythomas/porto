import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Topbar from '../navigation/Topbar';
import Sidebar from '../navigation/Sidebar';
import '../../styles/layout.css';

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="admin-layout">
      <Topbar toggleSidebar={toggleSidebar} />
      <div className="main-container">
        <Sidebar isOpen={sidebarOpen} />
        <main className={`main-content ${sidebarOpen ? '' : 'sidebar-closed'}`}>
          <div className="page-container">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;