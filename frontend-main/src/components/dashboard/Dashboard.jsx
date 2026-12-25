import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LockIcon, PlusIcon, RepoIcon, SearchIcon, StarFillIcon, StarIcon } from "@primer/octicons-react";
import { apiClient, getErrorMessage } from "../../api/client";
import { useAuth } from "../../authContext";
import Navbar from "../Navbar";
import "./dashboard.css";

function formatRelativeDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function Dashboard() {
  const { currentUserId, currentUser, refreshUser } = useAuth();
  const [myRepos, setMyRepos] = useState([]);
  const [exploreRepos, setExploreRepos] = useState([]);
  const [activities, setActivities] = useState([]);
  const [mySearch, setMySearch] = useState("");
  const [exploreSearch, setExploreSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [starBusyId, setStarBusyId] = useState(null);

  const starredSet = useMemo(
    () => new Set((currentUser?.starRepos || []).map((id) => String(id))),
    [currentUser]
  );

  const loadDashboard = useCallback(async () => {
    if (!currentUserId) return;
    setLoading(true);
    setError("");
    try {
      const [mineRes, allRes, feedRes] = await Promise.all([
        apiClient.get(`/repo/user/${currentUserId}`),
        apiClient.get("/repo/all"),
        apiClient.get("/activity/feed"),
      ]);
      setMyRepos(Array.isArray(mineRes.data?.repositories) ? mineRes.data.repositories : []);
      setExploreRepos(Array.isArray(allRes.data) ? allRes.data : []);
      setActivities(Array.isArray(feedRes.data?.activities) ? feedRes.data.activities : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load dashboard data."));
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredMyRepos = useMemo(() => {
    const q = mySearch.trim().toLowerCase();
    if (!q) return myRepos;
    return myRepos.filter((repo) => repo.name.toLowerCase().includes(q));
  }, [myRepos, mySearch]);

  const filteredExploreRepos = useMemo(() => {
    const q = exploreSearch.trim().toLowerCase();
    if (!q) return exploreRepos;
    return exploreRepos.filter(
      (repo) =>
        repo.name.toLowerCase().includes(q) ||
        (repo.description || "").toLowerCase().includes(q) ||
        (repo.language || "").toLowerCase().includes(q)
    );
  }, [exploreRepos, exploreSearch]);

  const handleToggleStar = async (repoId) => {
    setStarBusyId(repoId);
    try {
      const res = await apiClient.post(`/repo/${repoId}/star`);
      setExploreRepos((prev) =>
        prev.map((repo) =>
          repo._id === repoId ? { ...repo, starsCount: res.data.starsCount } : repo
        )
      );
      setMyRepos((prev) =>
        prev.map((repo) =>
          repo._id === repoId ? { ...repo, starsCount: res.data.starsCount } : repo
        )
      );
      await refreshUser();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update star status."));
    } finally {
      setStarBusyId(null);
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

        {loading ? (
          <div className="loading-state">Loading dashboard...</div>
        ) : (
          <div className="dashboard-grid">
            <aside className="card" aria-label="Your repositories">
              <div className="panel-header">
                <h2 className="panel-title">Your repositories</h2>
                <Link to="/create" className="btn btn-primary btn-sm">
                  <PlusIcon size={12} />
                  New
                </Link>
              </div>

              <div className="form-field" style={{ marginBottom: "0.85rem" }}>
                <label htmlFor="my-repo-search" className="visually-hidden">
                  Filter your repositories
                </label>
                <input
                  id="my-repo-search"
                  type="search"
                  className="input"
                  placeholder="Find a repository..."
                  value={mySearch}
                  onChange={(e) => setMySearch(e.target.value)}
                />
              </div>

              {filteredMyRepos.length === 0 ? (
                <div className="empty-state" style={{ padding: "1rem 0.25rem" }}>
                  <p style={{ fontSize: "0.875rem" }}>
                    {myRepos.length === 0
                      ? "You have not created a repository yet."
                      : "No repositories match your filter."}
                  </p>
                  {myRepos.length === 0 && (
                    <Link to="/create" className="btn btn-sm">
                      Create your first repo
                    </Link>
                  )}
                </div>
              ) : (
                <ul className="repo-mini-list">
                  {filteredMyRepos.map((repo) => (
                    <li key={repo._id} className="repo-mini-item">
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <Link to={`/repo/${repo._id}`} className="repo-mini-link">
                          {repo.visibility === false ? <LockIcon size={12} /> : <RepoIcon size={12} />}{" "}
                          {repo.name}
                        </Link>
                        <span className="muted" style={{ fontSize: "0.75rem" }}>
                          ★ {repo.starsCount || 0}
                        </span>
                      </div>
                      {repo.description && (
                        <p className="muted" style={{ fontSize: "0.8rem" }}>
                          {repo.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </aside>

            <section className="stack" aria-label="Explore repositories">
              <div className="panel-header" style={{ marginBottom: 0 }}>
                <h1 style={{ fontSize: "1.25rem" }}>Explore repositories</h1>
                <div className="row">
                  <SearchIcon size={16} className="muted" />
                  <label htmlFor="explore-search" className="visually-hidden">
                    Search repositories
                  </label>
                  <input
                    id="explore-search"
                    type="search"
                    className="input"
                    style={{ width: "240px", maxWidth: "100%" }}
                    placeholder="Search repositories..."
                    value={exploreSearch}
                    onChange={(e) => setExploreSearch(e.target.value)}
                  />
                </div>
              </div>

              {filteredExploreRepos.length === 0 ? (
                <div className="card empty-state">
                  <p>No repositories found matching your search.</p>
                </div>
              ) : (
                <div className="stack">
                  {filteredExploreRepos.map((repo) => {
                    const isStarred = starredSet.has(String(repo._id));
                    return (
                      <article key={repo._id} className="explore-card">
                        <div className="explore-card-top">
                          <div className="stack" style={{ gap: "0.2rem" }}>
                            <div className="row">
                              {repo.owner?._id && (
                                <>
                                  <Link to={`/users/${repo.owner._id}`} className="muted" style={{ fontSize: "0.9rem" }}>
                                    {repo.owner.username}
                                  </Link>
                                  <span className="muted">/</span>
                                </>
                              )}
                              <Link
                                to={`/repo/${repo._id}`}
                                style={{ fontWeight: 700, fontSize: "1.05rem" }}
                              >
                                {repo.name}
                              </Link>
                              <span className="badge">
                                {repo.visibility === false ? "Private" : "Public"}
                              </span>
                            </div>
                            <p className="muted" style={{ fontSize: "0.9rem" }}>
                              {repo.description || "No description provided."}
                            </p>
                          </div>

                          <button
                            type="button"
                            className="btn btn-sm"
                            disabled={starBusyId === repo._id}
                            onClick={() => handleToggleStar(repo._id)}
                            aria-pressed={isStarred}
                          >
                            {isStarred ? (
                              <StarFillIcon size={14} fill="#d29922" />
                            ) : (
                              <StarIcon size={14} />
                            )}
                            {isStarred ? "Starred" : "Star"} · {repo.starsCount || 0}
                          </button>
                        </div>

                        <div className="explore-meta">
                          {repo.language && <span>{repo.language}</span>}
                          <span>{repo.issues?.length || 0} issues</span>
                          {repo.updatedAt && <span>Updated {formatRelativeDate(repo.updatedAt)}</span>}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <aside className="card dashboard-activity" aria-label="Recent activity">
              <div className="panel-header">
                <h2 className="panel-title">Recent activity</h2>
              </div>

              {activities.length === 0 ? (
                <p className="muted" style={{ fontSize: "0.875rem" }}>
                  Create a repository, open an issue, or follow developers to see live activity here.
                </p>
              ) : (
                <ul className="activity-list">
                  {activities.map((item) => (
                    <li key={item._id} className="activity-item">
                      <div>
                        {item.user?._id && (
                          <Link to={`/users/${item.user._id}`} style={{ fontWeight: 600 }}>
                            {item.user.username}
                          </Link>
                        )}{" "}
                        <span>{item.message}</span>
                      </div>
                      <div className="row" style={{ fontSize: "0.75rem" }}>
                        {item.repository?._id && (
                          <Link to={`/repo/${item.repository._id}`} className="muted">
                            {item.repository.name}
                          </Link>
                        )}
                        <span className="muted">{formatRelativeDate(item.createdAt)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
