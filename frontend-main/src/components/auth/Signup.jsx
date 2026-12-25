import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiClient, getErrorMessage } from "../../api/client";
import { useAuth } from "../../authContext";
import logo from "../../assets/github-mark-white.svg";
import "./auth.css";

export default function Signup() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    if (trimmedUsername.length < 3) {
      setError("Username must be at least 3 characters long.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    try {
      setLoading(true);
      const res = await apiClient.post("/signup", {
        username: trimmedUsername,
        email: trimmedEmail,
        password,
      });

      login(res.data.token, res.data.userId, res.data.user || null);
      navigate("/", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Account creation failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-wrapper">
      <div className="auth-header">
        <img className="auth-logo" src={logo} alt="GitForge logo" />
        <h1 className="auth-title">Create your GitForge account</h1>
      </div>

      <form className="auth-card" onSubmit={handleSignup}>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <div className="form-field">
          <label htmlFor="signup-username" className="form-label">
            Username
          </label>
          <span id="signup-username-hint" className="form-hint">
            3 to 30 characters.
          </span>
          <input
            id="signup-username"
            name="username"
            type="text"
            className="input"
            autoComplete="nickname"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            enterKeyHint="next"
            minLength={3}
            maxLength={30}
            required
            aria-describedby="signup-username-hint"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <span className="field-error">Error: Username must be 3–30 characters.</span>
        </div>

        <div className="form-field">
          <label htmlFor="signup-email" className="form-label">
            Email address
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            className="input"
            autoComplete="username"
            spellCheck="false"
            enterKeyHint="next"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <span className="field-error">Error: Enter a valid email address.</span>
        </div>

        <div className="form-field">
          <label htmlFor="signup-password" className="form-label">
            Password
          </label>
          <span id="signup-password-hint" className="form-hint">
            Minimum 6 characters.
          </span>
          <div className="password-input-row">
            <input
              id="signup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              className="input"
              autoComplete="new-password"
              enterKeyHint="done"
              minLength={6}
              required
              aria-describedby="signup-password-hint"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <span className="field-error">Error: Password must be at least 6 characters.</span>
        </div>

        <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <div className="auth-footer">
        Already have an account? <Link to="/auth">Sign in</Link>
      </div>
    </main>
  );
}
