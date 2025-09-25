import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { chatIntegration, authIntegration } from '../../utils/apiIntegration';
import { Loading } from '../../layouts/common';
import { IoArrowBack } from "react-icons/io5";
import { FaPhone, FaVideo, FaSearch, FaHome, FaUser, FaComments, FaHeart, FaUsers, FaBookOpen, FaStore } from "react-icons/fa";
import PaymentPopup from '../../layouts/PopUps/PaymentPopup';
import './Chat.css';

const Chat = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [messageEligibility, setMessageEligibility] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [paymentError, setPaymentError] = useState(null);
  const [isPaying, setIsPaying] = useState(false);
  const messagesEndRef = useRef(null);

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Fetch wallet balance
  const fetchWallet = async () => {
    try {
      const wallet = await authIntegration.getWallet();
      // Ensure we get the correct balance structure
      const balance = wallet?.balance || wallet?.data?.balance || 0;
      setWalletBalance(balance);
      return wallet;
    } catch (error) {
      setWalletBalance(0);
      return null;
    }
  };

  // Fetch users for chat
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await chatIntegration.getChatUsers();
      if (response && Array.isArray(response)) {
        const transformedUsers = response.map(userData => ({
          id: userData.id,
          username: userData.username || userData.first_name || 'Unknown User',
          avatar: userData.profile_picture || `https://randomuser.me/api/portraits/men/${userData.id}.jpg`,
          online: userData.is_online || false,
          messagePrice: userData.message_price || 0,
          lastMessage: userData.last_message || "No messages yet",
          lastMessageTime: userData.last_message_time || "",
          unread: userData.unread_count > 0
        }));
        setUsers(transformedUsers);
        if (transformedUsers.length > 0 && !selectedUser) {
          setSelectedUser(transformedUsers[0]);
        }
      } else {
        setUsers([]);
      }
    } catch (error) {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch messages for selected user
  const fetchMessages = async (userId) => {
    try {
      const response = await chatIntegration.getDirectMessages(userId);
      if (response && response.messages && Array.isArray(response.messages)) {
        setMessages(response.messages);
      } else if (response && Array.isArray(response)) {
        setMessages(response);
      } else {
        setMessages([]);
      }
    } catch (error) {
      setMessages([]);
    }
  };

  // Check message eligibility for selected user
  const checkMessageEligibility = async (userId) => {
    try {
      const eligibility = await chatIntegration.checkMessageEligibility(userId);
      setMessageEligibility(eligibility);
      // Don't overwrite wallet balance here - keep the one from fetchWallet
      return eligibility;
    } catch (error) {
      setMessageEligibility({
        canSend: false,
        requiredCoins: 0,
        currentBalance: walletBalance, // Use current wallet balance
        error: error.message
      });
      return { canSend: false, requiredCoins: 0, currentBalance: walletBalance, error: error.message };
    }
  };

  // Send message (with paid message logic)
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedUser) return;
    setPaymentError(null);
    try {
      setSending(true);
      
      // Check eligibility before sending
      const eligibility = await checkMessageEligibility(selectedUser.id);
      
      if (!eligibility.canSend && eligibility.requiredCoins > 0) {
        setShowPayment(true);
        return;
      }
      
      // Send the message with proper field names
      const response = await chatIntegration.sendDirectMessage(selectedUser.id, newMessage);
      
      if (response) {
        setMessages(prev => [...prev, response]);
        setNewMessage('');
        await fetchWallet();
        await checkMessageEligibility(selectedUser.id);
      }
    } catch (error) {
      console.error('Send message error:', error);
      
      // Handle specific error cases
      if (error.message.includes('Insufficient coins')) {
        setShowPayment(true);
      } else if (error.response?.data?.message === 'This field is required.') {
        setPaymentError('Message content is required. Please enter a message.');
      } else if (error.response?.data?.message) {
        setPaymentError(error.response.data.message);
      } else {
        setPaymentError(error.message || 'Failed to send message. Please try again.');
      }
    } finally {
      setSending(false);
    }
  };

  // Handle user selection with payment check
  const handleUserSelect = async (user) => {
    setSelectedUser(user);
    setMessages([]); // Clear previous messages
    
    try {
      // Check eligibility first
      const eligibility = await checkMessageEligibility(user.id);
      
      // If user has set paid messages and current user can't afford it, show payment first
      if (!eligibility.canSend && eligibility.requiredCoins > 0) {
        setShowPayment(true);
        return; // Don't fetch messages until payment is made
      }
      
      // If user can send messages, fetch the conversation
      await fetchMessages(user.id);
    } catch (error) {
      console.error('Error selecting user:', error);
      setPaymentError('Failed to load conversation. Please try again.');
    }
  };

  // Handle key press for sending message
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Update user activity periodically
  const updateActivity = async () => {
    try {
      await chatIntegration.updateActivity();
    } catch (error) {}
  };

  // Handle payment success (after buying coins)
  const handlePaymentSuccess = async () => {
    setShowPayment(false);
    await fetchWallet();
    
    if (selectedUser) {
      // Re-check eligibility after payment
      const eligibility = await checkMessageEligibility(selectedUser.id);
      
      // If now eligible, fetch messages
      if (eligibility.canSend) {
        await fetchMessages(selectedUser.id);
      }
    }
  };

  // Handle coin purchase from popup
  const handlePurchaseCoins = async (amount) => {
    setIsPaying(true);
    setPaymentError(null);
    try {
      await chatIntegration.purchaseCoinsForMessage(amount);
      await handlePaymentSuccess();
    } catch (error) {
      setPaymentError(error.message);
    } finally {
      setIsPaying(false);
    }
  };

  // Scroll to bottom on new messages
  useEffect(() => { scrollToBottom(); }, [messages]);

  // Fetch users, wallet, and set up activity interval
  useEffect(() => {
    fetchUsers();
    fetchWallet();
    const activityInterval = setInterval(updateActivity, 30000);
    return () => clearInterval(activityInterval);
  }, []);

  // UI rendering
  if (loading) {
    return (
      <div className="chat-app">
        <Loading />
      </div>
    );
  }

  return (
    <div className="chat-app">
      {/* Left Sidebar */}
      <nav className="left-sidebar">
        <div style={{ height: "48px" }}></div>
        <div className="left-nav-icons">
          <a href="/home/feed" className="nav-icon">
            <FaHome />
          </a>
          <button 
            className="nav-icon active"
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <FaComments />
          </button>
          <a href="/home/groups" className="nav-icon">
            <FaUsers />
          </a>
          <a href="/home/card" className="nav-icon">
            <FaHeart />
          </a>
          <a href="/home/friends" className="nav-icon">
            <FaUsers />
          </a>
          <a href="/home/stories" className="nav-icon">
            <FaBookOpen />
          </a>
          <a href="/home/storefront" className="nav-icon">
            <FaStore />
          </a>
        </div>
      </nav>

      {/* Chat Sidebar */}
      <aside className="chat-sidebar">
        <div className="sidebar-header">
          <button className="back-button" onClick={() => window.history.back()}>
            <IoArrowBack size={20} />
          </button>
          <span className="sidebar-title">Chats</span>
          <button className="sidebar-add">+</button>
        </div>
        <input className="sidebar-search" placeholder="Search in chats" />
        <div className="sidebar-chats">
          {users.map((chatUser) => (
            <div
              key={chatUser.id}
              className={`sidebar-chat${selectedUser?.id === chatUser.id ? " active" : ""}`}
              onClick={() => handleUserSelect(chatUser)}
            >
              <img src={chatUser.avatar} alt={chatUser.username} className="chat-avatar" />
              <div className="chat-info">
                <div className="chat-name">{chatUser.username}</div>
                <div className="chat-message">{chatUser.lastMessage}</div>
              </div>
              {chatUser.unread && <span className="chat-unread-dot"></span>}
              <div className="chat-time">{chatUser.lastMessageTime}</div>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Chat */}
      <main className="chat-main">
        {selectedUser ? (
          <>
            <div className="chat-main-header">
              <img
                src={selectedUser.avatar}
                alt={selectedUser.username}
                className="main-avatar"
              />
              <span className="main-username">{selectedUser.username}</span>

              <div className="main-header-actions">
                <button className="icon-btn">
                  <FaSearch />
                </button>
                <button className="icon-btn">
                  <FaPhone />
                </button>
                <button className="icon-btn">
                  <FaVideo />
                </button>
              </div>
            </div>

            <div className="chat-main-profile">
              <img
                src={selectedUser.avatar}
                alt={selectedUser.username}
                className="profile-img"
              />
              <button className="follow-btn">Follow</button>
              {selectedUser.messagePrice > 0 && (
                <div className="coin-box">
                  <div className="coin-icon">💰</div>
                  <div className="coin-text">
                    <span>{selectedUser.messagePrice}</span>
                    <div>required to be spend</div>
                  </div>
                </div>
              )}
              {messageEligibility && (
                <div className="wallet-info">
                  <div className="wallet-balance">
                    <span>Your Balance: {walletBalance} coins</span>
                  </div>
                  {!messageEligibility.canSend && messageEligibility.requiredCoins > 0 && (
                    <div className="insufficient-coins">
                      <span>Need {messageEligibility.requiredCoins - walletBalance} more coins</span>
                    </div>
                  )}
                </div>
              )}
              {paymentError && (
                <div className="insufficient-coins" style={{ color: 'red', marginTop: 8 }}>{paymentError}</div>
              )}
            </div>

            {/* Messages Area */}
            <div className="messages-container">
              <div className="messages-list">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`message ${message.sender?.id === user?.id ? 'own' : 'other'}`}
                  >
                    <div className="message-content">
                      <div className="message-header">
                        <span className="message-author">
                          {message.sender?.username || 'Unknown User'}
                        </span>
                        <span className="message-time">
                          {new Date(message.created_at).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="message-text">{message.content}</div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>

            <div className="chat-main-footer">
              <button className="footer-icon">😊</button>
              <button className="footer-icon">📎</button>
              <button className="footer-icon">🖼️</button>
              <input
                className="footer-input"
                placeholder="Aa"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                onFocus={() => {
                  if (selectedUser.messagePrice > 0 && messageEligibility && !messageEligibility.canSend) {
                    setShowPayment(true);
                  }
                }}
              />
              <button 
                className="footer-send"
                onClick={handleSendMessage}
                disabled={sending || !newMessage.trim()}
              >
                ➤
              </button>
            </div>
          </>
        ) : (
          <div className="no-user-selected">
            <p>Select a user to start chatting</p>
          </div>
        )}
      </main>

      {/* Chat Details */}
      <aside className="chat-details">
        <div className="details-header">
          <button className="details-icon">🖼️</button>
          <button className="details-icon">📁</button>
          <button className="details-icon">🔗</button>
          <button className="details-icon">🔕</button>
        </div>
        <div className="details-section">
          <div className="details-title">
            Shared media <span>(266)</span>
          </div>
          <div className="details-media-list">
            {/* You can replace with real media if available */}
          </div>
        </div>
        <div className="details-section">
          <div className="details-title">Shared Files (4)</div>
          <ul className="details-files-list">
            {/* You can replace with real files if available */}
          </ul>
        </div>
        <div className="details-section">
          <div className="details-title">Shared Links (1)</div>
          <ul className="details-links-list">
            {/* You can replace with real links if available */}
          </ul>
        </div>
      </aside>

      {/* Payment Popup */}
      {showPayment && messageEligibility && (
        <PaymentPopup
          title="Unlock Messaging"
          message={`You need to pay ${messageEligibility.requiredCoins} coins to send messages to ${selectedUser?.username}.`}
          amount={messageEligibility.requiredCoins}
          actionType="send_message"
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaymentSuccess}
          onPurchase={handlePurchaseCoins}
          isPaying={isPaying}
        />
      )}
    </div>
  );
};

export default Chat;
