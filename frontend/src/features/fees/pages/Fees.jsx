import { Navigate, useParams } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { InstituteShell } from "../../../layouts/InstituteShell";
import { Fees } from "../components/FeeWorkspace";
import '../../attendance/styles/attendance.css';
import '../../timetable/styles/timetable.css';
import '../styles/fees.css';

export function FeesManagement(){const {instituteId}=useParams(),{memberships}=useAuth();const membership=memberships.find(m=>m.instituteId===instituteId&&m.role==='INSTITUTE_ADMIN'&&m.status==='ACTIVE');return membership?<InstituteShell instituteId={instituteId} membership={membership} active="fees"><Fees instituteId={instituteId} instituteName={membership.institute?.name} admin/></InstituteShell>:<Navigate to="/workspaces" replace/>;}

export { Fees } from "../components/FeeWorkspace";
