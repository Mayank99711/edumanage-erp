import { useEffect, useState } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../../../api/client";
import { useAuth } from "../../../app/providers/AuthContext";
import { InstituteShell, operationGroups } from "../../../layouts/InstituteShell";
import { LibraryCatalogue } from "../../library/components/LibraryCatalogue";
import { FacilityCatalogue } from "../../facilities/components/FacilityCatalogue";
import { msg } from "../model/operation-config.js";
import { Reports } from "../../reports/components/OperationReports";
import { Register } from "../components/OperationRegister";
import '../styles/operations.css';

export function OperationsManagement(){
 const {instituteId}=useParams(),{memberships}=useAuth(),membership=memberships.find(x=>x.instituteId===instituteId&&x.role==='INSTITUTE_ADMIN'&&x.status==='ACTIVE');
 const base=`/institutes/${instituteId}/operations`;
 const [params]=useSearchParams(),[context,setContext]=useState(null),[error,setError]=useState('');
 const requested=params.get('module')||'titles';
 const group=operationGroups.find(g=>g.items.some(([key])=>key===requested));
 const kind=group?requested:'titles';
 const selectedGroup=group||operationGroups[0];
 useEffect(()=>{if(!membership)return;let live=true;setContext(null);setError('');api.get(`${base}/context`).then(r=>{if(live)setContext(r.data)}).catch(e=>{if(live)setError(msg(e))});return()=>{live=false}},[base,membership?.id]);
 if(!membership)return <Navigate to="/workspaces" replace/>;
 const serviceKey={titles:"library",loans:"library",leave:"leave",salary:"payroll",payroll:"payroll",expenses:"expenses",notices:"communication",routes:"transport",transport:"transport",rooms:"hostel",hostel:"hostel",certificates:"certificates"}[kind];
 const restricted=context?.moduleAccessMode==="SUBSCRIPTION"&&serviceKey&&!context.newRecordModules?.includes(serviceKey);
 const allowed=!selectedGroup.collegeOnly||context?.academicKind==='COLLEGE';
 return <InstituteShell instituteId={instituteId} membership={membership} active={`operations:${kind}`} operationsContext={context}><section className="ops-root ops-dedicated">
 <div className="ops-breadcrumb"><span>Institution services</span><span aria-hidden="true">/</span><strong>{selectedGroup.label}</strong></div>
 {error&&<p role="alert" className="ops-error">{error}</p>}
 {restricted&&<p role="status" className="ops-error">Your subscription does not include new records for this service. Existing records and outstanding workflows remain accessible. Contact the platform administrator.</p>}
 {!allowed?<section className="ops-panel"><p role="status">{!context&&!error?'Checking institution type…':'This academic module is available only to configured college institutions.'}</p></section>:kind==='reports'?<Reports base={base}/>:kind==='titles'?<LibraryCatalogue key={instituteId} instituteId={instituteId} base={base} createDisabled={!!restricted||!context}/>:['routes','rooms'].includes(kind)?<FacilityCatalogue key={`${instituteId}:${kind}`} kind={kind} base={base} createDisabled={!!restricted||!context}/>:<Register key={`${instituteId}:${kind}`} kind={kind} base={base} instituteName={context?.instituteName} createDisabled={!!restricted||!context}/>}
 </section></InstituteShell>
}

export { PersonalOperations } from "../components/PersonalOperations";
