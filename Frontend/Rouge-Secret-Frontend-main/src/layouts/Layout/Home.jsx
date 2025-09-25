import React, { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import "./Home.css";
import Sidebar from "./Sidebar";
import TopBar from "./Topbar";
import RightSidebar from "./RightSidebar";
import MobileLayout from "./MobileLayout";

const Home = () => {
  const [isMobile, setIsMobile] = useState(false);

  // Check screen size on mount and resize
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);

    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Render mobile layout for screens < 768px
  if (isMobile) {
    return <MobileLayout />;
  }

  // Render desktop layout for screens >= 768px
  return (
    <div className="desktop-app">
      <TopBar />
      <div className="content-wrapper">
        <Sidebar />
        <main className="main-content">
          <Outlet />
        </main>
        <RightSidebar />
      </div>
    </div>
  );
};

export default Home;


