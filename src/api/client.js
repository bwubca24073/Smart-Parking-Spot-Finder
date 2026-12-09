import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// The short-lived access token lives only in memory (never localStorage), so an XSS bug
// can't read it from storage. The long-lived refresh token is an httpOnly cookie that
// JavaScript can't read at all.
let accessToken = null;
let onAuthLost = () => {};
export const setAccessToken = (t) => { accessToken = t; };
export const setAuthLostHandler = (fn) => { onAuthLost = fn; };

const api = axios.create({ baseURL: API_URL, withCredentials: true, timeout: 15000 });
const XHR = { "X-Requested-With": "XMLHttpRequest" };

api.interceptors.request.use((cfg) => {
  if (accessToken) cfg.headers.Authorization = `Bearer ${accessToken}`;
  return cfg;
});

// Single-flight: if several requests (or React StrictMode's double effect) ask to refresh at once, they share one call.
let inflight = null;
export function refreshSession() {
  inflight ||= axios
    .post(`${API_URL}/auth/refresh`, null, { withCredentials: true, headers: XHR })
    .then((r) => { accessToken = r.data.token; return r.data; })
    .finally(() => { inflight = null; });
  return inflight;
}

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const original = err.config;
    const isAuthEndpoint = /\/auth\/(login|register|refresh|logout)/.test(original?.url || "");
    if (err.response?.status === 401 && original && !original._retried && !isAuthEndpoint && accessToken) {
      original._retried = true;
      try {
        await refreshSession();
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch {
        accessToken = null;
        onAuthLost();
      }
    }
    return Promise.reject(err);
  }
);

export const authHeaders = XHR;

export function errMsg(e) {
  if (e?.response?.data?.message) return e.response.data.message;
  if (e?.code === "ERR_NETWORK" || e?.request) return "Can't reach the server. Is the API running?";
  return e?.message || "Something went wrong";
}

export default api;
