import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import TinderCard from "react-tinder-card";
import "./Card.css";
import { authAPI } from "../../utils/api";
import { toast } from "react-toastify";
import man from "../../assets/man.jpg";
import { FaHeart, FaStar, FaTimes } from "react-icons/fa";

export default function Card() {
  const [profiles, setProfiles] = useState([]);
  const [lastDirection, setLastDirection] = useState(null);
  const lastDirectionRef = useRef(null);
  const [badgeIndex, setBadgeIndex] = useState(null);
  const [error, setError] = useState("");
  const childRefs = useRef([]);
  const skippedQueue = useRef([]); // <-- Use this for skipped profiles

  const getAuthHeaders = useMemo(() => {
    const token = localStorage.getItem("token");
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  }, []);

  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        // Fetch followed users
        const followingRes = await authAPI.getFollowing();
        console.log('Following API response:', followingRes);
        const followingIds = (followingRes.data.data || []).map((u) => u.id);

        // Fetch all active users
        const res = await authAPI.getActiveUsers();
        console.log('Active users API response:', res);
        // Correctly extract users array from nested response
        const usersArr = (((res.data || {}).data || {}).data || {}).users || [];
        // Filter out followed users and self
        const myId = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")).id : null;
        const unfollowedProfiles = usersArr.filter(
          (profile) => !followingIds.includes(profile.id) && profile.id !== myId
        );
        console.log('Unfollowed profiles after filtering:', unfollowedProfiles);
        setProfiles(unfollowedProfiles);
        childRefs.current = unfollowedProfiles.map((_, i) => childRefs.current[i] || React.createRef());
        setError("");
      } catch (error) {
        setProfiles([]);
        setError("Failed to load profiles.");
        console.error('Error loading profiles:', error);
      }
    };
    fetchProfiles();
  }, [getAuthHeaders]);

  useEffect(() => {
    childRefs.current = profiles.map((_, i) => childRefs.current[i] || React.createRef());
  }, [profiles]);

  const swipeCard = useCallback(
    (direction) => {
      const currentIndex = profiles.length - 1;
      const ref = childRefs.current[currentIndex];
      if (currentIndex >= 0 && ref && ref.current) {
        ref.current.swipe(direction);
      }
    },
    [profiles.length]
  );

  const handleLike = useCallback(async () => {
    const currentIndex = profiles.length - 1;
    if (currentIndex >= 0) {
      const profile = profiles[currentIndex];
      try {
        await authAPI.followUser(profile.id);
        setLastDirection("right");
        lastDirectionRef.current = "right";
        setBadgeIndex(currentIndex);
        swipeCard("right");
      } catch (error) {
        setError("Failed to like user.");
      }
    }
  }, [profiles, swipeCard]);

  const handleStar = useCallback(() => {
    const currentIndex = profiles.length - 1;
    setLastDirection("up");
    lastDirectionRef.current = "up";
    setBadgeIndex(currentIndex);
    swipeCard("up");
  }, [profiles.length, swipeCard]);

  const handleNope = useCallback(() => {
    const currentIndex = profiles.length - 1;
    setLastDirection("left");
    lastDirectionRef.current = "left";
    setBadgeIndex(currentIndex);
    swipeCard("left");
  }, [profiles.length, swipeCard]);

  // Only remove/move the profile in onCardLeftScreen:
  const handleCardLeftScreen = (profileId) => {
    const skippedProfile = profiles.find((p) => p.id === profileId);

    if (lastDirectionRef.current === "left" && skippedProfile) {
      // Remove from current position and add to skippedQueue
      setProfiles((prev) => prev.filter((p) => p.id !== profileId));
      skippedQueue.current.push(skippedProfile);
    } else {
      setProfiles((prev) => prev.filter((p) => p.id !== profileId));
    }
    setBadgeIndex(null);
    setLastDirection(null);
    lastDirectionRef.current = null;
  };

  // After every render, if there are skipped profiles, re-add them to the end
  useEffect(() => {
    if (skippedQueue.current.length > 0) {
      setProfiles((prev) => {
        // Only add if not already present
        let newProfiles = [...prev];
        skippedQueue.current.forEach((skippedProfile) => {
          if (!newProfiles.find((p) => p.id === skippedProfile.id)) {
            newProfiles.push(skippedProfile);
          }
        });
        return newProfiles;
      });
      skippedQueue.current = [];
    }
  }, [profiles]);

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
    <div className="swipe-container">
      {error && (
        <div style={{ color: "red", textAlign: "center", marginBottom: 8 }}>
          {error}
        </div>
      )}
      {profiles.map((profile, index) => (
        <TinderCard
          ref={
            (childRefs.current[index] =
              childRefs.current[index] || React.createRef())
          }
          className="card-container"
          key={profile.id}
          preventSwipe={["down"]}
          onCardLeftScreen={() => handleCardLeftScreen(profile.id)}
        >
          <div className="card stacked">
            <img
              src={profile.profile_picture || man}
              alt={
                profile.username
                  ? `${profile.username}, ${profile.date_of_birth}`
                  : "Profile"
              }
              onError={(e) => {
                e.target.src = man;
              }}
            />
            <div className="info">
              <div className="card-header">
                <h2>
                  {profile.username},{" "}
                  <span className="age">
                    {calculateAge(profile.date_of_birth)}
                  </span>
                </h2>
                <div className="location">
                  <span role="img" aria-label="location">
                    📍
                  </span>{" "}
                  {profile.city}
                  <span className="distance"> • {profile.country}</span>
                </div>
              </div>
              <p>{profile.description}</p>
            </div>
            {/* Show badge only on the top card */}
            {badgeIndex === index && lastDirection === "left" && (
              <div className="badge nope">
                <FaTimes style={{ color: "#ff7675", marginRight: 8, background: "#fff", borderRadius: "50%", padding: 6, fontSize: 28, boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }} />
                NOPE
              </div>
            )}
            {badgeIndex === index && lastDirection === "right" && (
              <div className="badge like">
                <FaHeart style={{ color: "#ff6b81", marginRight: 8, background: "#fff", borderRadius: "50%", padding: 6, fontSize: 28, boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }} />
                LIKE
              </div>
            )}
            {badgeIndex === index && lastDirection === "up" && (
              <div className="badge star">
                <FaStar style={{ color: "#f7b731", marginRight: 8, background: "#fff", borderRadius: "50%", padding: 6, fontSize: 28, boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }} />
                SUPER
              </div>
            )}
          </div>
        </TinderCard>
      ))}

      <div className="buttons" style={{ display: "flex", justifyContent: "center", gap: 32, marginTop: 24 }}>
        <button
          className="swipe-btn left"
          onClick={handleNope}
          aria-label="Nope"
          style={{
            background: "#fff",
            borderRadius: "50%",
            width: 60,
            height: 60,
            border: "none",
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <FaTimes style={{ color: "#ff7675", fontSize: 32 }} />
        </button>
        <button
          className="swipe-btn fav"
          onClick={handleStar}
          aria-label="Super"
          style={{
            background: "#fff",
            borderRadius: "50%",
            width: 60,
            height: 60,
            border: "none",
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <FaStar style={{ color: "#f7b731", fontSize: 32 }} />
        </button>
        <button
          className="swipe-btn right"
          onClick={handleLike}
          aria-label="Like"
          style={{
            background: "#fff",
            borderRadius: "50%",
            width: 60,
            height: 60,
            border: "none",
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <FaHeart style={{ color: "#ff6b81", fontSize: 32 }} />
        </button>
      </div>
    </div>
  );
}
