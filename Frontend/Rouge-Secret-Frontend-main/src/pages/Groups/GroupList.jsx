import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaLock, FaUsers, FaPlus } from "react-icons/fa";
import GroupTravelers from "../../assets/Group_of_travels.jpg";
import CreateGroup from "./CreateGroup";
import { socialAPI, authAPI } from "../../utils/api";
import { toast } from "react-toastify";
import "./Group.css";

export default function GroupList() {
  const [groups, setGroups] = useState([]);
  const [discoverGroups, setDiscoverGroups] = useState([]);
  const [search, setSearch] = useState("");
  const [discoverSearch, setDiscoverSearch] = useState("");
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [loading, setLoading] = useState(true);
  const [discoverLoading, setDiscoverLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchGroups();
      fetchDiscoverGroups();
    }
  }, [currentUser]);

  const fetchCurrentUser = async () => {
    try {
      const res = await authAPI.getUserProfile();
      setCurrentUser(res.data?.data || res.data);
    } catch (error) {
      console.error("Error fetching current user:", error);
      setCurrentUser(null);
    }
  };

  const fetchGroups = async () => {
    setLoading(true);
    try {
      const res = await socialAPI.getGroups();
      console.log('Groups API response:', res);
      
      // Handle different response structures
      let groupsData = [];
      if (res && res.data) {
        if (Array.isArray(res.data)) {
          // Direct array response
          groupsData = res.data;
        } else if (res.data.data && Array.isArray(res.data.data)) {
          // Wrapped response structure
          groupsData = res.data.data;
        } else if (res.data.results && Array.isArray(res.data.results)) {
          // Paginated response
          groupsData = res.data.results;
        }
      }
      
      console.log('Extracted groups data:', groupsData);
      setGroups(groupsData);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching groups:", error);
      toast.error("Failed to fetch groups");
      setLoading(false);
    }
  };

  const fetchDiscoverGroups = async () => {
    setDiscoverLoading(true);
    try {
      const res = await socialAPI.getDiscoverGroups();
      console.log('Discover Groups API response:', res);
      
      // Handle different response structures
      let discoverGroupsData = [];
      if (res && res.data) {
        if (Array.isArray(res.data)) {
          // Direct array response
          discoverGroupsData = res.data;
        } else if (res.data.data && Array.isArray(res.data.data)) {
          // Wrapped response structure
          discoverGroupsData = res.data.data;
        } else if (res.data.results && Array.isArray(res.data.results)) {
          // Paginated response
          discoverGroupsData = res.data.results;
        }
      }
      
      console.log('Extracted discover groups data:', discoverGroupsData);
      setDiscoverGroups(discoverGroupsData);
      setDiscoverLoading(false);
    } catch (error) {
      console.error("Error fetching discover groups:", error);
      toast.error("Failed to fetch discoverable groups");
      setDiscoverLoading(false);
    }
  };

  const filteredGroups = (groups || []).filter(
    (group) =>
      (group.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (group.about || '').toLowerCase().includes(search.toLowerCase())
  );

  const filteredDiscoverGroups = (discoverGroups || []).filter(
    (group) =>
      (group.name || '').toLowerCase().includes(discoverSearch.toLowerCase()) ||
      (group.about || '').toLowerCase().includes(discoverSearch.toLowerCase())
  );

  const handleJoinGroup = async (groupId) => {
    try {
      await socialAPI.joinGroup(groupId);
      toast.success("Successfully joined the group!");
      // Refresh both lists to update the UI
      fetchGroups();
      fetchDiscoverGroups();
    } catch (error) {
      console.error("Error joining group:", error);
      toast.error("Failed to join group");
    }
  };

  return (
    <div className="groups-main-content">
      {/* My Groups Section */}
      <div className="group-header">
        <h1 className="group-list-title">My Groups</h1>
        <div className="group-list-subtitle">
          Groups you have joined. Create a new group to get started.
        </div>
        <div className="group-search-row">
          <input
            type="text"
            placeholder="Search groups..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="group-search-input group-search-input-flex"
            aria-label="Search groups"
          />
          <button
            className="create-group-btn"
            onClick={() => setShowCreateGroup(true)}
          >
            <FaPlus style={{ marginRight: 8 }} /> Create Group
          </button>
        </div>
      </div>
      {showCreateGroup && (
        <CreateGroup onClose={() => setShowCreateGroup(false)} />
      )}

      <div className="group-list-cards group-list-grid">
        {loading ? (
          <div className="group-list-empty">Loading...</div>
        ) : filteredGroups.length === 0 ? (
          <div className="group-list-empty">
            <p>You haven't joined any groups yet.</p>
            <p>Create a new group or ask someone to invite you to join theirs.</p>
          </div>
        ) : (
          filteredGroups.map((group) => {
            return (
              <div key={group.id} className="modern-card group-card">
                <Link
                  to={`/home/group/${group.id}`}
                  className="group-card-link"
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <img
                    src={group.group_image || GroupTravelers}
                    alt={group.name}
                    className="group-card-img"
                    onError={(e) => {
                      e.target.src = GroupTravelers;
                    }}
                  />
                  <div className="group-card-body">
                    <h3 className="group-card-title">
                      {group.name}
                      <span className="group-type-icon">
                        {group.type === "private" ? (
                          <FaLock className="group-card-icon" />
                        ) : (
                          <FaUsers className="group-card-icon" />
                        )}
                      </span>
                    </h3>
                    <div className="group-card-meta">
                      {group.type.charAt(0).toUpperCase() + group.type.slice(1)} group &middot; {group.total_members} members
                    </div>
                    {/* Group description */}
                    <div className="group-card-about">{group.about || "No description available"}</div>
                  </div>
                </Link>
              </div>
            );
          })
        )}
      </div>

      {/* Discover Section */}
      <div className="group-header" style={{ marginTop: '40px' }}>
        <h1 className="group-list-title">Discover</h1>
        <div className="group-list-subtitle">
          Groups you can join created by other users.
        </div>
        <div className="group-search-row">
          <input
            type="text"
            placeholder="Search discoverable groups..."
            value={discoverSearch}
            onChange={(e) => setDiscoverSearch(e.target.value)}
            className="group-search-input group-search-input-flex"
            aria-label="Search discoverable groups"
          />
        </div>
      </div>

      <div className="group-list-cards group-list-grid">
        {discoverLoading ? (
          <div className="group-list-empty">Loading...</div>
        ) : filteredDiscoverGroups.length === 0 ? (
          <div className="group-list-empty">
            <p>No groups available to join at the moment.</p>
            <p>Check back later or create your own group!</p>
          </div>
        ) : (
          filteredDiscoverGroups.map((group) => {
            return (
              <div key={group.id} className="modern-card group-card">
                <div className="group-card-link" style={{ textDecoration: "none", color: "inherit" }}>
                  <img
                    src={group.group_image || GroupTravelers}
                    alt={group.name}
                    className="group-card-img"
                    onError={(e) => {
                      e.target.src = GroupTravelers;
                    }}
                  />
                  <div className="group-card-body">
                    <h3 className="group-card-title">
                      {group.name}
                      <span className="group-type-icon">
                        {group.type === "private" ? (
                          <FaLock className="group-card-icon" />
                        ) : (
                          <FaUsers className="group-card-icon" />
                        )}
                      </span>
                    </h3>
                    <div className="group-card-meta">
                      {group.type.charAt(0).toUpperCase() + group.type.slice(1)} group &middot; {group.total_members} members
                    </div>
                    {/* Group description */}
                    <div className="group-card-about">{group.about || "No description available"}</div>
                    {/* Join button */}
                    <button
                      className="join-group-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleJoinGroup(group.id);
                      }}
                    >
                      Join Group
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}