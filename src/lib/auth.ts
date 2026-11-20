import axios from "axios";

const TOKEN_KEY = "adminToken";
const ADMIN_KEY = "admin";
export const SESSION_EXPIRED_KEY = "adminSessionExpired";

/** Decode the JWT payload (no verification — that is the backend's job). */
const decodePayload = (token: string): { exp?: number } | null => {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
};

/** True when a token exists, is well-formed, and has not expired. */
export const isTokenValid = (token: string | null): boolean => {
  if (!token) return false;
  const payload = decodePayload(token);
  if (!payload) return false;
  if (payload.exp && payload.exp * 1000 <= Date.now()) return false;
  return true;
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADMIN_KEY);
};

let redirecting = false;

/** Clear the stale session once and send the admin to login. */
export const expireSession = () => {
  if (redirecting) return;
  redirecting = true;
  clearSession();
  sessionStorage.setItem(SESSION_EXPIRED_KEY, "1");
  if (!window.location.pathname.startsWith("/login")) {
    window.location.replace("/login");
  } else {
    redirecting = false;
  }
};

let installed = false;

/**
 * Global axios guard:
 *  - blocks protected requests when the stored token is already expired
 *    (prevents bursts of guaranteed-401 calls)
 *  - on any 401 from an authenticated request, ends the session once.
 */
export const installAuthInterceptors = () => {
  if (installed) return;
  installed = true;

  axios.interceptors.request.use((config) => {
    const header =
      (config.headers as any)?.Authorization ??
      (config.headers as any)?.authorization;
    if (typeof header === "string" && header.startsWith("Bearer ")) {
      const token = header.slice(7);
      if (!isTokenValid(token)) {
        expireSession();
        return Promise.reject(
          new axios.Cancel("Admin session expired")
        );
      }
    }
    return config;
  });

  axios.interceptors.response.use(
    (res) => res,
    (error) => {
      const status = error?.response?.status;
      const sentAuth =
        error?.config?.headers?.Authorization ??
        error?.config?.headers?.authorization;
      if (status === 401 && sentAuth) {
        expireSession();
      }
      return Promise.reject(error);
    }
  );
};
