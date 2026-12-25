import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LockIcon, PlusIcon, RepoIcon, StarFillIcon, StarIcon } from "@primer/octicons-react";
import { apiClient, getErrorMessage } from "../../api/client";
import { useAuth } from "../../authContext";
import Navbar from "../Navbar";
import "./repo.css";

export default function RepoList({ defaultTab = "owned" }) {
  const { currentUserId, currentUser, refreshUser } = useAuth();
  const [tab, setTab] = useState(defaultTab);
  const [ownedRepos, setOwnedRepos] = useState([]);
  const [starredRepos, setStarredRepos] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [starBusyId, setStarBusyId] = useState(null);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const loadRepos = useCallback(async () => {
    if (!currentUserId) return;
    setLoading(true);
    setError("");
    try {
      const [mineRes, starredRes] = await Promise.all([
        apiClient.get(`/repo/user/${currentUserId}`),
        apiClient.get(`/users/${currentUserId}/starred`),
      ]);
      setOwnedRepos(Array.isArray(mineRes.data?.repositories) ? mineRes.data.repositories : []);
      setStarredRepos(Array.isArray(starredRes.data?.repositories) ? starredRes.data.repositories : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load repositories."));
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadRepos();
  }, [loadRepos]);

  const starredIds = useMemo(
    () => new Set((currentUser?.starRepos || []).map((id) => String(id))),
    [currentUser]
  );

  const activeRepos = tab === "starred" ? starredRepos : ownedRepos;
  const filteredRepos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeRepos;
    return activeRepos.filter(
      (repo) =>
        repo.name.toLowerCase().includes(q) ||
        (repo.description || "").toLowerCase().includes(q) ||
        (repo.language || "").toLowerCase().includes(q)
    );
  }, [activeRepos, search]);

  const handleToggleStar = async (repoId) => {
    setStarBusyId(repoId);
    try {
      await apiClient.post(`/repo/${repoId}/star`);
      await Promise.all([loadRepos(), refreshUser()]);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update star."));
    } finally {
      setStarBusyId(null);
    }
  };

  return (
    <>
      <Navbar />
      <main className="page-shell">
        <div className="repo-header">
          <div>
            <h1 style={{ fontSize: "1.4rem" }}>Repositories</h1>
            <p className="muted" style={{ fontSize: "0.9rem" }}>
              Manage your own repositories and projects you have starred.
            </p>
          </div>
          <Link to="/create" className="btn btn-primary">
            <PlusIcon size={14} /> New repository
          </Link>
        </div>

        <div className="tabs" role="tablist" aria-label="Repository lists">
          <button
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={tab === "owned"}
            onClick={() => setTab("owned")}
          >
            <RepoIcon size={14} /> Yours ({ownedRepos.length})
          </button>
          <button
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={tab === "starred"}
            onClick={() => setTab("starred")}
          >
            <StarIcon size={14} /> Starred ({starredRepos.length})
          </button>
        </div>

        <div className="form-field" style={{ marginBottom: "1rem", maxWidth: "360px" }}>
          <label htmlFor="repo-list-search" className="visually-hidden">
            Filter repositories
          </label>
          <input
            id="repo-list-search"
            type="search"
            className="input"
            placeholder="Search repositories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: "1rem" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading-state">Loading repositories...</div>
        ) : filteredRepos.length === 0 ? (
          <div className="card empty-state">
            <p>
              {tab === "starred"
                ? "You have not starred any repositories yet."
                : "No repositories found."}
            </p>
            {tab === "owned" && (
              <Link to="/create" className="btn btn-primary">
                Create your first repository
              </Link>
            )}
          </div>
        ) : (
          <div className="stack">
            {filteredRepos.map((repo) => {
              const isStarred = starredIds.has(String(repo._id));
              return (
                <article key={repo._id} className="card stack" style={{ gap: "0.45rem" }}>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <div className="row">
                      <Link to={`/repo/${repo._id}`} style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                        {repo.visibility === false ? <LockIcon size={14} /> : <RepoIcon size={14} />}{" "}
                        {tab === "starred" && repo.owner?.username ? `${repo.owner.username} / ` : ""}
                        {repo.name}
                      </Link>
                      <span className="badge">
                        {repo.visibility === false ? "Private" : "Public"}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={starBusyId === repo._id}
                      onClick={() => handleToggleStar(repo._id)}
                    >
                      {isStarred ? (
                        <StarFillIcon size={14} fill="#d29922" />
                      ) : (
                        <StarIcon size={14} />
                      )}
                      {isStarred ? "Starred" : "Star"} · {repo.starsCount || 0}
                    </button>
                  </div>
                  <p className="muted" style={{ fontSize: "0.9rem" }}>
                    {repo.description || "No description provided."}
                  </p>
                  <div className="row muted" style={{ fontSize: "0.8rem" }}>
                    {repo.language && <span>{repo.language}</span>}
                    <span>{repo.issues?.length || 0} issues</span>
                    {repo.updatedAt && (
                      <span>Updated {new Date(repo.updatedAt).toLocaleDateString()}</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
