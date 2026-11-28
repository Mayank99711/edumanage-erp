import { useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { CalendarCheck, CheckCircle, Clock } from "lucide-react";
import { useAuth } from "../../../app/providers/AuthContext";
import { InstituteShell } from "../../../layouts/InstituteShell";
import { CheckinReview, ReviewerAssignments } from "../components/Checkin";
import { AttendanceRoster } from "../components/AttendanceRoster";
import '../styles/attendance.css';

export function AttendanceManagement(){const {instituteId}=useParams();const {memberships}=useAuth();const membership=memberships.find(m=>m.instituteId===instituteId&&m.role==='INSTITUTE_ADMIN'&&m.status==='ACTIVE');return membership?<InstituteShell instituteId={instituteId} membership={membership} active="attendance"><AttendanceWorkspace key={instituteId} instituteId={instituteId}/></InstituteShell>:<Navigate to="/workspaces" replace/>;}

function AttendanceWorkspace({instituteId}){const [view,setView]=useState('requests');return <section className="attendance-ui"><header className="at-heading"><div><small>ACADEMIC OPERATIONS</small><h1>Attendance management</h1><p>Review student check-ins, assign teachers, and manage official attendance records.</p></div></header><div className="at-workflow"><span><Clock size={16}/> Student check-in</span><span><CheckCircle size={16}/> Teacher verification</span><span><CalendarCheck size={16}/> Official register</span></div><div className="at-tabs at-workspace-tabs" role="group" aria-label="Attendance workflow">{[['requests','Check-in requests'],['reviewers','Teacher assignments'],['register','Official register']].map(([id,title])=><button key={id} aria-pressed={view===id} onClick={()=>setView(id)}>{title}</button>)}</div>{view==='requests'?<CheckinReview instituteId={instituteId}/>:view==='reviewers'?<ReviewerAssignments instituteId={instituteId}/>:<AttendanceRoster instituteId={instituteId}/>}</section>;}

export { AttendanceHistory } from "../components/AttendanceHistory";
