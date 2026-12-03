import { Navigate, Outlet } from 'react-router-dom';
import { dashboardPathForRole, normalizeMarketplaceRole } from '../Auth/authApi';

export default function ProtectedRoute({ allowedRoles, children }) {
  const token = localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token') || localStorage.getItem('token');
  const storedUser = localStorage.getItem('user_data') || localStorage.getItem('carebox_user') || sessionStorage.getItem('user_data');
  let user;
  try {
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch {
    return <Navigate to="/login" replace />;
  }

  // If there is no token or user data, redirect to login
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  // If the route has specific allowed roles and the user's role isn't one of them, deny access
  const role = normalizeMarketplaceRole(user.role);
  if (allowedRoles && !allowedRoles.includes(role)) {
    if (role === 'admin') {
      return <Navigate to={dashboardPathForRole(role)} replace />;
    }
    return <Navigate to="/unauthorized" replace />;
  }

  // If authorized, render the requested child route (the specific Dashboard)
  return children || <Outlet />;
}