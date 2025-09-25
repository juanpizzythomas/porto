import React from "react";
import ReactDOM from "react-dom/client";
import "./styles/index.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Context
import { AuthProvider } from './contexts/AuthContext';

import LoginSignUp from "./pages/Auth/LoginSignUp";
import ForgotPass from "./pages/Auth/ForgotPass";
import NewPass from "./pages/Auth/NewPass";
import VerifySignup from "./pages/Auth/Verify";
import Home from "./layouts/Layout/Home";
import Post from "./pages/Feed/Post";
import GroupPage from "./pages/Groups/Group";
import Card from "./pages/Swap/Card";
import Profile from "./pages/Feed/Profile";
import FriendProfile from "./pages/Feed/FriendProfile";
import GroupList from "./pages/Groups/GroupList";
import FriendsList from "./pages/Feed/FriendsList";
import Story from "./pages/Story/Story";

// Storefront layout and nested tab screens
import Storefront from "./pages/Storefront/Storefront";
import FriendStorefront from "./pages/Storefront/FriendStorefront";
import Coins from "./pages/Storefront/Coins";
import AddProduct from "./pages/Storefront/AddProduct";
import CoinsHistory from "./pages/Storefront/CoinsHistory";
// import Balance from "./pages/Storefront/Balance";
// import Earnings from "./pages/Storefront/Earnings";

// Chat layout and nested tab screens
import Chat from "./pages/Chat/Chat";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<LoginSignUp />} />
          <Route path="/forgot-password" element={<ForgotPass />} />
          <Route path="/new-password" element={<NewPass />} />
          <Route path="/login-signup" element={<LoginSignUp />} />
          <Route path="/verify" element={<VerifySignup />} />
          
          {/* Chat in new tab - standalone route */}
          <Route path="/chat-new" element={<Chat />} />
          
          {/* Stories in new tab - standalone route */}
          <Route path="/stories-new" element={<Story />} />
          
          {/* Test routes */}
          <Route path="/test" element={<div>Test route working!</div>} />
          <Route path="/debug" element={<div>Debug route working!</div>} />

          <Route path="/home" element={<Home />}>
            <Route index element={<Post />} />
            <Route path="feed" element={<Post />} />
            <Route path="group/:id" element={<GroupPage />} />
            <Route path="groups" element={<GroupList />} />
            <Route path="card" element={<Card />} />
            <Route path="profile" element={<Profile />} />
            <Route path="profile/:userId" element={<FriendProfile />} />
            <Route path="friend-profile/:userId" element={<FriendProfile />} />
            <Route path="friends" element={<FriendsList />} />
            <Route path="stories" element={<Story />} />

            {/* Storefront section with nested tabs */}
            <Route path="storefront" element={<Storefront />}>
              <Route index element={<FriendStorefront />} /> {/* default tab */}
              <Route path="friendStorefront" element={<FriendStorefront />} />
              <Route path="coins" element={<Coins />} />
              <Route path="products" element={<AddProduct />} />
              <Route path="coinshistory" element={<CoinsHistory />} />
            </Route>

            {/* Chat section with nested tabs */}
            <Route path="chat" element={<Chat />}></Route>
            <Route index element={<Chat />} /> {/* default tab */}

          </Route>
        </Routes>
        
        {/* Toast Notifications */}
        <ToastContainer
          position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />
      </Router>
    </AuthProvider>
  </React.StrictMode>
);