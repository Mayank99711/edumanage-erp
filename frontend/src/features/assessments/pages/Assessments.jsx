import { Navigate, useParams } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { InstituteShell } from "../../../layouts/InstituteShell";
import { Assessments } from "../components/AssessmentWorkspace";
import '../../attendance/styles/attendance.css';
import '../../timetable/styles/timetable.css';
import '../styles/assessments.css';

export function AssessmentManagement({kind}){const {instituteId}=useParams(),{memberships}=useAuth();const m=memberships.find(x=>x.instituteId===instituteId&&x.role==='INSTITUTE_ADMIN'&&x.status==='ACTIVE');return m?<InstituteShell instituteId={instituteId} membership={m} active={kind==='EXAM'?'examinations':'assignments'}><Assessments instituteId={instituteId} kind={kind} role="INSTITUTE_ADMIN"/></InstituteShell>:<Navigate to="/workspaces" replace/>;}

export { Assessments } from "../components/AssessmentWorkspace";
