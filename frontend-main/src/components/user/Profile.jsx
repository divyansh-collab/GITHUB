import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BookIcon, LockIcon, RepoIcon, StarIcon } from "@primer/octicons-react";
import { apiClient, getErrorMessage } from "../../api/client";
import { useAuth } from "../../authContext";
import Navbar from "../Navbar";
import HeatMapProfile from "./HeatMap";
import "./profile.css";

export default function Profile() {
  const { id: paramUserId } = useParams();
  const { currentUserId, isAuthenticated, refreshUser } = useAuth();
  const targetUserId = paramUserId || currentUserId;
  const isOwnProfile = Boolean(currentUserId && targetUserId === currentUserId);

  const [profile, setProfile] = useState(null);
  const [starredRepos, setStarredRepos] = useState([]);
  const [ownedRepos, setOwnedRepos] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [followBusy, setFollowBusy] = useState(false);

  const [editing, setEditing] = useState(false);
  const [bioInput, setBioInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!targetUserId) return;
    setLoading(true);
    setError("");
    try {
      const [userRes, reposRes, starredRes] = await Promise.all([
        apiClient.get(`/userProfile/${targetUserId}`),
        apiClient.get(`/repo/user/${targetUserId}`),
        apiClient.get(`/users/${targetUserId}/starred`),
      ]);
      setProfile(userRes.data);
      setBioInput(userRes.data.bio || "");
      setEmailInput(userRes.data.email || "");
      setOwnedRepos(Array.isArray(reposRes.data?.repositories) ? reposRes.data.repositories : []);
      setStarredRepos(Array.isArray(starredRes.data?.repositories) ? starredRes.data.repositories : []);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load profile."));
    } finally {
      setLoading(false);
    }
  }, [targetUserId]);

  useEffect(() => {
    setActiveTab("overview");
    setEditing(false);
    setSaveMessage("");
    setSaveError("");
    loadProfile();
  }, [targetUserId, loadProfile]);

  const isFollowing = Boolean(
    currentUserId &&
      profile?.followers?.some((followerId) => String(followerId) === String(currentUserId))
  );

  const handleToggleFollow = async () => {
    if (!targetUserId) return;
    setFollowBusy(true);
    setError("");
    try {
      await apiClient.post(`/users/${targetUserId}/follow`);
      await Promise.all([loadProfile(), refreshUser()]);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update follow status."));
    } finally {
      setFollowBusy(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveError("");
    setSaveMessage("");
    const payload = {
      bio: bioInput.trim(),
      email: emailInput.trim(),
    };
    if (passwordInput) {
      payload.password = passwordInput;
    }

    try {
      setSaving(true);
      const res = await apiClient.put(`/updateProfile/${currentUserId}`, payload);
      setProfile(res.data);
      setPasswordInput("");
      setEditing(false);
      setSaveMessage("Profile updated successfully.");
      await refreshUser();
    } catch (err) {
      setSaveError(getErrorMessage(err, "Failed to update profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="page-shell">
        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: "1rem" }}>
            {error}
          </div>
        )}
        {saveMessage && (
          <div className="alert alert-success" role="status" style={{ marginBottom: "1rem" }}>
            {saveMessage}
          </div>
        )}

        {loading ? (
          <div className="loading-state">Loading profile...</div>
        ) : !profile ? (
          <div className="card empty-state">
            <p>User profile not found.</p>
            <Link to="/" className="btn btn-primary">
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <div className="profile-layout">
            <aside className="card stack">
              <div className="profile-avatar" aria-hidden="true">
                {profile.username.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h1 style={{ fontSize: "1.4rem" }}>{profile.username}</h1>
                {profile.bio && (
                  <p className="muted" style={{ marginTop: "0.35rem", fontSize: "0.9rem" }}>
                    {profile.bio}
                  </p>
                )}
              </div>

              <div className="profile-stats">
                <span>
                  <strong>{profile.followers?.length || 0}</strong> follower
                  {profile.followers?.length === 1 ? "" : "s"}
                </span>
                <span>
                  <strong>{profile.followedUsers?.length || 0}</strong> following
                </span>
                <span>
                  <strong>{ownedRepos.length}</strong> repos
                </span>
              </div>

              {isOwnProfile ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setEditing((prev) => !prev);
                    setSaveError("");
                    setSaveMessage("");
                  }}
                >
                  {editing ? "Cancel editing" : "Edit profile"}
                </button>
              ) : (
                isAuthenticated && (
                  <button
                    type="button"
                    className={`btn ${isFollowing ? "" : "btn-primary"}`}
                    disabled={followBusy}
                    onClick={handleToggleFollow}
                  >
                    {followBusy ? "Updating..." : isFollowing ? "Unfollow" : "Follow"}
                  </button>
                )
              )}

              {editing && isOwnProfile && (
                <form className="stack" onSubmit={handleSaveProfile}>
                  {saveError && (
                    <div className="alert alert-error" role="alert">
                      {saveError}
                    </div>
                  )}
                  <div className="form-field">
                    <label htmlFor="profile-bio" className="form-label">
                      Bio
                    </label>
                    <textarea
                      id="profile-bio"
                      className="textarea"
                      maxLength={200}
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="profile-email" className="form-label">
                      Email
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      className="input"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="profile-password" className="form-label">
                      New password (optional)
                    </label>
                    <input
                      id="profile-password"
                      type="password"
                      className="input"
                      autoComplete="new-password"
                      minLength={6}
                      placeholder="Leave blank to keep current"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </form>
              )}
            </aside>

            <section className="stack">
              <div className="tabs" role="tablist" aria-label="Profile sections">
                <button
                  type="button"
                  role="tab"
                  className="tab-btn"
                  aria-selected={activeTab === "overview"}
                  onClick={() => setActiveTab("overview")}
                >
                  <BookIcon size={14} /> Overview
                </button>
                <button
                  type="button"
                  role="tab"
                  className="tab-btn"
                  aria-selected={activeTab === "repos"}
                  onClick={() => setActiveTab("repos")}
                >
                  <RepoIcon size={14} /> Repositories ({ownedRepos.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  className="tab-btn"
                  aria-selected={activeTab === "starred"}
                  onClick={() => setActiveTab("starred")}
                >
                  <StarIcon size={14} /> Starred ({starredRepos.length})
                </button>
              </div>

              {activeTab === "overview" && <HeatMapProfile userId={targetUserId} />}

              {activeTab === "repos" && (
                ownedRepos.length === 0 ? (
                  <div className="card empty-state">
                    <p>No repositories yet.</p>
                    {isOwnProfile && (
                      <Link to="/create" className="btn btn-primary">
                        Create repository
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="stack">
                    {ownedRepos.map((repo) => (
                      <article key={repo._id} className="card stack" style={{ gap: "0.35rem" }}>
                        <div className="row" style={{ justifyContent: "space-between" }}>
                          <Link to={`/repo/${repo._id}`} style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                            {repo.visibility === false ? <LockIcon size={14} /> : <RepoIcon size={14} />}{" "}
                            {repo.name}
                          </Link>
                          <span className="badge">{repo.visibility === false ? "Private" : "Public"}</span>
                        </div>
                        <p className="muted" style={{ fontSize: "0.9rem" }}>
                          {repo.description || "No description provided."}
                        </p>
                      </article>
                    ))}
                  </div>
                )
              )}

              {activeTab === "starred" && (
                starredRepos.length === 0 ? (
                  <div className="card empty-state">
                    <p>No starred repositories yet.</p>
                  </div>
                ) : (
                  <div className="stack">
                    {starredRepos.map((repo) => (
                      <article key={repo._id} className="card stack" style={{ gap: "0.35rem" }}>
                        <div className="row" style={{ justifyContent: "space-between" }}>
                          <Link to={`/repo/${repo._id}`} style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                            {repo.owner?.username ? `${repo.owner.username} / ` : ""}
                            {repo.name}
                          </Link>
                          <span className="muted" style={{ fontSize: "0.85rem" }}>
                            ★ {repo.starsCount || 0}
                          </span>
                        </div>
                        <p className="muted" style={{ fontSize: "0.9rem" }}>
                          {repo.description || "No description provided."}
                        </p>
                      </article>
                    ))}
                  </div>
                )
              )}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
