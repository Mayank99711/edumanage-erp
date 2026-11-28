import { useParams, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { AdminWorkspace } from "../components/AdminWorkspace";
import "../styles/employee-actions.css";

export function InstituteAdminDashboard() {
  const { instituteId } = useParams();
  const { memberships } = useAuth();
  const [routeParams] = useSearchParams();

  const membership = memberships.find(
    m => m.instituteId === instituteId &&
      m.role === "INSTITUTE_ADMIN" &&
      m.status === "ACTIVE"
  );

  if (!membership) return <Navigate to="/account" replace />;

  return <AdminWorkspace key={`${instituteId}:${routeParams.get("view")||"overview"}`}
    instituteId={instituteId} membership={membership} />;
}
