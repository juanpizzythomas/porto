import React, { useState, useEffect } from 'react';
import { userIntegration } from '../../utils/apiIntegration';
import { Loading } from '../../components/common/Loading';
import DataTable from '../../components/common/DataTable';
import { FiUserX, FiUserCheck, FiTrash2, FiEye } from 'react-icons/fi';
import '../../styles/components/DataTable.css';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      // For demo purposes, using mock data
      // In production, uncomment the API calls below
      
      // const response = await userIntegration.getUsers();
      
      // Mock data for demonstration
      const mockUsers = [
        {
          id: 1,
          username: 'johnsmith',
          name: 'John Smith',
          email: 'john.smith@example.com',
          joinDate: '2023-01-15T10:30:00Z',
          status: 'active',
          profilePicture: 'https://randomuser.me/api/portraits/men/1.jpg',
          lastActive: '2023-06-15T14:25:00Z',
          postCount: 45,
          reportCount: 0
        },
        {
          id: 2,
          username: 'emilyjohnson',
          name: 'Emily Johnson',
          email: 'emily.johnson@example.com',
          joinDate: '2023-02-20T08:15:00Z',
          status: 'active',
          profilePicture: 'https://randomuser.me/api/portraits/women/2.jpg',
          lastActive: '2023-06-14T19:10:00Z',
          postCount: 32,
          reportCount: 1
        },
        {
          id: 3,
          username: 'michaelgarcia',
          name: 'Michael Garcia',
          email: 'michael.garcia@example.com',
          joinDate: '2023-03-05T12:45:00Z',
          status: 'banned',
          profilePicture: 'https://randomuser.me/api/portraits/men/3.jpg',
          lastActive: '2023-05-20T11:30:00Z',
          postCount: 28,
          reportCount: 5
        },
        {
          id: 4,
          username: 'sarahwilson',
          name: 'Sarah Wilson',
          email: 'sarah.wilson@example.com',
          joinDate: '2023-03-18T15:20:00Z',
          status: 'active',
          profilePicture: 'https://randomuser.me/api/portraits/women/4.jpg',
          lastActive: '2023-06-15T09:45:00Z',
          postCount: 56,
          reportCount: 0
        },
        {
          id: 5,
          username: 'davidbrown',
          name: 'David Brown',
          email: 'david.brown@example.com',
          joinDate: '2023-04-02T09:10:00Z',
          status: 'active',
          profilePicture: 'https://randomuser.me/api/portraits/men/5.jpg',
          lastActive: '2023-06-13T16:50:00Z',
          postCount: 19,
          reportCount: 2
        },
        {
          id: 6,
          username: 'jenniferlee',
          name: 'Jennifer Lee',
          email: 'jennifer.lee@example.com',
          joinDate: '2023-04-15T11:25:00Z',
          status: 'active',
          profilePicture: 'https://randomuser.me/api/portraits/women/6.jpg',
          lastActive: '2023-06-14T13:15:00Z',
          postCount: 41,
          reportCount: 0
        },
        {
          id: 7,
          username: 'robertwilson',
          name: 'Robert Wilson',
          email: 'robert.wilson@example.com',
          joinDate: '2023-05-01T14:40:00Z',
          status: 'banned',
          profilePicture: 'https://randomuser.me/api/portraits/men/7.jpg',
          lastActive: '2023-05-25T10:20:00Z',
          postCount: 12,
          reportCount: 8
        },
        {
          id: 8,
          username: 'amandaclark',
          name: 'Amanda Clark',
          email: 'amanda.clark@example.com',
          joinDate: '2023-05-12T08:55:00Z',
          status: 'active',
          profilePicture: 'https://randomuser.me/api/portraits/women/8.jpg',
          lastActive: '2023-06-15T11:05:00Z',
          postCount: 23,
          reportCount: 1
        },
        {
          id: 9,
          username: 'thomasmartin',
          name: 'Thomas Martin',
          email: 'thomas.martin@example.com',
          joinDate: '2023-05-20T16:30:00Z',
          status: 'active',
          profilePicture: 'https://randomuser.me/api/portraits/men/9.jpg',
          lastActive: '2023-06-14T15:40:00Z',
          postCount: 15,
          reportCount: 0
        },
        {
          id: 10,
          username: 'lisaanderson',
          name: 'Lisa Anderson',
          email: 'lisa.anderson@example.com',
          joinDate: '2023-06-01T10:15:00Z',
          status: 'active',
          profilePicture: 'https://randomuser.me/api/portraits/women/10.jpg',
          lastActive: '2023-06-15T08:30:00Z',
          postCount: 8,
          reportCount: 0
        }
      ];
      
      setUsers(mockUsers);
    } catch (err) {
      setError('Failed to load users');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBanUser = async (userId) => {
    try {
      // In production, call the API to ban user
      // await userIntegration.banUser(userId);
      
      // For demo, just update the local state
      setUsers(users.map(user => 
        user.id === userId ? { ...user, status: 'banned' } : user
      ));
    } catch (err) {
      setError('Failed to ban user');
      console.error(err);
    }
  };

  const handleUnbanUser = async (userId) => {
    try {
      // In production, call the API to unban user
      // await userIntegration.unbanUser(userId);
      
      // For demo, just update the local state
      setUsers(users.map(user => 
        user.id === userId ? { ...user, status: 'active' } : user
      ));
    } catch (err) {
      setError('Failed to unban user');
      console.error(err);
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      // In production, call the API to delete user
      // await userIntegration.deleteUser(userId);
      
      // For demo, just update the local state
      setUsers(users.filter(user => user.id !== userId));
    } catch (err) {
      setError('Failed to delete user');
      console.error(err);
    }
  };

  const openUserModal = (user) => {
    setSelectedUser(user);
    setShowModal(true);
  };

  const closeUserModal = () => {
    setSelectedUser(null);
    setShowModal(false);
  };

  // Define table columns
  const columns = [
    {
      key: 'id',
      label: 'ID',
      sortable: true
    },
    {
      key: 'user',
      label: 'User',
      render: (user) => (
        <div className="user-avatar">
          <img src={user.profilePicture} alt={user.name} />
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <div className="user-username">@{user.username}</div>
          </div>
        </div>
      )
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true
    },
    {
      key: 'joinDate',
      label: 'Join Date',
      sortable: true,
      render: (user) => new Date(user.joinDate).toLocaleDateString()
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (user) => (
        <span className={`status-badge ${user.status}`}>
          {user.status}
        </span>
      )
    },
    {
      key: 'postCount',
      label: 'Posts',
      sortable: true
    },
    {
      key: 'reportCount',
      label: 'Reports',
      sortable: true,
      render: (user) => (
        <span className={`status-badge ${user.reportCount > 0 ? 'warning' : 'secondary'}`}>
          {user.reportCount}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (user) => (
        <div className="action-buttons">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              openUserModal(user);
            }}
            className="action-btn primary"
          >
            <FiEye /> View
          </button>
          {user.status === 'active' ? (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleBanUser(user.id);
              }}
              className="action-btn warning"
            >
              <FiUserX /> Ban
            </button>
          ) : (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleUnbanUser(user.id);
              }}
              className="action-btn success"
            >
              <FiUserCheck /> Unban
            </button>
          )}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteUser(user.id);
            }}
            className="action-btn danger"
          >
            <FiTrash2 /> Delete
          </button>
        </div>
      )
    }
  ];

  if (loading && users.length === 0) {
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
        <h1>User Management</h1>
      </div>
      
      <DataTable
        data={users}
        columns={columns}
        itemsPerPage={10}
        searchable={true}
        sortable={true}
        loading={loading}
        emptyMessage="No users found"
      />
      
      {/* User Details Modal */}
      {showModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">User Details</h3>
              <button 
                onClick={closeUserModal}
                className="text-gray-500 hover:text-gray-700"
              >
                &times;
              </button>
            </div>
            <div className="flex mb-6">
              <div className="mr-6">
                <img 
                  src={selectedUser.profilePicture} 
                  alt={selectedUser.name} 
                  className="w-24 h-24 rounded-full"
                />
              </div>
              <div>
                <h4 className="text-lg font-medium">{selectedUser.name}</h4>
                <p className="text-gray-500">@{selectedUser.username}</p>
                <p className="mt-2">{selectedUser.email}</p>
                <div className="mt-2">
                  <span className={`status-badge ${selectedUser.status}`}>
                    {selectedUser.status}
                  </span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-gray-500">Join Date</p>
                <p>{new Date(selectedUser.joinDate).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-gray-500">Last Active</p>
                <p>{new Date(selectedUser.lastActive).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-gray-500">Posts</p>
                <p>{selectedUser.postCount}</p>
              </div>
              <div>
                <p className="text-gray-500">Reports</p>
                <p>{selectedUser.reportCount}</p>
              </div>
            </div>
            <div className="flex space-x-3">
              {selectedUser.status === 'active' ? (
                <button 
                  onClick={() => {
                    handleBanUser(selectedUser.id);
                    closeUserModal();
                  }}
                  className="action-btn warning"
                >
                  <FiUserX /> Ban User
                </button>
              ) : (
                <button 
                  onClick={() => {
                    handleUnbanUser(selectedUser.id);
                    closeUserModal();
                  }}
                  className="action-btn success"
                >
                  <FiUserCheck /> Unban User
                </button>
              )}
              <button 
                onClick={() => {
                  handleDeleteUser(selectedUser.id);
                  closeUserModal();
                }}
                className="action-btn danger"
              >
                <FiTrash2 /> Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;