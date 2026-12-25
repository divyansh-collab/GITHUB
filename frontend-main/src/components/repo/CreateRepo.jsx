import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LockIcon, RepoIcon } from "@primer/octicons-react";
import { apiClient, getErrorMessage } from "../../api/client";
import Navbar from "../Navbar";
import "./repo.css";

export default function CreateRepo() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("");
  const [visibility, setVisibility] = useState(true);
  const [readme, setReadme] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Repository name is required.");
      return;
    }

    try {
      setLoading(true);
      const res = await apiClient.post("/repo/create", {
        name: trimmedName,
        description: description.trim(),
        language: language.trim(),
        visibility,
        readme,
      });
      navigate(`/repo/${res.data.repositoryID}`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create repository."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="page-shell">
        <div className="card repo-form-card stack">
          <div>
            <h1 style={{ fontSize: "1.4rem" }}>Create a new repository</h1>
            <p className="muted" style={{ fontSize: "0.9rem", marginTop: "0.25rem" }}>
              A repository stores your project metadata, README, snapshots, and issues.
            </p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="stack" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="repo-name" className="form-label">
                Repository name *
              </label>
              <input
                id="repo-name"
                type="text"
                className="input"
                required
                maxLength={100}
                placeholder="e.g. awesome-api"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <span className="field-error">Error: Repository name is required.</span>
            </div>

            <div className="form-field">
              <label htmlFor="repo-description" className="form-label">
                Description
              </label>
              <input
                id="repo-description"
                type="text"
                className="input"
                maxLength={500}
                placeholder="Short summary of what this repository does"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="repo-language" className="form-label">
                Primary language
              </label>
              <input
                id="repo-language"
                type="text"
                className="input"
                maxLength={40}
                placeholder="e.g. JavaScript, Python, TypeScript"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              />
            </div>

            <fieldset style={{ border: "none", padding: 0, margin: 0 }} className="stack">
              <legend className="form-label" style={{ marginBottom: "0.4rem" }}>
                Visibility
              </legend>
              <div className="visibility-options">
                <label className={`visibility-option ${visibility ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="visibility"
                    checked={visibility}
                    onChange={() => setVisibility(true)}
                  />
                  <div>
                    <div className="row" style={{ fontWeight: 600 }}>
                      <RepoIcon size={14} /> Public
                    </div>
                    <p className="muted" style={{ fontSize: "0.8rem" }}>
                      Anyone can discover this repository and view its issues.
                    </p>
                  </div>
                </label>

                <label className={`visibility-option ${!visibility ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="visibility"
                    checked={!visibility}
                    onChange={() => setVisibility(false)}
                  />
                  <div>
                    <div className="row" style={{ fontWeight: 600 }}>
                      <LockIcon size={14} /> Private
                    </div>
                    <p className="muted" style={{ fontSize: "0.8rem" }}>
                      Only you can view and manage this repository.
                    </p>
                  </div>
                </label>
              </div>
            </fieldset>

            <div className="form-field">
              <label htmlFor="repo-readme" className="form-label">
                Starter README (optional)
              </label>
              <textarea
                id="repo-readme"
                className="textarea"
                rows={6}
                placeholder="# Project Name&#10;&#10;Describe setup, usage, and architecture..."
                value={readme}
                onChange={(e) => setReadme(e.target.value)}
              />
            </div>

            <div className="row" style={{ justifyContent: "flex-end" }}>
              <Link to="/" className="btn">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Creating..." : "Create repository"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}
