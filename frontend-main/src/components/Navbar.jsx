import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { PlusIcon, SignOutIcon, ThreeBarsIcon, XIcon } from "@primer/octicons-react";
import { useAuth } from "../authContext";
import logo from "../assets/github-mark-white.svg";
import "./navbar.css";

export default function Navbar() {
  const { isAuthenticated, currentUser, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/auth");
  };

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Primary navigation">
        <Link to="/" className="nav-brand" onClick={() => setMenuOpen(false)}>
          <img src={logo} alt="" className="nav-logo" />
          <span>GitForge</span>
        </Link>

        <button
          type="button"
          className="nav-toggle btn btn-sm"
          aria-expanded={menuOpen}
          aria-controls="primary-nav-links"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <XIcon size={16} /> : <ThreeBarsIcon size={16} />}
        </button>

        <div id="primary-nav-links" className={`nav-links ${menuOpen ? "open" : ""}`}>
          {isAuthenticated ? (
            <>
              <NavLink to="/" end className="nav-link" onClick={() => setMenuOpen(false)}>
                Dashboard
              </NavLink>
              <NavLink to="/repo" className="nav-link" onClick={() => setMenuOpen(false)}>
                Repositories
              </NavLink>
              <NavLink to="/profile" className="nav-link" onClick={() => setMenuOpen(false)}>
                {currentUser?.username ? `@${currentUser.username}` : "Profile"}
              </NavLink>
              <Link
                to="/create"
                className="btn btn-primary btn-sm"
                onClick={() => setMenuOpen(false)}
              >
                <PlusIcon size={14} />
                New Repo
              </Link>
              <button type="button" className="btn btn-sm" onClick={handleLogout}>
                <SignOutIcon size={14} />
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/auth" className="nav-link" onClick={() => setMenuOpen(false)}>
                Sign in
              </NavLink>
              <Link
                to="/signup"
                className="btn btn-primary btn-sm"
                onClick={() => setMenuOpen(false)}
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
