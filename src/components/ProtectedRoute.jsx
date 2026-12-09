<<<<<<< HEAD
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children }) {

  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
=======
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** <ProtectedRoute> = must be logged in.  <ProtectedRoute role="admin"> = must be an admin. */
export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="spinner" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />;
  return children;
}
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
