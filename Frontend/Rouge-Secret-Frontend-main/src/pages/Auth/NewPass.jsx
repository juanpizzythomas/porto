import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; // Import axios
import './AuthCommon.css';
import logo from '../../assets/RougeSecret.png';
import password_icon from '../../assets/password.png';
import { BACKEND_URL } from '../../utils/api';  // Update import path

const NewPass = () => {
    const navigate = useNavigate();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const handleSaveClick = async () => {
        if (password !== confirmPassword) {
            alert('Passwords do not match!');
            return;
        }

        try {
            const response = await axios.patch(`${BACKEND_URL}/auth/user/password-reset/`, {
                password,
                confirmPassword
            });

            if (response.status === 200) {
                alert('Password updated successfully!');
                navigate('/login-signup', { state: { mode: 'Login' } });
            } else {
                alert('Failed to update password.');
            }
        } catch (error) {
            console.error('Error updating password:', error);
            alert('An error occurred while updating the password.');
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
                        <h1>Create New Password</h1>
                        <h4>Your New Password Must Be Different From Previous</h4>
                    </div>
                    <div className="inputs">
                        <div className="input">
                            <img src={password_icon} alt="" />
                            <input
                                type="password"
                                placeholder="Enter Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                        <div className="input">
                            <img src={password_icon} alt="" />
                            <input
                                type="password"
                                placeholder="Confirm Password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />
                        </div>
                        <div className="submit-container">
                            <button className="submit-btn" onClick={handleSaveClick}>
                                Save
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NewPass;
