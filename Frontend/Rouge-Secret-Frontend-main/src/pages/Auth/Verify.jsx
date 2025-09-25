import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import './AuthCommon.css';
import logo from '../../assets/RougeSecret.png';
import { BACKEND_URL } from '../../utils/api';

const VerifySignup = () => {
  const [otp, setOtp] = useState(Array(6).fill(''));
  const navigate = useNavigate();
  const location = useLocation();
  const user_id = location?.state?.user_id;

  const handleVerifyClick = async () => {
    const code = otp.join('');
    if (code.length !== 6) {
      toast.warn('Please enter the full 6-digit code.');
      return;
    }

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
    }
  };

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
              <button className="submit-btn" onClick={handleVerifyClick}>
                Verify
              </button>
            </div>
          </div>
        </div>
      </div>
  );
};

export default VerifySignup;
