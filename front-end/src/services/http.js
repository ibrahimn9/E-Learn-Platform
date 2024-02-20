import axios from "axios";

/**
 * Origin of the API, from VITE_API_URL (see .env.example). "/" means the
 * page's own origin, when a web server forwards /api to the API.
 */
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(
  /\/+$/,
  ""
);

/**
 * The one axios instance of the app: API base URL, the session cookie,
 * and the header the API's CSRF protection requires.
 */
const http = axios.create({
  baseURL: `${API_URL}/api/v1`,
  withCredentials: true,
  headers: { "X-Requested-With": "XMLHttpRequest" },
});

/** Event fired when the session has expired, so the app can send the user to /auth. */
export const SESSION_EXPIRED_EVENT = "elearn:session-expired";

// A 401 on a normal request means the session is gone; sign-in and the
// "who am I" probe answer 401 for anonymous visitors, which is expected.
const ANONYMOUS_OK = ["/auth/sign-in", "/auth/me", "/auth/sign-out"];
http.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    if (error.response?.status === 401 && !ANONYMOUS_OK.some((path) => url.startsWith(path))) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

/** Absolute URL of a file the API serves (/uploads, /videos, /img); no double slash. */
export const fileUrl = (path = "") => `${API_URL}/${String(path).replace(/^\/+/, "")}`;

export default http;
