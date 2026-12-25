import { Navigate, useLocation, useRoutes } from "react-router-dom";
import { useAuth } from "./authContext";
import Dashboard from "./components/dashboard/Dashboard";
import Profile from "./components/user/Profile";
import Login from "./components/auth/Login";
import Signup from "./components/auth/Signup";
import CreateRepo from "./components/repo/CreateRepo";
import RepoList from "./components/repo/RepoList";
import RepoDetail from "./components/repo/RepoDetail";
import NotFound from "./components/NotFound";

function ProtectedRoute({ children }) {
  const { isAuthenticated, loadingAuth } = useAuth();
  const location = useLocation();

  if (loadingAuth) {
    return <div className="loading-state">Loading your workspace...</div>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }
  return children;
}

function GuestOnlyRoute({ children }) {
  const { isAuthenticated, loadingAuth } = useAuth();
  if (loadingAuth) {
    return <div className="loading-state">Loading...</div>;
  }
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function ProjectRoutes() {
  return useRoutes([
    {
      path: "/",
      element: (
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      ),
    },
    {
      path: "/auth",
      element: (
        <GuestOnlyRoute>
          <Login />
        </GuestOnlyRoute>
      ),
    },
    {
      path: "/signup",
      element: (
        <GuestOnlyRoute>
          <Signup />
        </GuestOnlyRoute>
      ),
    },
    {
      path: "/create",
      element: (
        <ProtectedRoute>
          <CreateRepo />
        </ProtectedRoute>
      ),
    },
    {
      path: "/repo",
      element: (
        <ProtectedRoute>
          <RepoList defaultTab="owned" />
        </ProtectedRoute>
      ),
    },
    {
      path: "/starred",
      element: (
        <ProtectedRoute>
          <RepoList defaultTab="starred" />
        </ProtectedRoute>
      ),
    },
    {
      path: "/repo/:id",
      element: <RepoDetail />,
    },
    {
      path: "/profile",
      element: (
        <ProtectedRoute>
          <Profile />
        </ProtectedRoute>
      ),
    },
    {
      path: "/users/:id",
      element: <Profile />,
    },
    {
      path: "*",
      element: <NotFound />,
    },
  ]);
}
