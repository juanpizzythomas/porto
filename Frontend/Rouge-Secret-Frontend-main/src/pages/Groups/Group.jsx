import React, { useEffect, useState, useCallback } from "react";
import "./Group.css";
import GroupTravelers from "../../assets/Group_of_travels.jpg";
import { FaLock, FaVideo, FaEdit, FaUsers, FaCog, FaEllipsisH } from "react-icons/fa";
import { useParams } from "react-router-dom";
import { socialAPI, authAPI } from "../../utils/api";
import { toast } from "react-toastify";
import CreatePost from "../Feed/CreatePost";
import { FaRegCommentDots, FaHeart, FaRegHeart } from "react-icons/fa";
import { MdSend } from "react-icons/md";

const GroupPage = () => {
  const { id } = useParams();

  // All useState hooks at the top
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [isMember, setIsMember] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [showCommentsFor, setShowCommentsFor] = useState(null);
  const [showAllMediaFor, setShowAllMediaFor] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    about: "",
    type: "public"
  });
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [coverImageFile, setCoverImageFile] = useState(null);

  // Fetch group posts logic as a reusable function
  const fetchGroupPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const res = await socialAPI.getGroupPosts(id);
      const postsData = res.data?.data?.posts || res.data?.posts || res.data || [];
      const safePosts = Array.isArray(postsData) ? postsData.map(post => ({
        ...post,
        media: Array.isArray(post?.media) ? post.media : [],
        reaction: Array.isArray(post?.reaction) ? post.reaction : [],
        comment: Array.isArray(post?.comment) ? post.comment : []
      })) : [];
      setPosts(safePosts);
    } catch (error) {
      console.error("Error fetching posts:", error);
      setPosts([]);
    }
    setLoadingPosts(false);
  }, [id]);

  // Get group details
  const fetchGroup = useCallback(async () => {
    try {
      const res = await socialAPI.getGroupDetails(id);
      const groupData = res.data?.data || res.data || {};
      setGroup(groupData);
      setEditForm({
        name: groupData.name || "",
        about: groupData.about || "",
        type: groupData.type || "public"
      });
    } catch {
      setGroup(null);
    }
  }, [id]);

  // Get group members and check membership
  const fetchMembersAndCheck = useCallback(async () => {
    try {
      // Members are included in the group detail response
      const memberList = Array.isArray(group?.members) ? group.members.map(m => m.member) : [];
      setMembers(memberList);
      
      if (currentUser && group) {
        // Use the backend's is_member field
        setIsMember(group.is_member || false);
        // Check if user is admin (group creator)
        setIsAdmin((group.created_by?.id || group.created_by) === currentUser.id);
      } else {
        setIsMember(false);
        setIsAdmin(false);
      }
    } catch {
      setMembers([]);
      setIsMember(false);
      setIsAdmin(false);
    }
  }, [currentUser, group]);

  // Join group
  const handleJoin = async () => {
    try {
      await socialAPI.joinGroup(id);
      toast.success("Successfully joined the group!");
      fetchGroup(); // Refresh group data to get updated membership status
    } catch (err) {
      toast.error("Failed to join group.");
    }
  };

  // Leave group
  const handleLeave = async () => {
    try {
      await socialAPI.leaveGroup(id);
      toast.success("Successfully left the group!");
      fetchGroup(); // Refresh group data to get updated membership status
    } catch (err) {
      toast.error("Failed to leave group.");
    }
  };

  // Update group
  const handleUpdateGroup = async () => {
    try {
      const formData = new FormData();
      formData.append("name", editForm.name);
      formData.append("about", editForm.about);
      formData.append("type", editForm.type);
      if (profileImageFile) formData.append("group_image", profileImageFile);
      if (coverImageFile) formData.append("cover_photo", coverImageFile);
      
      await socialAPI.updateGroup(id, formData);
      toast.success("Group updated successfully!");
      fetchGroup();
      setShowEditModal(false);
      setProfileImageFile(null);
      setCoverImageFile(null);
    } catch (err) {
      console.error("Update error:", err);
      toast.error("Failed to update group.");
    }
  };

  // Fetch current user
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const res = await authAPI.getUserProfile();
        setCurrentUser(res.data.data);
      } catch {
        setCurrentUser(null);
      }
    };
    fetchCurrentUser();
  }, []);

  // Fetch group and members
  useEffect(() => {
    fetchGroup();
  }, [fetchGroup]);

  useEffect(() => {
    if (group) {
      fetchMembersAndCheck();
    }
  }, [fetchMembersAndCheck, group]);

  // Replace the useEffect for fetching group posts
  useEffect(() => {
    if (id) fetchGroupPosts();
  }, [id, fetchGroupPosts]);

  // Update handlePostCreated to always refresh group posts
  const handlePostCreated = async (newPost) => {
    setShowCreatePost(false);
    await fetchGroupPosts();
  };

  // Helper: Check if current user liked the post
  const hasLiked = (post) =>
    post.reaction && currentUser
      ? post.reaction.some((r) => r.user === currentUser.id)
      : false;

  // Like/Unlike handler (optimistic update)
  const handleLike = (postId) => {
    setPosts((prevPosts) =>
      prevPosts.map((p) =>
        p.id === postId
          ? {
              ...p,
              reaction: hasLiked(p)
                ? p.reaction.filter((r) => r.user !== currentUser.id)
                : [...(p.reaction || []), { user: currentUser.id, like: true }],
            }
          : p
      )
    );
    // Fire and forget API call
    socialAPI.reactToPost(postId)
      .catch(() => {
        // Optionally: revert UI or show error if needed
      });
  };

  const handleCommentChange = (postId, value) => {
    setCommentInputs((prev) => ({ ...prev, [postId]: value }));
  };

  const handleCommentSubmit = async (postId) => {
    try {
      await socialAPI.commentPost(postId, commentInputs[postId]);
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
      // Refresh posts after comment
      const res = await socialAPI.getGroupPosts(id);
      const postsData = res.data?.data?.posts || res.data?.posts || res.data || [];
      
      // Ensure all posts have safe defaults for required properties
      const safePosts = Array.isArray(postsData) ? postsData.map(post => ({
        ...post,
        media: Array.isArray(post?.media) ? post.media : [],
        reaction: Array.isArray(post?.reaction) ? post.reaction : [],
        comment: Array.isArray(post?.comment) ? post.comment : []
      })) : [];
      
      setPosts(safePosts);
    } catch (err) {
      console.error("Error posting comment:", err);
      toast.error("Failed to post comment.");
    }
  };

  // Media grid/locked overlay helpers
  const LockedOverlay = ({ price }) => (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        zIndex: 2,
        borderRadius: 16,
        background: "rgba(22,22,22,0.18)",
        backdropFilter: "blur(2px)"
      }}
    >
      <div style={{
        background: "rgba(255,255,255,0.92)",
        borderRadius: 50,
        width: 64,
        height: 64,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 10,
        boxShadow: "0 4px 16px 0 rgba(0,0,0,0.10)"
      }}>
        <svg width="32" height="32" fill="none" stroke="#1877f2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <rect x="3" y="11" width="18" height="8" rx="4" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>
      <span style={{ fontWeight: 700, fontSize: 20, color: "#fff", marginBottom: 2 }}>Locked Content</span>
      <span style={{ fontSize: 15, color: "#fff" }}>
        Pay <span style={{ color: "#1877f2", fontWeight: 600 }}>{price}</span> coins to unlock
      </span>
    </div>
  );

  return (
    <main className="group-page">
      {/* Cover Photo */}
      <div className="group-cover-photo" style={{
        width: "100%",
        height: 220,
        borderRadius: 10,
        background: `url(${group?.cover_photo || group?.group_image || GroupTravelers}) center center/cover no-repeat`,
        position: "relative",
        marginBottom: 0,
      }}>
        {/* Group DP */}
        <img
          src={group?.group_image || GroupTravelers}
          alt="Group DP"
          className="group-dp"
          style={{
            width: 100,
            height: 100,
            borderRadius: "50%",
            objectFit: "cover",
            border: "4px solid #fff",
            position: "absolute",
            left: 32,
            bottom: -50,
            background: "#fff"
          }}
          onError={e => { e.target.src = GroupTravelers; }}
        />
      </div>

      <div className="group-header" style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
        {/* Go Live button on its own line */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 2 }}>
          <button className="go-live-btn">
            <FaVideo style={{ marginRight: 6 }} />
            Go Live
          </button>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h1 className="group-title" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 0 }}>
              {group?.name || "Group of Travellers"}
              {group?.type === "private" && <FaLock className="group-icon" />}
            </h1>
            <span style={{ color: "#666", fontSize: 15 }}>
              {group?.type
                ? `${group.type.charAt(0).toUpperCase() + group.type.slice(1)} group`
                : "Private group"}
              {" - "}
              {group?.total_members || members.length} members
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="action-btn" onClick={() => setShowMembersModal(true)}>Members</button>
            {isMember ? (
              <button className="action-btn primary danger" onClick={handleLeave}>Leave</button>
            ) : (
              <button className="action-btn primary" onClick={handleJoin}>Join</button>
            )}
            <button className="action-btn">Share</button>
            {/* Only show Edit if current user is group creator */}
            {currentUser && group && (group.created_by === currentUser.id || group.created_by?.id === currentUser.id) && (
              <button className="action-btn" onClick={() => setShowEditModal(true)}>
                <FaEdit style={{ marginRight: 6 }} /> Edit
              </button>
            )}
          </div>
        </div>
        {/* Group Bio/About */}
        <p className="group-subtitle" style={{ margin: 0 }}>
          {group?.about || "No group bio yet."}
        </p>
        {/* Member avatars row below group bio */}
        <div className="member-avatars" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '10px 0 0 0' }}>
          {(Array.isArray(members) && members.length > 0
            ? members.slice(0, 10)
            : []
          ).map((member, idx) => (
            <img
              key={idx}
              src={member?.profile_picture || member?.avatar || GroupTravelers}
              alt={`member-${idx}`}
              className="member-avatar"
              onError={e => { e.target.src = GroupTravelers; }}
              style={{ cursor: 'pointer' }}
              onClick={() => setShowMembersModal(true)}
            />
          ))}
          {members.length > 10 && (
            <div
              className="member-avatar more-members"
              style={{ background: '#eee', color: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, cursor: 'pointer' }}
              onClick={() => setShowMembersModal(true)}
            >
              +{members.length - 10}
            </div>
          )}
        </div>
      </div>

      <div className="group-main">
        <div className="group-about">
          <h3>About</h3>
          <p>
            {group?.about ||
              "This group is for those who love to travel and share adventures."}
          </p>
          <div style={{ marginTop: 24 }}>
            <h4 style={{ margin: "0 0 12px 0", fontSize: 16, color: "#1877f2" }}>Group Info</h4>
            <div style={{ fontSize: 14, color: "#666", lineHeight: 1.6 }}>
              <div><strong>Type:</strong> {group?.type?.charAt(0).toUpperCase() + group?.type?.slice(1) || "Public"}</div>
              <div><strong>Members:</strong> {group?.total_members || members.length}</div>
              <div><strong>Created:</strong> {group?.created_at ? new Date(group.created_at).toLocaleDateString() : "Unknown"}</div>
            </div>
          </div>
        </div>
        <div className="group-feed">
          {/* Facebook-style Create Post box */}
          {isMember && (
            <div
              className="post-input-container"
              style={{ cursor: "pointer" }}
              onClick={() => setShowCreatePost(true)}
            >
              <div
                className="post-input"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  background: "#fff",
                  borderRadius: 12,
                  padding: "12px 16px",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.04)"
                }}
              >
                <img
                  src={currentUser?.profile_picture || GroupTravelers}
                  alt="User"
                  className="user-avatar"
                  style={{ width: 60, height: 60, marginRight: 0, objectFit: "cover", borderRadius: "50%" }}
                  onError={e => { e.target.src = GroupTravelers; }}
                />
                <input
                  type="text"
                  placeholder={`What's on your mind, ${currentUser?.username || "User"}?`}
                  style={{
                    fontSize: 17,
                    padding: "12px 18px",
                    borderRadius: 20,
                    border: "1px solid #eee",
                    background: "#f0f2f5",
                    width: "100%",
                    marginLeft: 0,
                    cursor: "pointer"
                  }}
                  readOnly
                />
              </div>
            </div>
          )}
          {showCreatePost && currentUser && (
            <CreatePost
              user={currentUser}
              groupId={id}
              onClose={() => setShowCreatePost(false)}
              onPostCreated={handlePostCreated}
            />
          )}
          {showCreatePost && !currentUser && (
            <div style={{ textAlign: "center", margin: 32 }}>Loading...</div>
          )}

          {/* Posts Feed */}
          <div className="posts-feed">
            {loadingPosts ? (
              <div style={{ color: "#888", textAlign: "center", marginTop: 24 }}>
                Loading posts...
              </div>
            ) : !Array.isArray(posts) || posts.length === 0 ? (
              <div style={{ color: "#888", textAlign: "center", marginTop: 24 }}>
                {isMember ? "No posts yet. Be the first to post!" : "Join the group to see posts!"}
              </div>
            ) : (
              posts.map((post) => {
                // Safety check: ensure post exists and has required properties
                if (!post || !post.id) {
                  return null; // Skip rendering invalid posts
                }
                
                const locked = Boolean(post?.is_paid) && (!post?.payments || post.payments.length === 0);

                // Helper for rendering a single media item
                const renderMedia = (item, idx, style = {}) => {
                  if (item.media_type === "image" || !item.media_type) {
                    return (
                      <img
                        key={item.id || idx}
                        src={item.media}
                        alt="media"
                        style={{
                          width: "100%",
                          height: 180,
                          objectFit: "cover",
                          borderRadius: 12,
                          background: "#eee",
                          ...style,
                        }}
                      />
                    );
                  } else if (item.media_type === "video") {
                    return (
                      <video
                        key={item.id || idx}
                        src={item.media}
                        controls={!locked}
                        style={{
                          width: "100%",
                          height: 180,
                          objectFit: "cover",
                          borderRadius: 12,
                          background: "#eee",
                          ...style,
                        }}
                      />
                    );
                  }
                  return null;
                };

                // Media grid logic (safe check)
                const mediaArray = Array.isArray(post.media) ? post.media : [];
                const mediaCount = mediaArray.length;
                let mediaGrid = null;
                if (mediaCount === 1) {
                  mediaGrid = (
                    <div className="post-media-grid one">
                      {renderMedia(mediaArray[0], 0)}
                      {locked && <LockedOverlay price={post.price} />}
                    </div>
                  );
                } else if (mediaCount === 2) {
                  mediaGrid = (
                    <div className="post-media-grid two">
                      {mediaArray.map((item, idx) => renderMedia(item, idx))}
                      {locked && <LockedOverlay price={post.price} />}
                    </div>
                  );
                } else if (mediaCount === 3 || mediaCount === 4) {
                  mediaGrid = (
                    <div className="post-media-grid four">
                      {mediaArray.slice(0, 4).map((item, idx) => renderMedia(item, idx))}
                      {locked && <LockedOverlay price={post.price} />}
                    </div>
                  );
                } else if (mediaCount > 4) {
                  mediaGrid = (
                    <div className="post-media-grid four">
                      {mediaArray.slice(0, 3).map((item, idx) => renderMedia(item, idx))}
                      <div className="post-media-more" onClick={() => setShowAllMediaFor(post.id)}>
                        {renderMedia(mediaArray[3], 3)}
                        <div className="post-media-more-overlay">
                          +{mediaCount - 4} more
                        </div>
                      </div>
                      {locked && <LockedOverlay price={post.price} />}
                      {showAllMediaFor === post.id && (
                        <div className="post-media-modal" onClick={() => setShowAllMediaFor(null)}>
                          <div className="post-media-modal-content" onClick={e => e.stopPropagation()}>
                            {mediaArray.map((item, idx) => renderMedia(item, idx, { height: 220 }))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <div key={post.id} className="post" style={{ marginBottom: 24, borderRadius: 12, overflow: "hidden", background: "#fff", boxShadow: "0 4px 16px rgba(0,0,0,0.1)" }}>
                    <div className="post-header" style={{ display: "flex", alignItems: "center", marginBottom: 8, padding: "12px 16px" }}>
                      <img
                        src={post.author?.profile_picture || GroupTravelers}
                        alt={post.author?.username || "User"}
                        className="member-avatar"
                        style={{ marginRight: 10 }}
                        onError={e => { e.target.src = GroupTravelers; }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 16 }}>{post.author?.username || "User"}</div>
                        <div style={{ fontSize: 13, color: "#888" }}>
                          {post.created_at
                            ? (post.created_at.includes("T")
                                ? post.created_at.split("T")[0]
                                : post.created_at.split(" ")[0])
                            : ""}
                        </div>
                      </div>
                      <button style={{ background: "none", border: "none", cursor: "pointer", color: "#888" }}>
                        <FaEllipsisH />
                      </button>
                    </div>
                    <div className="post-media-wrapper">{mediaGrid}</div>
                    <div style={{ padding: "0 16px" }}>
                      <p style={{ filter: locked ? "blur(4px)" : "none", margin: "12px 0" }}>{post.content}</p>
                      <div className="post-actions" style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderTop: "1px solid #f0f0f0", marginTop: 12 }}>
                        <div
                          className="post-icons like"
                          style={{ cursor: "pointer", color: post.reaction?.some(r => r.like) ? "#e25555" : "#888", display: "flex", alignItems: "center", gap: 6 }}
                          onClick={() => handleLike(post.id)}
                        >
                          {post.reaction?.some(r => r.like) ? <FaHeart /> : <FaRegHeart />}
                          <span className="like-count">
                            {post.reaction?.filter(r => r.like).length || 0}
                          </span>
                        </div>
                        <div
                          className="post-icons"
                          style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                          onClick={() => setShowCommentsFor(post.id)}
                        >
                          <FaRegCommentDots />
                          <span className="count">
                            {post.comment?.length || 0}
                          </span>
                        </div>
                        <div className="post-icons" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <MdSend />
                          <span> Share</span>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0" }}>
                        <input
                          type="text"
                          placeholder="Add a comment..."
                          value={commentInputs[post.id] || ""}
                          onChange={e => handleCommentChange(post.id, e.target.value)}
                          style={{
                            flex: 1,
                            borderRadius: 18,
                            border: "1px solid #eee",
                            padding: "8px 14px",
                            fontSize: 15,
                            background: "#f8f9fa"
                          }}
                        />
                        <button
                          onClick={() => handleCommentSubmit(post.id)}
                          disabled={!commentInputs[post.id] || !commentInputs[post.id].trim()}
                          style={{
                            padding: "6px 18px",
                            borderRadius: 18,
                            background: "#1877f2",
                            color: "#fff",
                            border: "none",
                            fontWeight: 500,
                            fontSize: 15,
                            cursor: "pointer",
                            opacity: (!commentInputs[post.id] || !commentInputs[post.id].trim()) ? 0.6 : 1
                          }}
                          type="button"
                        >
                          Comment
                        </button>
                      </div>
                    </div>
                    {showCommentsFor === post.id && (
                      <div
                        className="modal-overlay"
                        style={{
                          position: "fixed",
                          top: 0, left: 0, right: 0, bottom: 0,
                          background: "rgba(0,0,0,0.35)",
                          zIndex: 1000,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center"
                        }}
                        onClick={() => setShowCommentsFor(null)}
                      >
                        <div
                          className="comments-modal"
                          style={{
                            background: "#fff",
                            borderRadius: 12,
                            maxWidth: 420,
                            width: "90%",
                            maxHeight: "70vh",
                            overflowY: "auto",
                            boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
                            padding: 24,
                            position: "relative"
                          }}
                          onClick={e => e.stopPropagation()}
                        >
                          <button
                            style={{
                              position: "absolute",
                              top: 10,
                              right: 16,
                              background: "none",
                              border: "none",
                              fontSize: 24,
                              cursor: "pointer",
                              color: "#888"
                            }}
                            onClick={() => setShowCommentsFor(null)}
                            aria-label="Close"
                          >
                            &times;
                          </button>
                          <h3 style={{ margin: "0 0 16px 0", fontWeight: 600, fontSize: 20 }}>Comments</h3>
                          {post.comment?.length > 0 ? (
                            post.comment.map((c, idx) => (
                              <div
                                key={c.id || idx}
                                style={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                  gap: 12,
                                  marginBottom: 18,
                                  borderBottom: "1px solid #f0f0f0",
                                  paddingBottom: 10
                                }}
                              >
                                <img
                                  src={c.user?.profile_picture || GroupTravelers}
                                  alt={c.user?.username || "User"}
                                  style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: "50%",
                                    objectFit: "cover",
                                    border: "1px solid #eee"
                                  }}
                                />
                                <div>
                                  <div style={{ fontWeight: 500, fontSize: 15 }}>
                                    {c.user?.username || "John Doe"}
                                  </div>
                                  <div style={{ fontSize: 14, color: "#444", margin: "2px 0 4px 0" }}>
                                    {c.comment}
                                  </div>
                                  <div style={{ fontSize: 12, color: "#888" }}>
                                    {c.created_at ? new Date(c.created_at).toLocaleString() : ""}
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div style={{ color: "#888", textAlign: "center", marginTop: 24 }}>No comments yet.</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Edit Group Modal */}
      {showEditModal && (
        <div
          className="modal-overlay"
          style={{
            position: "fixed",
            top: 0, left: 0, right: 0, bottom: 0,
            background: "rgba(0,0,0,0.35)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
          onClick={() => setShowEditModal(false)}
        >
          <div
            className="modal-content"
            style={{
              background: "#fff",
              borderRadius: 12,
              maxWidth: 700,
              width: "98%",
              padding: 18,
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)"
            }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{ margin: "0 0 16px 0", fontWeight: 600, fontSize: 20 }}>Edit Group</h3>
            <div style={{ display: "flex", flexDirection: "row", gap: 24 }}>
              {/* Left: Text fields */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Group Name</label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={e => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #ddd",
                      fontSize: 16
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>About</label>
                  <textarea
                    value={editForm.about}
                    onChange={e => setEditForm(prev => ({ ...prev, about: e.target.value }))}
                    rows={3}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #ddd",
                      fontSize: 16,
                      resize: "vertical"
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Group Type</label>
                  <select
                    value={editForm.type}
                    onChange={e => setEditForm(prev => ({ ...prev, type: e.target.value }))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #ddd",
                      fontSize: 16
                    }}
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>
              {/* Right: Image uploads */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'flex-start' }}>
                <div>
                  <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Profile Picture</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e => setProfileImageFile(e.target.files[0])}
                  />
                  <div style={{ marginTop: 6 }}>
                    <img
                      src={profileImageFile ? URL.createObjectURL(profileImageFile) : group?.group_image || GroupTravelers}
                      alt="Profile Preview"
                      style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover', border: '2px solid #eee' }}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Cover Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e => setCoverImageFile(e.target.files[0])}
                  />
                  <div style={{ marginTop: 6 }}>
                    <img
                      src={coverImageFile ? URL.createObjectURL(coverImageFile) : group?.cover_photo || group?.group_image || GroupTravelers}
                      alt="Cover Preview"
                      style={{ width: '100%', height: 60, borderRadius: 8, objectFit: 'cover', border: '2px solid #eee' }}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 12 }}>
              <button
                onClick={() => setShowEditModal(false)}
                style={{
                  padding: "10px 20px",
                  borderRadius: 8,
                  border: "1px solid #ddd",
                  background: "#fff",
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateGroup}
                style={{
                  padding: "10px 20px",
                  borderRadius: 8,
                  border: "none",
                  background: "#2563eb",
                  color: "#fff",
                  cursor: "pointer",
                  fontWeight: 500
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Members Modal */}
      {showMembersModal && (
        <div
          className="modal-overlay"
          style={{
            position: "fixed",
            top: 0, left: 0, right: 0, bottom: 0,
            background: "rgba(0,0,0,0.35)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
          onClick={() => setShowMembersModal(false)}
        >
          <div
            className="modal-content"
            style={{
              background: "#fff",
              borderRadius: 12,
              maxWidth: 600,
              width: "90%",
              maxHeight: "80vh",
              overflowY: "auto",
              padding: 24,
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)"
            }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{ margin: "0 0 20px 0", fontWeight: 600, fontSize: 20 }}>
              Members ({members.length})
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {members.map((member, idx) => (
                <div
                  key={member.id || idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px",
                    borderRadius: 8,
                    background: "#f8f9fa"
                  }}
                >
                  <img
                    src={member.profile_picture || member.avatar || GroupTravelers}
                    alt={member.username || "User"}
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: "50%",
                      objectFit: "cover"
                    }}
                    onError={e => { e.target.src = GroupTravelers; }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: 16 }}>
                      {member.username || member.first_name || "User"}
                    </div>
                    <div style={{ fontSize: 14, color: "#666" }}>
                      {member.email || "No email"}
                    </div>
                  </div>
                  {member.id === group?.created_by && (
                    <span style={{
                      padding: "4px 8px",
                      background: "#1877f2",
                      color: "#fff",
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 500
                    }}>
                      Admin
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default GroupPage;