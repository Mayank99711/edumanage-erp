import { Navigate, useParams } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { Learning } from "../components/CourseLearning";
import '../styles/learning.css';

export function LearningWorkspace(){const {instituteId,courseId}=useParams();const {memberships}=useAuth();const membership=memberships.find(m=>m.instituteId===instituteId&&m.status==='ACTIVE'&&['INSTITUTE_ADMIN','EMPLOYEE','TEACHER','STUDENT'].includes(m.role));if(!membership)return <Navigate to="/workspaces" replace/>;return <Learning key={`${instituteId}:${courseId||''}`} membership={membership} courseId={courseId}/>}
