import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children, requiredRoles = [] }) {
  const token = localStorage.getItem('alumni_connect_token');
  const role = localStorage.getItem('alumni_connect_user_role');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRoles.length > 0 && !requiredRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
