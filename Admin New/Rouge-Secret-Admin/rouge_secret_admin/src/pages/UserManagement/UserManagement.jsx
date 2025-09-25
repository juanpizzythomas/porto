import React, { useState, useEffect } from 'react';
import { userManagementIntegration } from '../../utils/apiIntegration';
import { toast } from 'react-toastify';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchUsers(currentPage);
  }, [currentPage]);

  const fetchUsers = async (page) => {
    try {
      setLoading(true);
      
      // For demo purposes, using mock data
      // In production, uncomment the API call below
      
      // const response = await userManagementIntegration.getAllUsers(page);
      // setUsers(response.users);
      // setTotalPages(response.totalPages);
      
      // Mock data for demonstration
      const mockUsers = [
        { id: 1, name: 'John Smith', email: 'john@example.com', status: 'active', joinDate: '2023-01-15' },
        { id: 2, name: 'Emily Johnson', email: 'emily@example.com', status: 'active', joinDate: '2023-02-20' },
        { id: 3, name: 'Michael Garcia', email: 'michael@example.com', status: 'banned', joinDate: '2023-03-10' },
      ];
      
      setUsers(mockUsers);
      setTotalPages(3); // Mock total pages
    } catch (err) {
      setError('Failed to load users');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handleViewUser = (user) => {
    setSelectedUser(user);
    setShowModal(true);
  };

  const handleBanUser = async (userId) => {
    try {
      // In production, uncomment the API call below
      // await userManagementIntegration.banUser(userId);
      
      // Update the user status in the local state
      setUsers(users.map(user => 
        user.id === userId ? { ...user, status: 'banned' } : user
      ));
      
      toast.success('User banned successfully');
    } catch (err) {
      toast.error('Failed to ban user');
      console.error(err);
    }
  };

  const handleUnbanUser = async (userId) => {
    try {
      // In production, uncomment the API call below
      // await userManagementIntegration.unbanUser(userId);
      
      // Update the user status in the local state
      setUsers(users.map(user => 
        user.id === userId ? { ...user, status: 'active' } : user
      ));
      
      toast.success('User unbanned successfully');
    } catch (err) {
      toast.error('Failed to unban user');
      console.error(err);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedUser(null);
  };

  if (loading && users.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error && users.length === 0) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Manage Users</h2>
        <button className="btn btn-primary">Add New User</button>
      </div>
      
      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Status</th>
                <th>Join Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`px-2 py-1 rounded text-xs ${user.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {user.status}
                    </span>
                  </td>
                  <td>{user.joinDate}</td>
                  <td>
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => handleViewUser(user)}
                        className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-xs"
                      >
                        View
                      </button>
                      {user.status === 'active' ? (
                        <button 
                          onClick={() => handleBanUser(user.id)}
                          className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-xs"
                        >
                          Ban
                        </button>
                      ) : (
                        <button 
                          onClick={() => handleUnbanUser(user.id)}
                          className="px-2 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-xs"
                        >
                          Unban
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="flex justify-between items-center mt-4">
          <div>
            <span className="text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
          </div>
          <div className="flex space-x-2">
            <button 
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className={`px-3 py-1 rounded ${currentPage === 1 ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-blue-500 text-white hover:bg-blue-600'}`}
            >
              Previous
            </button>
            <button 
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className={`px-3 py-1 rounded ${currentPage === totalPages ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-blue-500 text-white hover:bg-blue-600'}`}
            >
              Next
            </button>
          </div>
        </div>
      </div>
      
      {/* User Details Modal */}
      {showModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">User Details</h3>
              <button onClick={closeModal} className="text-gray-500 hover:text-gray-700">
                &times;
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">ID</p>
                <p>{selectedUser.id}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Name</p>
                <p>{selectedUser.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p>{selectedUser.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Status</p>
                <p className={selectedUser.status === 'active' ? 'text-green-600' : 'text-red-600'}>
                  {selectedUser.status}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Join Date</p>
                <p>{selectedUser.joinDate}</p>
              </div>
            </div>
            
            <div className="mt-6 flex justify-end space-x-2">
              <button onClick={closeModal} className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300">
                Close
              </button>
              {selectedUser.status === 'active' ? (
                <button 
                  onClick={() => {
                    handleBanUser(selectedUser.id);
                    closeModal();
                  }}
                  className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                >
                  Ban User
                </button>
              ) : (
                <button 
                  onClick={() => {
                    handleUnbanUser(selectedUser.id);
                    closeModal();
                  }}
                  className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                >
                  Unban User
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;