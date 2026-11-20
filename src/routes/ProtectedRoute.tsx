import { Outlet, Navigate, useLocation } from "react-router"
import { isTokenValid, clearSession, SESSION_EXPIRED_KEY } from "../lib/auth"

const ProtectedRoute = () => {
  const location = useLocation();
  const token = localStorage.getItem("adminToken");

  if (!isTokenValid(token)) {
    if (token) {
      // Token present but expired/malformed — end the stale session.
      clearSession();
      sessionStorage.setItem(SESSION_EXPIRED_KEY, "1");
    }
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }

  return <Outlet />
}

export default ProtectedRoute
