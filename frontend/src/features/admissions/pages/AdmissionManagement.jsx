import { Navigate, useParams } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { AdmissionWorkspace } from "../components/AdmissionWorkspace";

export function AdmissionManagement() {
  const { instituteId } = useParams();
  const { memberships } = useAuth();

  const membership = memberships.find(m =>
    m.instituteId === instituteId &&
    m.role === "INSTITUTE_ADMIN" &&
    m.status === "ACTIVE"
  );

  if (!membership) {
    return <Navigate to="/account" replace />;
  }

  return <AdmissionWorkspace key={instituteId} instituteId={instituteId}
    membership={membership} />;
}
