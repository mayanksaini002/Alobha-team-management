import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="screen-center">Loading workspace...</div>;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return children;
}
