import React, { useState, useEffect } from 'react';
import { reportsIntegration } from '../../utils/apiIntegration';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const ReportsPage = () => {
  const [userGrowthData, setUserGrowthData] = useState([]);
  const [revenueData, setRevenueData] = useState([]);
  const [contentReports, setContentReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('month');

  useEffect(() => {
    fetchReportsData();
  }, [selectedPeriod]);

  const fetchReportsData = async () => {
    try {
      setLoading(true);
      
      // For demo purposes, using mock data
      // In production, uncomment the API calls below
      
      // const userGrowth = await reportsIntegration.getUserGrowthReport(selectedPeriod);
      // const revenueBreakdown = await reportsIntegration.getRevenueBreakdown(selectedPeriod);
      // const reports = await reportsIntegration.getContentReports();
      
      // Mock data for demonstration
      const userGrowth = [
        { name: 'Jan', users: 400 },
        { name: 'Feb', users: 600 },
        { name: 'Mar', users: 550 },
        { name: 'Apr', users: 700 },
        { name: 'May', users: 900 },
        { name: 'Jun', users: 800 }
      ];
      
      const revenueBreakdown = [
        { name: 'Subscriptions', value: 2500 },
        { name: 'In-app Purchases', value: 1000 },
        { name: 'Ads', value: 500 }
      ];
      
      const reports = [
        { id: 1, type: 'Post', reportedBy: 'user123', reason: 'Inappropriate content', status: 'pending', date: '2023-06-15' },
        { id: 2, type: 'Comment', reportedBy: 'user456', reason: 'Harassment', status: 'resolved', date: '2023-06-14' },
        { id: 3, type: 'Profile', reportedBy: 'user789', reason: 'Fake account', status: 'pending', date: '2023-06-13' },
      ];
      
      setUserGrowthData(userGrowth);
      setRevenueData(revenueBreakdown);
      setContentReports(reports);
    } catch (err) {
      setError('Failed to load reports data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (e) => {
    setSelectedPeriod(e.target.value);
  };

  const handleResolveReport = (reportId) => {
    // In production, call the API to resolve the report
    // For demo, just update the local state
    setContentReports(contentReports.map(report => 
      report.id === reportId ? { ...report, status: 'resolved' } : report
    ));
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  if (loading && userGrowthData.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Reports</h2>
        <div>
          <select 
            value={selectedPeriod} 
            onChange={handlePeriodChange}
            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="year">Last Year</option>
          </select>
        </div>
      </div>
      
      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* User Growth Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">User Growth</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userGrowthData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="users" stroke="#3b82f6" activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Revenue Breakdown Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Revenue Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={revenueData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {revenueData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `$${value}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Content Reports Table */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Content Reports</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>Reported By</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contentReports.map(report => (
                <tr key={report.id}>
                  <td>{report.id}</td>
                  <td>{report.type}</td>
                  <td>{report.reportedBy}</td>
                  <td>{report.reason}</td>
                  <td>
                    <span className={`px-2 py-1 rounded text-xs ${report.status === 'resolved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {report.status}
                    </span>
                  </td>
                  <td>{report.date}</td>
                  <td>
                    {report.status === 'pending' && (
                      <button 
                        onClick={() => handleResolveReport(report.id)}
                        className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-xs"
                      >
                        Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;