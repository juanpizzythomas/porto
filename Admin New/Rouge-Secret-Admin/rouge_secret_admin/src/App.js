import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from './components/layout/AdminLayout';
import Dashboard from './pages/Dashboard/Dashboard';
import UserManagement from './pages/Users/UserManagement';
import EarningsPage from './pages/Earnings/EarningsPage';
import ContentReportsPage from './pages/Reports/ContentReportsPage';
import ProductApproval from './pages/Store/ProductApproval';
import './styles/App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Direct route to dashboard without authentication */}
          <Route 
            path="/" 
            element={<AdminLayout />}
          >
            {/* Default route redirects to dashboard */}
            <Route index element={<Navigate to="/dashboard" replace />} />
            
            {/* Main navigation routes */}
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="earnings" element={<EarningsPage />} />
            <Route path="reports" element={<ContentReportsPage />} />
            <Route path="product-approval" element={<ProductApproval />} />
          </Route>

          {/* Catch all route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;