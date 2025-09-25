// PaymentPopup.jsx
import React, { useState, useEffect } from "react";
import { authIntegration, paymentsIntegration } from "../../utils/apiIntegration";
import "./PaymentPopup.css";

const PaymentPopup = ({ 
  title, 
  message, 
  amount, 
  actionType, 
  onClose, 
  onSuccess, 
  onPurchase,
  isPaying = false 
}) => {
  const [coinPackages, setCoinPackages] = useState([]);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch coin packages and wallet balance
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [packages, wallet] = await Promise.all([
          authIntegration.getCoinPackages(),
          authIntegration.getWallet()
        ]);
        
        setCoinPackages(packages || []);
        setWalletBalance(wallet?.balance || 0);
        
        // Auto-select the smallest package that covers the required amount
        if (packages && packages.length > 0) {
          const suitablePackage = packages.find(pkg => pkg.coins_amount >= amount) || packages[0];
          setSelectedPackage(suitablePackage);
        }
      } catch (error) {
        setError('Failed to load coin packages');
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [amount]);

  // Handle direct coin purchase
  const handlePurchaseCoins = async () => {
    if (!selectedPackage) return;
    
    try {
      setError(null);
      
      // Use the onPurchase callback if provided (for chat messages)
      if (onPurchase) {
        await onPurchase(selectedPackage.coins_amount);
        return;
      }
      
      // Otherwise, use the payments integration
      const purchaseData = {
        package_id: selectedPackage.id,
        coins_amount: selectedPackage.coins_amount,
        usd_amount: selectedPackage.price_usd
      };
      
      const response = await paymentsIntegration.purchaseCoins(purchaseData);
      
      if (response) {
        // Update wallet balance
        const updatedWallet = await authIntegration.getWallet();
        setWalletBalance(updatedWallet?.balance || 0);
        
        if (onSuccess) {
          onSuccess();
        }
      }
    } catch (error) {
      setError(error.message || 'Failed to purchase coins');
    }
  };

  // Handle proceed to payment (for other payment types)
  const handleProceedToPayment = () => {
    // This would navigate to a full payment page for other payment types
    // For now, we'll just close the popup
    onClose();
  };

  const hasEnoughCoins = walletBalance >= amount;
  const needsMoreCoins = amount - walletBalance;

  return (
    <div className="popup-overlay">
      <div className="popup-box">
        <div className="popup-header">
          <h2>{title}</h2>
          <button className="popup-close" onClick={onClose}>×</button>
        </div>
        
        <div className="popup-content">
          <p className="popup-message">{message}</p>
          
          <div className="coin-requirement">
            <div className="coin-icon">💰</div>
            <div className="coin-details">
              <span className="coin-amount">{amount}</span>
              <span className="coin-label">coins required</span>
            </div>
          </div>

          {walletBalance > 0 && (
            <div className="wallet-info">
              <span>Your Balance: {walletBalance} coins</span>
              {!hasEnoughCoins && (
                <span className="insufficient-coins">
                  Need {needsMoreCoins} more coins
                </span>
              )}
            </div>
          )}

          {error && (
            <div className="error-message">{error}</div>
          )}

          {actionType === 'send_message' && !hasEnoughCoins && (
            <div className="coin-packages-section">
              <h3>Purchase Coins</h3>
              {loading ? (
                <div className="loading">Loading packages...</div>
              ) : (
                <div className="packages-grid">
                  {coinPackages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className={`package-card ${selectedPackage?.id === pkg.id ? 'selected' : ''}`}
                      onClick={() => setSelectedPackage(pkg)}
                    >
                      <div className="package-coins">{pkg.coins_amount} coins</div>
                      <div className="package-price">${pkg.price_usd}</div>
                      {pkg.coins_amount >= amount && (
                        <div className="package-sufficient">✓ Sufficient</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="popup-actions">
          <button className="cancel-btn" onClick={onClose}>
            Cancel
          </button>
          
          {actionType === 'send_message' && !hasEnoughCoins ? (
            <button 
              className="purchase-btn"
              onClick={handlePurchaseCoins}
              disabled={isPaying || !selectedPackage}
            >
              {isPaying ? 'Processing...' : `Purchase ${selectedPackage?.coins_amount || 0} Coins`}
            </button>
          ) : (
            <button className="proceed-btn" onClick={handleProceedToPayment}>
              Proceed to Pay
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentPopup;
