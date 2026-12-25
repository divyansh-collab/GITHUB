import axios from "axios";

const rawBaseUrl = import.meta.env?.VITE_API_URL || "http://localhost:3002";
export const API_BASE_URL = rawBaseUrl.replace(/\/$/, "");

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && token !== "undefined" && token !== "null") {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const hadAuth = Boolean(error.config?.headers?.Authorization);
    const reqUrl = String(error.config?.url || "");
    const isAuthAttempt = reqUrl.includes("/login") || reqUrl.includes("/signup");
    if (error.response?.status === 401 && hadAuth && !isAuthAttempt) {
      window.dispatchEvent(new CustomEvent("gitforge:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error?.code === "ECONNABORTED") {
    return "The server took too long to respond (it may be waking up). Please try again.";
  }
  if (!error?.response && error?.request) {
    return "Cannot reach the server. Check your connection or backend URL.";
  }
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}
