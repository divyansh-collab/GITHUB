import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiClient, getErrorMessage } from "../../api/client";
import { useAuth } from "../../authContext";
import logo from "../../assets/github-mark-white.svg";
import "./auth.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    try {
      setLoading(true);
      const res = await apiClient.post("/login", {
        email: trimmedEmail,
        password,
      });

      login(res.data.token, res.data.userId, res.data.user || null);
      const rawFrom = location.state?.from;
      const destination =
        typeof rawFrom === "string" && rawFrom.startsWith("/") && !rawFrom.startsWith("//")
          ? rawFrom
          : "/";
      navigate(destination, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Sign in failed. Please check your credentials."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-wrapper">
      <div className="auth-header">
        <img className="auth-logo" src={logo} alt="GitForge logo" />
        <h1 className="auth-title">Sign in to GitForge</h1>
      </div>

      <form className="auth-card" onSubmit={handleLogin} noValidate={false}>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <div className="form-field">
          <label htmlFor="login-email" className="form-label">
            Email address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            className="input"
            autoComplete="username"
            spellCheck="false"
            enterKeyHint="next"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-describedby="login-email-hint"
          />
          <span className="field-error">Error: Enter a valid email address.</span>
          <span id="login-email-hint" className="visually-hidden">
            Format: you@example.com
          </span>
        </div>

        <div className="form-field">
          <label htmlFor="login-password" className="form-label">
            Password
          </label>
          <div className="password-input-row">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              className="input"
              autoComplete="current-password"
              enterKeyHint="done"
              required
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
        </div>

        <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="auth-footer">
        New to GitForge? <Link to="/signup">Create an account</Link>
      </div>
    </main>
  );
}
