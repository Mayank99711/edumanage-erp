import {useEffect,useState} from 'react';
import {BookOpen,GraduationCap,History,Users} from 'lucide-react';
import {api} from '../../../api/client';
import {AcademicSummary} from '../../assessments/components/AcademicSummary';
import {CompletionRecords} from '../../assessments/pages/CompletionRecords';
import {enrollmentDetails,selectedStudentId,historyParams} from '../model/history-model.js';

function EnrollmentCard({row,base,instituteId,completed}){
 const [expanded,setExpanded]=useState(false);
 const d=enrollmentDetails(row);
 return <article className="ep-card ep-history-card">
  <div className="ep-card-head"><span className="ep-image"><GraduationCap size={22}/></span><div><small>{d.type} · {row.student?.fullName}</small><h3>{d.program}</h3></div><span className={`ep-status ${completed?'ep-history-completed':''}`}>{completed?'Completed':'Active'}</span></div>
  {row.legacyProgram&&<p className="ep-muted" role="status">Existing enrollment from a different academic workflow. The institution should review its placement. Recorded fees and academic history remain unchanged.</p>}
  <dl className="ep-details"><div><dt>Academic session</dt><dd>{d.session}</dd></div><div><dt>{d.groupLabel}</dt><dd>{d.group}</dd></div><div><dt>Enrolled on</dt><dd>{d.enrolledOn}</dd></div><div><dt>Student code</dt><dd>{row.studentCode}</dd></div></dl>
  <button type="button" className="ep-secondary" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}><BookOpen size={16}/>{expanded?'Hide academic records':'View published academic records'}</button>
  {expanded&&<div className="ep-history-records"><AcademicSummary endpoint={`${base}/${completed?'history':'enrollments'}/${row.id}/academic-summary`}/><CompletionRecords endpoint={`/institutes/${instituteId}/academic-completion/${row.id}`}/></div>}
 </article>;
}
function EnrollmentSection({base,instituteId,studentId,revision,completed}){
 const [page,setPage]=useState(1),[rows,setRows]=useState([]),[meta,setMeta]=useState({}),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{let live=true;const controller=new AbortController();setLoading(true);setError('');api.get(`${base}/${completed?'history':'enrollments'}`,{params:historyParams(page,studentId),signal:controller.signal}).then(({data})=>{if(live){setRows(data.items||[]);setMeta(data.meta||{});}}).catch(e=>{if(live){setRows([]);setMeta({});setError(e.response?.data?.error?.message||'Unable to load enrollments.');}}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;controller.abort();};},[base,completed,page,studentId,revision,retry]);
 const Icon=completed?History:GraduationCap;
 return <section className="ep-history-section"><div className="ep-section-title"><h2><Icon size={19} aria-hidden="true"/> {completed?'Previous academic records':'Current enrollments'}</h2>{!loading&&!error&&<small>{meta.total??0} {completed?'completed':'active'}</small>}</div>
 {loading?<p role="status" className="ep-card ep-empty">Loading {completed?'previous':'current'} enrollments…</p>:error?<div className="ep-error" role="alert">{error} <button type="button" className="ep-secondary" onClick={()=>setRetry(v=>v+1)}>Retry</button></div>:rows.length?<div className="ep-history-grid">{rows.map(r=><EnrollmentCard key={r.id} row={r} base={base} instituteId={instituteId} completed={completed}/>)}</div>:<div className="ep-card ep-empty ep-history-empty"><Icon size={28} aria-hidden="true"/><h3>{completed?'No previous enrollments yet':'No active enrollments'}</h3><p>{completed?'Completed classes, semesters and courses will appear here when available.':'Contact your institution if an active enrollment is missing.'}</p></div>}
 {!loading&&!error&&(meta.totalPages>1||page>1)&&<div className="ep-pager"><button className="ep-secondary" disabled={page<=1} onClick={()=>setPage(v=>v-1)}>Previous</button><span>Page {page} of {Math.max(1,meta.totalPages||1)}</span><button className="ep-secondary" disabled={page>=meta.totalPages} onClick={()=>setPage(v=>v+1)}>Next</button></div>}</section>;
}
export function AcademicHistory({base,instituteId,revision,isParent=false}){
 const [students,setStudents]=useState([]),[selection,setSelection]=useState(''),[loading,setLoading]=useState(isParent),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{if(!isParent)return;let live=true;const controller=new AbortController();setLoading(true);setError('');api.get(`${base}/academic-students`,{signal:controller.signal}).then(({data})=>{if(live)setStudents(data.items||[]);}).catch(e=>{if(live){setStudents([]);setError(e.response?.data?.error?.message||'Unable to load linked students.');}}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;controller.abort();};},[base,isParent,revision,retry]);
 const studentId=selectedStudentId(students,selection);
 return <section className="ep-history"><header className="ep-intro"><div><small>ACADEMIC RECORDS</small><h1>Academic history</h1><p>{isParent?'View current and previous enrollments of your authorized linked students.':'View your current and previous enrollments.'} Published records are read-only.</p></div><span className="ep-image"><History size={24}/></span></header>
 {isParent&&<div className="ep-card ep-history-filter"><label htmlFor="academic-child"><Users size={17}/> Student</label><select id="academic-child" value={studentId} disabled={loading||!!error} onChange={e=>setSelection(e.target.value)}><option value="">All linked students</option>{students.map(s=><option key={s.id} value={s.id}>{s.fullName}</option>)}</select>{loading&&<small role="status">Loading linked students…</small>}{error&&<div role="alert" className="ep-error">{error} <button type="button" className="ep-secondary" onClick={()=>setRetry(v=>v+1)}>Retry</button></div>}</div>}
 <EnrollmentSection key={`active:${studentId}`} base={base} instituteId={instituteId} studentId={studentId} revision={revision} completed={false}/>
 <EnrollmentSection key={`history:${studentId}`} base={base} instituteId={instituteId} studentId={studentId} revision={revision} completed/>
 </section>;
}
