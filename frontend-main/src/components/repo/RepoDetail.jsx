import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CheckCircleIcon,
  CodeIcon,
  EyeIcon,
  IssueOpenedIcon,
  LockIcon,
  PencilIcon,
  RepoIcon,
  StarFillIcon,
  StarIcon,
  TrashIcon,
} from "@primer/octicons-react";
import { apiClient, getErrorMessage } from "../../api/client";
import { useAuth } from "../../authContext";
import Navbar from "../Navbar";
import ConfirmDialog from "../ConfirmDialog";
import "./repo.css";

export default function RepoDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUserId, currentUser, isAuthenticated, refreshUser } = useAuth();

  const [repo, setRepo] = useState(null);
  const [issues, setIssues] = useState([]);
  const [activeTab, setActiveTab] = useState("code");
  const [issueFilter, setIssueFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  // Repo editing
  const [editingRepo, setEditingRepo] = useState(false);
  const [editDesc, setEditDesc] = useState("");
  const [editLang, setEditLang] = useState("");
  const [editReadme, setEditReadme] = useState("");
  const [newContentSnippet, setNewContentSnippet] = useState("");
  const [savingRepo, setSavingRepo] = useState(false);

  // Issue creation & editing
  const [issueTitle, setIssueTitle] = useState("");
  const [issueDesc, setIssueDesc] = useState("");
  const [issueFormKey, setIssueFormKey] = useState(0);
  const [creatingIssue, setCreatingIssue] = useState(false);
  const [editingIssueId, setEditingIssueId] = useState(null);
  const [editIssueTitle, setEditIssueTitle] = useState("");
  const [editIssueDesc, setEditIssueDesc] = useState("");

  // Confirmation dialogs
  const [confirmDeleteRepo, setConfirmDeleteRepo] = useState(false);
  const [deleteIssueTarget, setDeleteIssueTarget] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [starBusy, setStarBusy] = useState(false);

  const loadRepo = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const [repoRes, issueRes] = await Promise.all([
        apiClient.get(`/repo/${id}`),
        apiClient.get(`/issue/all/${id}`),
      ]);
      setRepo(repoRes.data);
      setEditDesc(repoRes.data.description || "");
      setEditLang(repoRes.data.language || "");
      setEditReadme(repoRes.data.readme || "");
      setIssues(Array.isArray(issueRes.data) ? issueRes.data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load repository."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setActiveTab("code");
    setEditingRepo(false);
    setEditingIssueId(null);
    setStatusMessage("");
    setIssueFormKey((prev) => prev + 1);
    loadRepo();
  }, [id, loadRepo]);

  const isOwner = Boolean(currentUserId && repo?.owner?._id && String(repo.owner._id) === String(currentUserId));
  const isStarred = useMemo(
    () => Boolean(repo && currentUser?.starRepos?.some((rid) => String(rid) === String(repo._id))),
    [repo, currentUser]
  );

  const openIssueCount = issues.filter((item) => item.status === "open").length;
  const visibleIssues = useMemo(() => {
    if (issueFilter === "all") return issues;
    return issues.filter((item) => item.status === issueFilter);
  }, [issues, issueFilter]);

  const handleToggleStar = async () => {
    if (!isAuthenticated) {
      navigate("/auth", { state: { from: `/repo/${id}` } });
      return;
    }
    setStarBusy(true);
    try {
      const res = await apiClient.post(`/repo/${id}/star`);
      setRepo((prev) => (prev ? { ...prev, starsCount: res.data.starsCount } : prev));
      await refreshUser();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to star repository."));
    } finally {
      setStarBusy(false);
    }
  };

  const handleToggleVisibility = async () => {
    setError("");
    setStatusMessage("");
    try {
      const res = await apiClient.patch(`/repo/toggle/${id}`);
      setRepo(res.data.repository);
      setStatusMessage(
        `Repository is now ${res.data.repository.visibility ? "public" : "private"}.`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Unable to change visibility."));
    }
  };

  const handleSaveRepo = async (e) => {
    e.preventDefault();
    setSavingRepo(true);
    setError("");
    setStatusMessage("");
    try {
      const payload = {
        description: editDesc,
        language: editLang,
        readme: editReadme,
      };
      if (newContentSnippet.trim()) {
        payload.content = newContentSnippet.trim();
      }
      const res = await apiClient.put(`/repo/update/${id}`, payload);
      setRepo(res.data.repository);
      setNewContentSnippet("");
      setEditingRepo(false);
      setStatusMessage("Repository updated successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save repository changes."));
    } finally {
      setSavingRepo(false);
    }
  };

  const handleConfirmDeleteRepo = async () => {
    setActionBusy(true);
    try {
      await apiClient.delete(`/repo/delete/${id}`);
      setConfirmDeleteRepo(false);
      navigate("/repo", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete repository."));
      setConfirmDeleteRepo(false);
    } finally {
      setActionBusy(false);
    }
  };

  const handleCreateIssue = async (e) => {
    e.preventDefault();
    setError("");
    setStatusMessage("");
    if (!issueTitle.trim() || !issueDesc.trim()) {
      setError("Both issue title and description are required.");
      return;
    }

    try {
      setCreatingIssue(true);
      const res = await apiClient.post(`/issue/create/${id}`, {
        title: issueTitle.trim(),
        description: issueDesc.trim(),
      });
      setIssues((prev) => [res.data, ...prev]);
      setIssueTitle("");
      setIssueDesc("");
      setIssueFormKey((prev) => prev + 1);
      setStatusMessage("Issue created.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create issue."));
    } finally {
      setCreatingIssue(false);
    }
  };

  const handleToggleIssueStatus = async (issue) => {
    setError("");
    const nextStatus = issue.status === "open" ? "closed" : "open";
    try {
      const res = await apiClient.put(`/issue/update/${issue._id}`, {
        status: nextStatus,
      });
      setIssues((prev) =>
        prev.map((item) => (item._id === issue._id ? res.data.issue : item))
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update issue status."));
    }
  };

  const handleSaveIssueEdit = async (e, issueId) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiClient.put(`/issue/update/${issueId}`, {
        title: editIssueTitle.trim(),
        description: editIssueDesc.trim(),
      });
      setIssues((prev) =>
        prev.map((item) => (item._id === issueId ? res.data.issue : item))
      );
      setEditingIssueId(null);
      setStatusMessage("Issue updated.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update issue."));
    }
  };

  const handleConfirmDeleteIssue = async () => {
    if (!deleteIssueTarget) return;
    setActionBusy(true);
    try {
      await apiClient.delete(`/issue/delete/${deleteIssueTarget._id}`);
      setIssues((prev) => prev.filter((item) => item._id !== deleteIssueTarget._id));
      setDeleteIssueTarget(null);
      setStatusMessage("Issue deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete issue."));
      setDeleteIssueTarget(null);
    } finally {
      setActionBusy(false);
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
        {statusMessage && (
          <div className="alert alert-success" role="status" style={{ marginBottom: "1rem" }}>
            {statusMessage}
          </div>
        )}

        {loading ? (
          <div className="loading-state">Loading repository...</div>
        ) : !repo ? (
          <div className="card empty-state">
            <p>Repository unavailable.</p>
            <Link to="/" className="btn btn-primary">
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <>
            <div className="repo-header">
              <div className="stack" style={{ gap: "0.3rem" }}>
                <div className="row">
                  {repo.visibility === false ? <LockIcon size={16} /> : <RepoIcon size={16} />}
                  {repo.owner?._id && (
                    <>
                      <Link to={`/users/${repo.owner._id}`} style={{ fontSize: "1.15rem" }}>
                        {repo.owner.username}
                      </Link>
                      <span className="muted">/</span>
                    </>
                  )}
                  <h1 style={{ fontSize: "1.35rem" }}>{repo.name}</h1>
                  <span className="badge">
                    {repo.visibility === false ? "Private" : "Public"}
                  </span>
                  {repo.language && <span className="badge">{repo.language}</span>}
                </div>
                <p className="muted" style={{ fontSize: "0.95rem" }}>
                  {repo.description || "No description provided."}
                </p>
              </div>

              <div className="row">
                <button type="button" className="btn btn-sm" disabled={starBusy} onClick={handleToggleStar}>
                  {isStarred ? (
                    <StarFillIcon size={14} fill="#d29922" />
                  ) : (
                    <StarIcon size={14} />
                  )}
                  {isStarred ? "Starred" : "Star"} · {repo.starsCount || 0}
                </button>
                {isOwner && (
                  <>
                    <button type="button" className="btn btn-sm" onClick={handleToggleVisibility}>
                      <EyeIcon size={14} /> Make {repo.visibility ? "private" : "public"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setConfirmDeleteRepo(true)}
                    >
                      <TrashIcon size={14} /> Delete
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="tabs" role="tablist" aria-label="Repository views">
              <button
                type="button"
                role="tab"
                className="tab-btn"
                aria-selected={activeTab === "code"}
                onClick={() => setActiveTab("code")}
              >
                <CodeIcon size={14} /> Code &amp; README
              </button>
              <button
                type="button"
                role="tab"
                className="tab-btn"
                aria-selected={activeTab === "issues"}
                onClick={() => setActiveTab("issues")}
              >
                <IssueOpenedIcon size={14} /> Issues ({openIssueCount} open)
              </button>
            </div>

            {activeTab === "code" && (
              <div className="stack">
                <div className="card stack">
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <h2 style={{ fontSize: "1rem" }}>README</h2>
                    {isOwner && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setEditingRepo((prev) => !prev)}
                      >
                        <PencilIcon size={14} /> {editingRepo ? "Cancel" : "Edit repository"}
                      </button>
                    )}
                  </div>

                  {editingRepo && isOwner ? (
                    <form className="stack" onSubmit={handleSaveRepo}>
                      <div className="form-field">
                        <label htmlFor="edit-repo-desc" className="form-label">
                          Description
                        </label>
                        <input
                          id="edit-repo-desc"
                          className="input"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="edit-repo-lang" className="form-label">
                          Language
                        </label>
                        <input
                          id="edit-repo-lang"
                          className="input"
                          value={editLang}
                          onChange={(e) => setEditLang(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="edit-repo-readme" className="form-label">
                          README content
                        </label>
                        <textarea
                          id="edit-repo-readme"
                          className="textarea"
                          rows={8}
                          value={editReadme}
                          onChange={(e) => setEditReadme(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="add-content-snippet" className="form-label">
                          Append file/snapshot entry (optional)
                        </label>
                        <input
                          id="add-content-snippet"
                          className="input"
                          placeholder="e.g. src/index.js — initial API route handler"
                          value={newContentSnippet}
                          onChange={(e) => setNewContentSnippet(e.target.value)}
                        />
                      </div>
                      <div className="row" style={{ justifyContent: "flex-end" }}>
                        <button type="submit" className="btn btn-primary" disabled={savingRepo}>
                          {savingRepo ? "Saving..." : "Save changes"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <pre className="readme-box">
                      {repo.readme || "No README added yet."}
                    </pre>
                  )}
                </div>

                {repo.content?.length > 0 && (
                  <div className="card stack">
                    <h2 style={{ fontSize: "1rem" }}>Tracked entries ({repo.content.length})</h2>
                    <ul style={{ margin: 0, paddingLeft: "1.25rem" }}>
                      {repo.content.map((entry, idx) => (
                        <li key={idx} style={{ fontFamily: "var(--font-mono)", fontSize: "0.875rem" }}>
                          {entry}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {activeTab === "issues" && (
              <div className="stack">
                {isAuthenticated ? (
                  <form key={issueFormKey} className="card stack" onSubmit={handleCreateIssue}>
                    <h2 style={{ fontSize: "1rem" }}>Open a new issue</h2>
                    <div className="form-field">
                      <label htmlFor="issue-title" className="form-label">
                        Title *
                      </label>
                      <input
                        id="issue-title"
                        className="input"
                        required
                        maxLength={200}
                        placeholder="Summarize the bug or feature request"
                        value={issueTitle}
                        onChange={(e) => setIssueTitle(e.target.value)}
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="issue-desc" className="form-label">
                        Description *
                      </label>
                      <textarea
                        id="issue-desc"
                        className="textarea"
                        required
                        maxLength={5000}
                        placeholder="Add steps to reproduce, context, or acceptance criteria"
                        value={issueDesc}
                        onChange={(e) => setIssueDesc(e.target.value)}
                      />
                    </div>
                    <div className="row" style={{ justifyContent: "flex-end" }}>
                      <button type="submit" className="btn btn-primary" disabled={creatingIssue}>
                        {creatingIssue ? "Submitting..." : "Submit new issue"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="alert alert-info">
                    <Link to="/auth">Sign in</Link> to open or manage issues on this repository.
                  </div>
                )}

                <div className="row">
                  <button
                    type="button"
                    className={`btn btn-sm ${issueFilter === "all" ? "btn-primary" : ""}`}
                    onClick={() => setIssueFilter("all")}
                  >
                    All ({issues.length})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${issueFilter === "open" ? "btn-primary" : ""}`}
                    onClick={() => setIssueFilter("open")}
                  >
                    Open ({openIssueCount})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${issueFilter === "closed" ? "btn-primary" : ""}`}
                    onClick={() => setIssueFilter("closed")}
                  >
                    Closed ({issues.length - openIssueCount})
                  </button>
                </div>

                {visibleIssues.length === 0 ? (
                  <div className="card empty-state">
                    <p>No issues match this filter.</p>
                  </div>
                ) : (
                  <div className="stack">
                    {visibleIssues.map((issue) => {
                      const canManageIssue =
                        isOwner ||
                        Boolean(currentUserId && String(issue.author?._id) === currentUserId);
                      const isEditing = editingIssueId === issue._id;

                      return (
                        <article key={issue._id} className="issue-card">
                          {isEditing ? (
                            <form
                              className="stack"
                              onSubmit={(e) => handleSaveIssueEdit(e, issue._id)}
                            >
                              <input
                                className="input"
                                required
                                value={editIssueTitle}
                                onChange={(e) => setEditIssueTitle(e.target.value)}
                                aria-label="Edit issue title"
                              />
                              <textarea
                                className="textarea"
                                required
                                value={editIssueDesc}
                                onChange={(e) => setEditIssueDesc(e.target.value)}
                                aria-label="Edit issue description"
                              />
                              <div className="row" style={{ justifyContent: "flex-end" }}>
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  onClick={() => setEditingIssueId(null)}
                                >
                                  Cancel
                                </button>
                                <button type="submit" className="btn btn-primary btn-sm">
                                  Save issue
                                </button>
                              </div>
                            </form>
                          ) : (
                            <>
                              <div className="issue-header">
                                <div className="row">
                                  <span
                                    className={`badge ${
                                      issue.status === "open" ? "badge-open" : "badge-closed"
                                    }`}
                                  >
                                    {issue.status === "open" ? (
                                      <IssueOpenedIcon size={12} />
                                    ) : (
                                      <CheckCircleIcon size={12} />
                                    )}
                                    {issue.status}
                                  </span>
                                  <h3 style={{ fontSize: "1rem" }}>{issue.title}</h3>
                                </div>

                                {canManageIssue && (
                                  <div className="row">
                                    <button
                                      type="button"
                                      className="btn btn-sm"
                                      onClick={() => handleToggleIssueStatus(issue)}
                                    >
                                      {issue.status === "open" ? "Close" : "Reopen"}
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm"
                                      onClick={() => {
                                        setEditingIssueId(issue._id);
                                        setEditIssueTitle(issue.title);
                                        setEditIssueDesc(issue.description);
                                      }}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-danger btn-sm"
                                      onClick={() => setDeleteIssueTarget(issue)}
                                    >
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>
                              <p style={{ fontSize: "0.9rem", whiteSpace: "pre-wrap" }}>
                                {issue.description}
                              </p>
                              <p className="muted" style={{ fontSize: "0.8rem" }}>
                                Opened by {issue.author?.username || "user"} on{" "}
                                {issue.createdAt
                                  ? new Date(issue.createdAt).toLocaleDateString()
                                  : "recently"}
                              </p>
                            </>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <ConfirmDialog
        open={confirmDeleteRepo}
        title="Delete this repository?"
        message={`This will permanently delete "${repo?.name}" along with all of its issues and activity history.`}
        confirmLabel="Delete repository"
        busy={actionBusy}
        onConfirm={handleConfirmDeleteRepo}
        onCancel={() => setConfirmDeleteRepo(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteIssueTarget)}
        title="Delete this issue?"
        message={`This will permanently delete "${deleteIssueTarget?.title}".`}
        confirmLabel="Delete issue"
        busy={actionBusy}
        onConfirm={handleConfirmDeleteIssue}
        onCancel={() => setDeleteIssueTarget(null)}
      />
    </>
  );
}
