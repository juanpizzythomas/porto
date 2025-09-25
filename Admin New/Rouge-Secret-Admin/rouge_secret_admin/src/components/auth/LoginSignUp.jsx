import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { FiMail, FiLock, FiUser, FiBox } from 'react-icons/fi';
import '../../styles/auth/LoginSignUp.css';

const LoginSignUp = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [action, setAction] = useState('Login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (action === 'Sign Up') {
        // Register new admin user
        await register({
          username: formData.name,
          email: formData.email,
          password: formData.password,
          role: 'admin'
        });
        setAction('Login');
      } else {
        // Login existing user
        await login(formData.email, formData.password);
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-image-section">
        <div className="temp-logo">
          <FiBox size={80} style={{ color: '#8A2BE2' }} />
          <h1 style={{ marginTop: '1rem', color: '#8A2BE2' }}>Rouge Secret</h1>
          <p style={{ color: '#666', marginTop: '0.5rem' }}>Admin Panel</p>
        </div>
      </div>
      <div className="auth-form-section">
        <div className="form-card">
          <div className="header">
            <h2>{action === "Login" ? "Admin Login" : "Create Admin Account"}</h2>
          </div>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="inputs">
              {action === "Sign Up" && (
                <div className="input">
                  <FiUser className="input-icon" />
                  <input
                    type="text"
                    placeholder="Enter Name"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="input">
                <FiMail className="input-icon" />
                <input
                  type="email"
                  placeholder="Enter E-mail"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  required
                />
              </div>
              <div className="input">
                <FiLock className="input-icon" />
                <input
                  type="password"
                  placeholder="Enter Password"
                  value={formData.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="submit-container">
              <button 
                type="submit" 
                className="submit-btn" 
                disabled={loading}
              >
                {loading ? 'PROCESSING...' : action === "Login" ? "LOGIN" : "SIGN UP"}
              </button>
            </div>
          </form>

          <div className="switch-msg">
            {action === "Login" ? (
              <>
                <span>Need an admin account? </span>
                <span className="link-text" onClick={() => setAction("Sign Up")}>Sign Up</span>
              </>
            ) : (
              <>
                <span>Already have an account? </span>
                <span className="link-text" onClick={() => setAction("Login")}>Login</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginSignUp;