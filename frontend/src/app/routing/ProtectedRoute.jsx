import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../providers/AuthContext";

export function ProtectedRoute({ roles }) {
  const { user, loading, error } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Verifying session...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.platformRole)) {
    return <Navigate to="/account" replace />;
  }

  return <Outlet />;
}
