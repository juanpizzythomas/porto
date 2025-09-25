import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { authIntegration } from '../../utils/apiIntegration';
import { Loading, Button, Input } from '../../layouts/common';
import './AuthCommon.css';

const MessagePriceSettings = () => {
  const { user } = useAuth();
  const [messagePrice, setMessagePrice] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setMessagePrice(user.message_price || 0);
    }
  }, [user]);

  const handleSave = async () => {
    if (messagePrice < 0) {
      alert('Message price cannot be negative');
      return;
    }

    if (messagePrice > 10000) {
      alert('Message price cannot exceed 10,000 coins');
      return;
    }

    try {
      setSaving(true);
      await authIntegration.updateMessagePrice(messagePrice);
      // Update local user data
      if (user) {
        user.message_price = messagePrice;
      }
    } catch (error) {
      console.error('Error updating message price:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    try {
      setSaving(true);
      await authIntegration.updateMessagePrice(0);
      setMessagePrice(0);
      // Update local user data
      if (user) {
        user.message_price = 0;
      }
    } catch (error) {
      console.error('Error removing message price:', error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>💎 Message Price Settings</h2>
          <p>Set how many coins other users need to pay to send you a message</p>
        </div>

        <div className="auth-form">
          <div className="form-group">
            <label htmlFor="messagePrice">Message Price (coins)</label>
            <Input
              type="number"
              id="messagePrice"
              value={messagePrice}
              onChange={(e) => setMessagePrice(parseInt(e.target.value) || 0)}
              min="0"
              max="10000"
              placeholder="Enter coin amount (0 = free messages)"
            />
            <small className="form-help">
              Set to 0 to allow free messages, or enter a number between 1-10,000 coins
            </small>
          </div>

          <div className="form-actions">
            <Button
              variant="primary"
              onClick={handleSave}
              loading={saving}
              disabled={messagePrice < 0 || messagePrice > 10000}
              fullWidth
            >
              {messagePrice > 0 ? 'Update Message Price' : 'Set Message Price'}
            </Button>

            {messagePrice > 0 && (
              <Button
                variant="secondary"
                onClick={handleRemove}
                loading={saving}
                fullWidth
                style={{ marginTop: '10px' }}
              >
                Remove Message Price (Make Free)
              </Button>
            )}
          </div>

          <div className="info-section">
            <h4>How it works:</h4>
            <ul>
              <li>When you set a message price, other users must pay coins to send you messages</li>
              <li>The coins are automatically deducted from their wallet and added to yours</li>
              <li>Set to 0 to allow free messages from anyone</li>
              <li>Maximum price is 10,000 coins per message</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessagePriceSettings; 