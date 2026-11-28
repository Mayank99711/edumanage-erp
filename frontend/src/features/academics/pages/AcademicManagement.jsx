import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { AcademicWorkspace } from "../components/AcademicWorkspace";

export function AcademicManagement() {
  const { instituteId } = useParams();
  const { memberships } = useAuth();
  const [routeParams] = useSearchParams();

  const membership = memberships.find(m =>
    m.instituteId === instituteId &&
    m.role === "INSTITUTE_ADMIN" &&
    m.status === "ACTIVE"
  );

  if (!membership) return <Navigate to="/account" replace />;

  return <AcademicWorkspace key={`${instituteId}:${routeParams.get("tab")||"academic-sessions"}`}
    instituteId={instituteId} membership={membership} />;
}
