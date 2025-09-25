import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Context
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Components
import { Loading } from './layouts/common';

// Auth Components
import LoginSignUpRefactored from './pages/Auth/LoginSignUp';
import EmailVerification from './pages/Auth/EmailVerification';

// Main Components
import Home from './layouts/Layout/Home';
import Feed from './pages/Feed/Feed';
import Chat from './pages/Chat/Chat';
import LiveStreaming from './pages/Streaming/LiveStreaming';
import Store from './layouts/Store/Store';
import Profile from './pages/Feed/Profile';
import Card from './pages/Swap/Card';
import Story from './pages/Story/Story';
import CreateGroup from './pages/Groups/CreateGroup';
import Group from './pages/Groups/Group';
import Friends from './pages/Feed/Friends';
import Events from './pages/Feed/Events';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  console.log('ProtectedRoute - isAuthenticated:', isAuthenticated, 'loading:', loading);

  if (loading) {
    return <Loading />;
  }

  // For debugging, let's temporarily allow access
  if (!isAuthenticated) {
    console.log('User not authenticated, redirecting to auth');
    return <Navigate to="/auth" replace />;
  }

  return children;
};

// Public Route Component (redirects to home if authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  console.log('PublicRoute - isAuthenticated:', isAuthenticated, 'loading:', loading);

  if (loading) {
    return <Loading />;
  }

  return !isAuthenticated ? children : <Navigate to="/feed" replace />;
};

// Simple test component
const TestChat = () => (
  <div style={{ padding: '20px', fontSize: '18px' }}>
    <h1>Chat Test Page</h1>
    <p>If you can see this, the routing is working!</p>
    <p>This is a test route for the chat functionality.</p>
  </div>
);

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route 
              path="/auth" 
              element={
                <PublicRoute>
                  <LoginSignUpRefactored />
                </PublicRoute>
              } 
            />
            <Route 
              path="/verify-email" 
              element={
                <PublicRoute>
                  <EmailVerification />
                </PublicRoute>
              } 
            />

            {/* Test route */}
            <Route path="/test" element={<TestChat />} />

            {/* Chat in new tab - standalone route */}
            <Route 
              path="/chat-new" 
              element={
                <ProtectedRoute>
                  <Chat />
                </ProtectedRoute>
              } 
            />

            {/* Public chat route for testing */}
            <Route path="/chat-public" element={<Chat />} />

            {/* Debug route */}
            <Route path="/debug" element={<div>Debug route working!</div>} />

            {/* Protected Routes - Nested under Home layout */}
            <Route 
              path="/" 
              element={
                <ProtectedRoute>
                  <Home />
                </ProtectedRoute>
              } 
            >
              {/* Default route redirects to feed */}
              <Route index element={<Navigate to="/feed" replace />} />
              
              {/* Main navigation routes */}
              <Route path="feed" element={<Feed />} />
              <Route path="chat" element={<Chat />} />
              <Route path="streaming" element={<LiveStreaming />} />
              <Route path="store" element={<Store />} />
              <Route path="profile" element={<Profile />} />
              <Route path="swipe" element={<Card />} />
              <Route path="stories" element={<Story />} />
              <Route path="groups" element={<Group />} />
              <Route path="groups/create" element={<CreateGroup />} />
              <Route path="groups/:id" element={<Group />} />
              
              {/* Additional routes that might be needed */}
              <Route path="friends" element={<Friends />} />
              <Route path="events" element={<Events />} />
            </Route>

            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/" replace />} />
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
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
