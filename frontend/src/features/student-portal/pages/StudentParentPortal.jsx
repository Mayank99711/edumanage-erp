import { Navigate, useParams } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { Portal } from "../components/StudentParentWorkspace";

export function StudentParentPortal(){const {instituteId}=useParams();const {memberships}=useAuth();const membership=memberships.find(m=>m.instituteId===instituteId&&['STUDENT','PARENT'].includes(m.role)&&m.status==='ACTIVE');return membership?<Portal key={`${instituteId}:${membership.role}`} membership={membership}/>:<Navigate to="/workspaces" replace/>;}
