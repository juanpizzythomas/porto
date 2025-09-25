import React, { useState, useEffect } from 'react';
import { notificationAPI } from '../utils/api';
import './ProductNotifications.css';

const ProductNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      // Filter for product-related notifications
      const response = await notificationAPI.getNotifications({
        type: ['product_approval', 'product_rejection']
      });
      setNotifications(response.results || response);
    } catch (err) {
      setError('Failed to load notifications');
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await notificationAPI.markAsRead(notificationId);
      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId 
            ? { ...notif, is_read: true }
            : notif
        )
      );
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const dismissNotification = (notificationId) => {
    setNotifications(prev => 
      prev.filter(notif => notif.id !== notificationId)
    );
  };

  if (loading) {
    return <div className="notifications-loading">Loading notifications...</div>;
  }

  if (error) {
    return <div className="notifications-error">{error}</div>;
  }

  if (notifications.length === 0) {
    return null; // Don't show anything if no notifications
  }

  return (
    <div className="product-notifications">
      <h3>Product Updates</h3>
      <div className="notifications-list">
        {notifications.map((notification) => (
          <div 
            key={notification.id} 
            className={`notification-item ${notification.notification_type} ${!notification.is_read ? 'unread' : ''}`}
          >
            <div className="notification-icon">
              {notification.notification_type === 'product_approval' ? '✅' : '❌'}
            </div>
            
            <div className="notification-content">
              <h4>{notification.title}</h4>
              <p>{notification.message}</p>
              <span className="notification-time">
                {new Date(notification.created_at).toLocaleDateString()}
              </span>
            </div>
            
            <div className="notification-actions">
              {!notification.is_read && (
                <button 
                  className="btn-mark-read"
                  onClick={() => markAsRead(notification.id)}
                >
                  Mark as Read
                </button>
              )}
              <button 
                className="btn-dismiss"
                onClick={() => dismissNotification(notification.id)}
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductNotifications;
