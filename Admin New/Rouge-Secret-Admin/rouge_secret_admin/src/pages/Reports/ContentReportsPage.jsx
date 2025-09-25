import React, { useState, useEffect } from 'react';
import { reportsIntegration } from '../../utils/apiIntegration';
import { Loading } from '../../components/common/Loading';
import DataTable from '../../components/common/DataTable';
import { FiFlag, FiAlertCircle, FiCheckCircle, FiXCircle, FiEye } from 'react-icons/fi';
import '../../styles/components/DataTable.css';

const ContentReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchReports();
  }, [filter]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      
      // For demo purposes, using mock data
      // In production, uncomment the API calls below
      
      // const response = await reportsIntegration.getContentReports({
      //   status: filter !== 'all' ? filter : undefined
      // });
      
      // Mock data for demonstration
      const mockReports = [
        {
          id: 1,
          contentType: 'post',
          contentId: 'p12345',
          reportedBy: 'user123',
          reporterName: 'John Smith',
          reason: 'Inappropriate content',
          description: 'This post contains explicit material that violates community guidelines.',
          status: 'pending',
          dateReported: '2023-06-15T10:30:00Z',
          contentOwner: 'user456',
          contentOwnerName: 'Emily Johnson'
        },
        {
          id: 2,
          contentType: 'comment',
          contentId: 'c67890',
          reportedBy: 'user789',
          reporterName: 'Michael Garcia',
          reason: 'Harassment',
          description: 'This comment contains personal attacks and harassment.',
          status: 'resolved',
          dateReported: '2023-06-14T15:45:00Z',
          contentOwner: 'user101',
          contentOwnerName: 'Sarah Wilson',
          resolution: 'Content removed'
        },
        {
          id: 3,
          contentType: 'profile',
          contentId: 'u54321',
          reportedBy: 'user202',
          reporterName: 'David Brown',
          reason: 'Fake profile',
          description: 'This profile appears to be impersonating a celebrity.',
          status: 'dismissed',
          dateReported: '2023-06-13T09:15:00Z',
          contentOwner: 'user303',
          contentOwnerName: 'Alex Thompson',
          resolution: 'No violation found'
        },
        {
          id: 4,
          contentType: 'post',
          contentId: 'p54321',
          reportedBy: 'user404',
          reporterName: 'Jessica Martinez',
          reason: 'Copyright violation',
          description: 'This post contains copyrighted material without permission.',
          status: 'pending',
          dateReported: '2023-06-12T14:20:00Z',
          contentOwner: 'user505',
          contentOwnerName: 'Robert Wilson'
        },
        {
          id: 5,
          contentType: 'message',
          contentId: 'm12345',
          reportedBy: 'user606',
          reporterName: 'Amanda Lee',
          reason: 'Spam',
          description: 'This user is sending unsolicited promotional messages.',
          status: 'resolved',
          dateReported: '2023-06-11T11:10:00Z',
          contentOwner: 'user707',
          contentOwnerName: 'Thomas Clark',
          resolution: 'User warned'
        },
        {
          id: 6,
          contentType: 'post',
          contentId: 'p98765',
          reportedBy: 'user808',
          reporterName: 'Lisa Anderson',
          reason: 'Violence',
          description: 'This post promotes violence and should be removed.',
          status: 'pending',
          dateReported: '2023-06-10T16:30:00Z',
          contentOwner: 'user909',
          contentOwnerName: 'Mark Davis'
        },
        {
          id: 7,
          contentType: 'comment',
          contentId: 'c11111',
          reportedBy: 'user101',
          reporterName: 'Rachel Green',
          reason: 'Hate speech',
          description: 'This comment contains discriminatory language.',
          status: 'resolved',
          dateReported: '2023-06-09T13:45:00Z',
          contentOwner: 'user202',
          contentOwnerName: 'Chris Wilson',
          resolution: 'Comment removed, user suspended'
        },
        {
          id: 8,
          contentType: 'profile',
          contentId: 'u22222',
          reportedBy: 'user303',
          reporterName: 'Kevin Johnson',
          reason: 'Underage user',
          description: 'This user appears to be under 18 years old.',
          status: 'pending',
          dateReported: '2023-06-08T10:20:00Z',
          contentOwner: 'user404',
          contentOwnerName: 'Sophie Brown'
        }
      ];
      
      // Filter reports based on status
      const filteredReports = filter === 'all' 
        ? mockReports 
        : mockReports.filter(report => report.status === filter);
      
      setReports(filteredReports);
    } catch (err) {
      setError('Failed to load reports');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolveReport = async (reportId, resolution) => {
    try {
      // In production, call the API to resolve report
      // await reportsIntegration.resolveReport(reportId, resolution);
      
      // For demo, just update the local state
      setReports(reports.map(report => 
        report.id === reportId 
          ? { ...report, status: 'resolved', resolution } 
          : report
      ));
    } catch (err) {
      setError('Failed to resolve report');
      console.error(err);
    }
  };

  const handleDismissReport = async (reportId) => {
    try {
      // In production, call the API to dismiss report
      // await reportsIntegration.dismissReport(reportId);
      
      // For demo, just update the local state
      setReports(reports.map(report => 
        report.id === reportId 
          ? { ...report, status: 'dismissed', resolution: 'No violation found' } 
          : report
      ));
    } catch (err) {
      setError('Failed to dismiss report');
      console.error(err);
    }
  };

  // Define table columns
  const columns = [
    {
      key: 'id',
      label: 'ID',
      sortable: true
    },
    {
      key: 'contentType',
      label: 'Type',
      sortable: true,
      render: (report) => (
        <span className="capitalize">{report.contentType}</span>
      )
    },
    {
      key: 'reporterName',
      label: 'Reported By',
      sortable: true
    },
    {
      key: 'contentOwnerName',
      label: 'Content Owner',
      sortable: true
    },
    {
      key: 'reason',
      label: 'Reason',
      sortable: true
    },
    {
      key: 'dateReported',
      label: 'Date',
      sortable: true,
      render: (report) => new Date(report.dateReported).toLocaleDateString()
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (report) => (
        <span className={`status-badge ${report.status}`}>
          {report.status}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (report) => (
        <div className="action-buttons">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              // View report details (could open a modal)
              console.log('View report:', report);
            }}
            className="action-btn primary"
          >
            <FiEye /> View
          </button>
          {report.status === 'pending' && (
            <>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleResolveReport(report.id, 'Content removed');
                }}
                className="action-btn success"
              >
                <FiCheckCircle /> Resolve
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleDismissReport(report.id);
                }}
                className="action-btn secondary"
              >
                <FiXCircle /> Dismiss
              </button>
            </>
          )}
          {report.status !== 'pending' && (
            <span className="text-xs text-gray-500">
              {report.resolution || 'No action taken'}
            </span>
          )}
        </div>
      )
    }
  ];

  if (loading && reports.length === 0) {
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
        <h1>Content Reports</h1>
        <div className="time-range-selector">
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="form-input"
          >
            <option value="all">All Reports</option>
            <option value="pending">Pending</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
      </div>
      
      {/* Reports Summary */}
      <div className="stats-list mb-6">
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#ef4444' }}>
            <FiFlag />
          </div>
          <div className="stat-content">
            <div className="stat-value">{reports.length}</div>
            <div className="stat-label">Total Reports</div>
          </div>
        </div>
        
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#f59e0b' }}>
            <FiAlertCircle />
          </div>
          <div className="stat-content">
            <div className="stat-value">{reports.filter(report => report.status === 'pending').length}</div>
            <div className="stat-label">Pending Reports</div>
          </div>
        </div>
        
        <div className="stat-item">
          <div className="stat-icon" style={{ backgroundColor: '#059669' }}>
            <FiCheckCircle />
          </div>
          <div className="stat-content">
            <div className="stat-value">{reports.filter(report => report.status === 'resolved').length}</div>
            <div className="stat-label">Resolved Reports</div>
          </div>
        </div>
      </div>
      
      {/* Reports Table */}
      <DataTable
        data={reports}
        columns={columns}
        itemsPerPage={10}
        searchable={true}
        sortable={true}
        loading={loading}
        emptyMessage="No reports found matching your criteria"
      />
    </div>
  );
};

export default ContentReportsPage;