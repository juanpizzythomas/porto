import React, { useState, useEffect } from 'react';
import { earningsIntegration } from '../../utils/apiIntegration';
import { Loading } from '../../components/common/Loading';
import DataTable from '../../components/common/DataTable';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { FiDollarSign, FiUsers, FiCreditCard, FiCheck, FiClock } from 'react-icons/fi';
import '../../styles/components/DataTable.css';

const EarningsPage = () => {
  const [earningsOverview, setEarningsOverview] = useState({
    totalEarnings: 0,
    pendingPayouts: 0,
    completedPayouts: 0
  });
  const [earningsHistory, setEarningsHistory] = useState([]);
  const [userEarnings, setUserEarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('month');

  useEffect(() => {
    fetchEarningsData();
  }, [selectedPeriod]);

  const fetchEarningsData = async () => {
    try {
      setLoading(true);
      
      // For demo purposes, using mock data
      // In production, uncomment the API calls below
      
      // const overview = await earningsIntegration.getEarningsOverview();
      // const history = await earningsIntegration.getEarningsHistory(selectedPeriod);
      
      // Mock data for demonstration
      const overview = {
        totalEarnings: 4000,
        pendingPayouts: 1500,
        completedPayouts: 2500
      };
      
      const history = [
        { month: 'Jan', earnings: 2500 },
        { month: 'Feb', earnings: 3000 },
        { month: 'Mar', earnings: 3500 },
        { month: 'Apr', earnings: 3200 },
        { month: 'May', earnings: 4000 },
        { month: 'Jun', earnings: 3800 }
      ];
      
      const topUsers = [
        { id: 1, name: 'John Smith', username: 'johnsmith', earnings: 500, payoutStatus: 'completed', lastPayout: '2023-06-15T10:30:00Z' },
        { id: 2, name: 'Emily Johnson', username: 'emilyjohnson', earnings: 350, payoutStatus: 'pending', lastPayout: '2023-06-10T14:20:00Z' },
        { id: 3, name: 'Michael Garcia', username: 'michaelgarcia', earnings: 300, payoutStatus: 'completed', lastPayout: '2023-06-12T09:15:00Z' },
        { id: 4, name: 'Sarah Wilson', username: 'sarahwilson', earnings: 250, payoutStatus: 'pending', lastPayout: '2023-06-08T16:45:00Z' },
        { id: 5, name: 'David Brown', username: 'davidbrown', earnings: 200, payoutStatus: 'completed', lastPayout: '2023-06-14T11:30:00Z' },
        { id: 6, name: 'Jennifer Lee', username: 'jenniferlee', earnings: 180, payoutStatus: 'pending', lastPayout: '2023-06-05T13:20:00Z' },
        { id: 7, name: 'Robert Wilson', username: 'robertwilson', earnings: 150, payoutStatus: 'completed', lastPayout: '2023-06-11T08:45:00Z' },
        { id: 8, name: 'Amanda Clark', username: 'amandaclark', earnings: 120, payoutStatus: 'pending', lastPayout: '2023-06-07T15:10:00Z' },
        { id: 9, name: 'Thomas Martin', username: 'thomasmartin', earnings: 100, payoutStatus: 'completed', lastPayout: '2023-06-13T12:30:00Z' },
        { id: 10, name: 'Lisa Anderson', username: 'lisaanderson', earnings: 80, payoutStatus: 'pending', lastPayout: '2023-06-06T10:15:00Z' }
      ];
      
      setEarningsOverview(overview);
      setEarningsHistory(history);
      setUserEarnings(topUsers);
    } catch (err) {
      setError('Failed to load earnings data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (e) => {
    setSelectedPeriod(e.target.value);
  };

  const handleUpdatePayoutStatus = (userId, newStatus) => {
    // In production, call the API to update payout status
    // For demo, just update the local state
    setUserEarnings(userEarnings.map(user => 
      user.id === userId ? { ...user, payoutStatus: newStatus } : user
    ));
  };

  // Define table columns
  const columns = [
    {
      key: 'id',
      label: 'ID',
      sortable: true
    },
    {
      key: 'name',
      label: 'User',
      sortable: true,
      render: (user) => (
        <div className="user-info">
          <div className="user-name">{user.name}</div>
          <div className="user-username">@{user.username}</div>
        </div>
      )
    },
    {
      key: 'earnings',
      label: 'Earnings',
      sortable: true,
      render: (user) => (
        <span className="price-display">${user.earnings.toLocaleString()}</span>
      )
    },
    {
      key: 'payoutStatus',
      label: 'Payout Status',
      sortable: true,
      render: (user) => (
        <span className={`status-badge ${user.payoutStatus}`}>
          {user.payoutStatus}
        </span>
      )
    },
    {
      key: 'lastPayout',
      label: 'Last Payout',
      sortable: true,
      render: (user) => new Date(user.lastPayout).toLocaleDateString()
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (user) => (
        <div className="action-buttons">
          {user.payoutStatus === 'pending' ? (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleUpdatePayoutStatus(user.id, 'completed');
              }}
              className="action-btn success"
            >
              <FiCheck /> Mark as Paid
            </button>
          ) : (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleUpdatePayoutStatus(user.id, 'pending');
              }}
              className="action-btn warning"
            >
              <FiClock /> Mark as Pending
            </button>
          )}
        </div>
      )
    }
  ];

  if (loading && earningsHistory.length === 0) {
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
    <div>
      <div className="page-header">
        <h1>User Earnings</h1>
        <div className="time-range-selector">
          <select 
            value={selectedPeriod} 
            onChange={handlePeriodChange}
            className="form-input"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="year">Last Year</option>
          </select>
        </div>
      </div>
      
      {/* Earnings Overview */}
      <div className="stats-list mb-6">
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#059669' }}>
            <FiDollarSign />
          </div>
          <div className="stat-content">
            <div className="stat-value">${earningsOverview.totalEarnings.toLocaleString()}</div>
            <div className="stat-label">Monthly Earnings</div>
          </div>
        </div>
        
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#3b82f6' }}>
            <FiUsers />
          </div>
          <div className="stat-content">
            <div className="stat-value">${earningsOverview.pendingPayouts.toLocaleString()}</div>
            <div className="stat-label">Pending Payouts</div>
          </div>
        </div>
        
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#8b5cf6' }}>
            <FiCreditCard />
          </div>
          <div className="stat-content">
            <div className="stat-value">${earningsOverview.completedPayouts.toLocaleString()}</div>
            <div className="stat-label">Completed Payouts</div>
          </div>
        </div>
      </div>
      
      {/* Earnings History Chart */}
      <div className="chart-card mb-6">
        <div className="card-header">
          <h3 className="card-title">Earnings History</h3>
        </div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={earningsHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip 
                formatter={(value) => `$${value}`}
                contentStyle={{ 
                  backgroundColor: '#ffffff', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Bar dataKey="earnings" fill="#3b82f6" name="Earnings" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      {/* Top Earners Table */}
      <div className="chart-card">
        <div className="card-header">
          <h3 className="card-title">Top Earners</h3>
        </div>
        <DataTable
          data={userEarnings}
          columns={columns}
          itemsPerPage={10}
          searchable={true}
          sortable={true}
          loading={false}
          emptyMessage="No earnings data found"
        />
      </div>
    </div>
  );
};

export default EarningsPage;