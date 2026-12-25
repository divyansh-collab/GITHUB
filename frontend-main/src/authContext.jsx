import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiClient } from "./api/client";

const AuthContext = createContext(null);

function readStoredValue(key) {
  const value = localStorage.getItem(key);
  if (!value || value === "undefined" || value === "null") {
    return null;
  }
  return value;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readStoredValue("token"));
  const [currentUserId, setCurrentUserId] = useState(() => readStoredValue("userId"));
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(() => Boolean(readStoredValue("token")));

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    setToken(null);
    setCurrentUserId(null);
    setCurrentUser(null);
    setLoadingAuth(false);
  }, []);

  const login = useCallback((nextToken, userId, userObj = null) => {
    localStorage.setItem("token", nextToken);
    localStorage.setItem("userId", String(userId));
    setToken(nextToken);
    setCurrentUserId(String(userId));
    if (userObj) {
      setCurrentUser(userObj);
    }
    setLoadingAuth(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = readStoredValue("token");
    if (!activeToken) {
      setLoadingAuth(false);
      return null;
    }
    try {
      const res = await apiClient.get("/me");
      setCurrentUser(res.data);
      setCurrentUserId(String(res.data._id));
      localStorage.setItem("userId", String(res.data._id));
      return res.data;
    } catch (err) {
      if (err?.response?.status === 401) {
        logout();
      }
      return null;
    } finally {
      setLoadingAuth(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoadingAuth(false);
    }
  }, [token, refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener("gitforge:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("gitforge:unauthorized", handleUnauthorized);
  }, [logout]);

  return (
    <AuthContext.Provider
      value={{
        token,
        currentUserId,
        currentUser,
        setCurrentUser,
        loadingAuth,
        isAuthenticated: Boolean(token && currentUserId),
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
