import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import './AuthCommon.css';
import logo from '../../assets/RougeSecret.png';
import { BACKEND_URL } from '../../layouts/theme';

const EmailVerification = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [otp, setOtp] = useState(Array(6).fill(''));
  const [loading, setLoading] = useState(false);
  const user_id = location?.state?.user_id;

  const handleVerifyClick = async () => {
    const code = otp.join('');
    if (code.length !== 6) {
      toast.warn('Please enter the full 6-digit code.');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.patch(`${BACKEND_URL}/auth/user/verify/`, { user_id, code });

      if (response.data.status) {
        toast.success(response.data?.message || 'Verification successful!');
        navigate('/home/feed/');
      } else {
        toast.error(response.data?.message || 'Invalid code. Please try again.');
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        'Something went wrong. Please try again later.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!user_id) {
      toast.error('User ID not found. Please try registering again.');
      return;
    }

    setLoading(true);

    try {
      await axios.post(`${BACKEND_URL}/auth/user/resend-verification/`, { user_id });
      toast.success('Verification code resent successfully!');
    } catch (error) {
      toast.error(
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        'Failed to resend code. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!user_id) {
    return (
      <div className="auth-wrapper">
        <div className="auth-image-section">
          <img src={logo} alt="Rouge Secret" className="auth-logo" />
        </div>
        <div className="auth-form-section">
          <div className="form-card">
            <div className="header">
              <h1>Invalid Verification Link</h1>
              <h4>Please register again to receive a valid verification link.</h4>
            </div>
            <div className="submit-container">
              <button className="submit-btn" onClick={() => navigate('/login-signup', { state: { mode: 'Sign Up' } })}>
                Go to Registration
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-image-section">
        <img src={logo} alt="Rouge Secret" className="auth-logo" />
      </div>
      <div className="auth-form-section">
        <div className="form-card">
          <div className="header">
            <h1>Verify Email</h1>
            <h4>Enter the 6-digit code sent to your email</h4>
          </div>

          <div className="dash-inputs">
            {Array(6).fill(0).map((_, i) => (
              <input
                key={i}
                type="text"
                maxLength="1"
                className="dash-box"
                value={otp[i]}
                onChange={(e) => {
                  const newOtp = [...otp];
                  newOtp[i] = e.target.value;
                  setOtp(newOtp);
                }}
              />
            ))}
          </div>

          <div className="submit-container">
            <button className="submit-btn" onClick={handleVerifyClick} disabled={loading}>
              {loading ? 'Verifying...' : 'Verify'}
            </button>
          </div>

          <div className="switch-msg">
            <span className="link-text" onClick={handleResendCode} style={{ cursor: 'pointer' }}>
              Resend Code
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification; 