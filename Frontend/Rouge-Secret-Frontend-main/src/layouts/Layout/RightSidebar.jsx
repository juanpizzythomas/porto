import React, { useEffect, useState } from "react";
import DogLoverz from "../../assets/dogloverz.png";
import Travels from "../../assets/travels.png";
import Cat from "../../assets/cat.png";
import man from "../../assets/man.jpg";
import { authAPI } from "../../utils/api";
import "./RightSidebar.css";

export default function RightSidebar() {
  const [birthdays, setBirthdays] = useState([]);
  const [wallet, setWallet] = useState(null);

  useEffect(() => {
    const fetchBirthdays = async () => {
      try {
        const res = await authAPI.get("/users/active/");
        const users = res.data.data || [];
        const now = new Date();
        const currentMonth = now.getMonth();
        // Filter users with birthday in current month
        const filtered = users
          .filter((u) => {
            if (!u.date_of_birth) return false;
            const dob = new Date(u.date_of_birth);
            return dob.getMonth() === currentMonth;
          })
          .sort((a, b) => {
            // Sort by day of month
            const dayA = new Date(a.date_of_birth).getDate();
            const dayB = new Date(b.date_of_birth).getDate();
            return dayA - dayB;
          });
        setBirthdays(filtered);
      } catch (e) {
        console.error('Error fetching birthdays:', e);
        setBirthdays([]);
      }
    };

    const fetchWallet = async () => {
      try {
        const res = await authAPI.getWallet();
        setWallet(res.data.data || res.data);
      } catch (error) {
        console.error('Failed to fetch wallet:', error);
        setWallet(null);
      }
    };

    fetchBirthdays();
    fetchWallet();
  }, []);

  const calculateAge = (dob) => {
    if (!dob) return "";
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  return (
    <aside className="right-sidebar">
      {/* Wallet Balance Section */}
      {wallet && (
        <section className="wallet-section">
          <strong>Your Wallet</strong>
          <div className="wallet-balance">
            <div className="wallet-amount">
              <span className="wallet-icon">💰</span>
              <span className="wallet-coins">{wallet.balance || 0}</span>
              <span className="wallet-label">coins</span>
            </div>
            <div className="wallet-status">
              <span className="status-indicator active"></span>
              <span className="status-text">Active</span>
            </div>
          </div>
          <div className="separator"></div>
        </section>
      )}

      <section className="community-section">
        <strong>Popular Groups</strong>
        <div className="chat-group">
          <img
            src={DogLoverz}
            alt="Doglovers"
            className="chat-avatar"
          />
          <div className="chat-info">
            <span className="chat-name">Dog Lovers</span>
            <span className="chat-members">1.2k members</span>
          </div>
        </div>
        <div className="chat-group">
          <img
            src={Travels}
            alt="Travel"
            className="chat-avatar"
          />
          <div className="chat-info">
            <span className="chat-name">Travel Girls</span>
            <span className="chat-members">856 members</span>
          </div>
        </div>
        <div className="chat-group">
          <img 
            src={Cat} 
            alt="Cat" 
            className="chat-avatar" 
          />
          <div className="chat-info">
            <span className="chat-name">Cat Memez</span>
            <span className="chat-members">2.1k members</span>
          </div>
        </div>
        <div className="separator"></div>
      </section>
      
      <section className="birthday-section">
        <strong>Birthdays This Month</strong>
        {birthdays.length === 0 && (
          <div className="birthday-entry">
            <span>No birthdays this month</span>
          </div>
        )}
        {birthdays.slice(0, 3).map((user) => {
          const dob = new Date(user.date_of_birth);
          return (
            <div key={user.id} className="birthday-item">
              <div className="birthday-date">
                {dob.getDate()} {dob.toLocaleString('default', { month: 'short' })}
              </div>
              <div className="birthday-entry">
                <img
                  src={user.profile_picture || man}
                  alt={user.username}
                  className="birthday-avatar"
                  onError={(e) => { e.target.src = man; }}
                />
                <div className="birthday-info">
                  <span className="birthday-name">{user.username}</span>
                  <span className="birthday-age">{calculateAge(user.date_of_birth)} yrs</span>
                </div>
              </div>
            </div>
          );
        })}
        {birthdays.length > 3 && (
          <div className="birthday-more">
            <span>+{birthdays.length - 3} more</span>
          </div>
        )}
      </section>
    </aside>
  );
}
