import React, { useState, useEffect } from 'react';
import { dashboardIntegration } from '../../utils/apiIntegration';
import { Loading } from '../../components/common/Loading';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { FiUsers, FiDollarSign, FiMessageSquare, FiFlag } from 'react-icons/fi';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalRevenue: 0,
    pendingReports: 0
  });
  const [userGrowth, setUserGrowth] = useState([]);
  const [revenueBreakdown, setRevenueBreakdown] = useState([]);
  const [contentStats, setContentStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('month');

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // For demo purposes, using mock data
      // In production, uncomment the API calls below
      
      // const dashboardStats = await dashboardIntegration.getDashboardStats();
      // const userGrowthData = await dashboardIntegration.getUserGrowth(timeRange);
      // const revenueData = await dashboardIntegration.getRevenueBreakdown(timeRange);
      // const contentStatsData = await dashboardIntegration.getContentStats();
      
      // Mock data for demonstration
      const dashboardStats = {
        totalUsers: 5280,
        activeUsers: 3150,
        totalRevenue: 12500,
        pendingReports: 24
      };
      
      const userGrowthData = [
        { name: 'Jan', users: 4200 },
        { name: 'Feb', users: 4500 },
        { name: 'Mar', users: 4700 },
        { name: 'Apr', users: 4850 },
        { name: 'May', users: 5100 },
        { name: 'Jun', users: 5280 }
      ];
      
      const revenueData = [
        { name: 'Subscriptions', value: 8500 },
        { name: 'In-app Purchases', value: 2500 },
        { name: 'Advertisements', value: 1500 }
      ];
      
      const contentStatsData = [
        { name: 'Posts', count: 12500 },
        { name: 'Comments', count: 45000 },
        { name: 'Messages', count: 78000 },
        { name: 'Stories', count: 8500 }
      ];
      
      setStats(dashboardStats);
      setUserGrowth(userGrowthData);
      setRevenueBreakdown(revenueData);
      setContentStats(contentStatsData);
    } catch (err) {
      setError('Failed to load dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleTimeRangeChange = (e) => {
    setTimeRange(e.target.value);
  };

  const COLORS = ['#3b82f6', '#059669', '#f59e0b', '#ef4444'];

  if (loading && userGrowth.length === 0) {
    return <Loading />;
  }

  if (error) {
    return (
      <div className="error-message">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="page-header">
        <h1>Dashboard</h1>
        <div className="time-range-selector">
          <select 
            value={timeRange} 
            onChange={handleTimeRangeChange}
            className="form-input"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="year">Last Year</option>
          </select>
        </div>
      </div>
      
      {/* Stats Overview - Horizontal List */}
      <div className="stats-list">
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#3b82f6' }}>
            <FiUsers />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalUsers.toLocaleString()}</div>
            <div className="stat-label">Total Users</div>
          </div>
        </div>
        
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#059669' }}>
            <FiUsers />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.activeUsers.toLocaleString()}</div>
            <div className="stat-label">Active Users</div>
          </div>
        </div>
        
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#8b5cf6' }}>
            <FiDollarSign />
          </div>
          <div className="stat-content">
            <div className="stat-value">${stats.totalRevenue.toLocaleString()}</div>
            <div className="stat-label">Total Revenue</div>
          </div>
        </div>
        
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#ef4444' }}>
            <FiFlag />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.pendingReports}</div>
            <div className="stat-label">Pending Reports</div>
          </div>
        </div>
      </div>
      
      {/* Charts Grid */}
      <div className="charts-grid">
        {/* User Growth Chart */}
        <div className="chart-card">
          <div className="card-header">
            <h3 className="card-title">User Growth</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#ffffff', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="users" stroke="#3b82f6" strokeWidth={2} activeDot={{ r: 8 }} name="Users" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Revenue Breakdown Chart */}
        <div className="chart-card">
          <div className="card-header">
            <h3 className="card-title">Revenue Breakdown</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={revenueBreakdown}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {revenueBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => `$${value}`}
                  contentStyle={{ 
                    backgroundColor: '#ffffff', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Content Stats */}
      <div className="chart-card full-width">
        <div className="card-header">
          <h3 className="card-title">Content Statistics</h3>
        </div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={contentStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#ffffff', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Bar dataKey="count" fill="#3b82f6" name="Count" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;