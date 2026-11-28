import { Navigate, useParams } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { InstituteShell } from "../../../layouts/InstituteShell";
import { Timetable } from "../components/TimetableWorkspace";
import '../../attendance/styles/attendance.css';
import '../styles/timetable.css';

export function TimetableManagement(){const {instituteId}=useParams(),{memberships}=useAuth();const membership=memberships.find(m=>m.instituteId===instituteId&&m.role==='INSTITUTE_ADMIN'&&m.status==='ACTIVE');return membership?<InstituteShell instituteId={instituteId} membership={membership} active="timetable"><Timetable instituteId={instituteId} admin/></InstituteShell>:<Navigate to="/workspaces" replace/>;}

export { Timetable } from "../components/TimetableWorkspace";
