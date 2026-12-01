import {useModuleScroll,useSidebarPosition} from '../app/routing/RouteScroll';
import {toggleSidebarGroup,restoreSidebarPosition} from '../app/routing/route-scroll.js';
import {NotificationCenter} from '../features/notifications/components/NotificationCenter';
import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Building2, LayoutDashboard, Users, ShieldCheck, CalendarDays, FolderTree, GraduationCap, BookOpen, Layers, LibraryBig, ClipboardList, LogOut, Menu, X, ChevronRight, ChevronDown, ArrowLeftRight, Wallet, Megaphone, Bus, BedDouble, Award } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../app/providers/AuthContext';
import './institute-workspace.css';
import {NavigationFilter,matchesNavigation,useEscapeClose} from './NavigationFilter';
import {isSpecializedMembership} from '../features/hierarchy/model/membership.js';
import {academicNavigationAllowed,effectiveAcademicMode} from './academic-navigation.js';

const groups = [
  ['Workspace', [['overview','Overview',LayoutDashboard],['branches','Branches',Building2],['website','Website content',BookOpen]]],
  ['Academic setup', [['hierarchy','Academic hierarchy',FolderTree],['academic-sessions','Academic sessions',CalendarDays],['categories','Categories',FolderTree],['classes','Classes',GraduationCap],['sections','Sections',Layers],['subjects','Subjects',BookOpen],['courses','Courses',LibraryBig],['batches','Batches',Users],['learning','Learning content',BookOpen]]],
  ['Operations', [['attendance','Attendance',CalendarDays],['timetable','Timetable',CalendarDays],['fees','Fees & payments',ClipboardList],['examinations','Examinations',ClipboardList],['assignments','Assignments',BookOpen]]],
  ['People & access', [['admissions','Admissions & students',ClipboardList],['employees','Teachers & staff',Users],['roles','Roles & permissions',ShieldCheck]]]
];
// All operation links use the existing protected route and the same server APIs.
export const operationGroups = [
  {id:'library',label:'Library management',icon:LibraryBig,items:[['titles','Book catalogue'],['loans','Issue & return']]},
  {id:'hr',label:'HR & payroll',icon:Users,items:[['leave','Leave requests'],['salary','Salary plans'],['payroll','Payroll']]},
  {id:'finance',label:'Finance & accounting',icon:Wallet,items:[['expenses','Expenses'],['reports','Financial reports']]},
  {id:'communication',label:'Communication',icon:Megaphone,items:[['notices','Notices & announcements']]},
  {id:'transport',label:'Transport management',icon:Bus,items:[['routes','Routes & vehicles'],['transport','Student allocations']]},
  {id:'hostel',label:'Hostel management',icon:BedDouble,items:[['rooms','Rooms'],['hostel','Bed allocations']]},
  {id:'credentials',label:'Certificates',icon:Award,items:[['certificates','Certificate register']]},
  {id:'college',label:'College academics',icon:GraduationCap,collegeOnly:true,items:[['departments','Departments'],['degrees','Degrees'],['semesters','Semesters'],['semester-subjects','Semester curriculum']]}
];
export function InstituteShell({ instituteId, membership, active, onNavigate, busy=false, operationsContext, children }) {
  const { logout, memberships } = useAuth();
  const [mobile, setMobile] = useState(false);
  const [query,setQuery]=useState('');
  useEscapeClose(mobile,()=>setMobile(false));
  const [signoutError,setSignoutError] = useState('');
  const root = `/institute-admin/${instituteId}`;
  const [loadedContext,setLoadedContext]=useState(null);
  const [openGroups,setOpenGroups]=useState(()=>operationGroups.filter(g=>g.items.some(([key])=>active===`operations:${key}`)).map(g=>g.id));
  const navRef = useRef(null), pendingSidebarPosition=useRef(null);
  const kind=active?.startsWith('operations:')?active.slice(11):null;
  const context=operationsContext===undefined?loadedContext:operationsContext;
  const visibleGroups=operationGroups.filter(g=>!g.collegeOnly||context?.academicKind==='COLLEGE');
  const specialized=isSpecializedMembership(membership);
  const visibleAcademic=(key)=>key==='hierarchy'?specialized: specialized&&['classes','sections','subjects','courses','batches','learning','attendance','timetable','fees','examinations','assignments','admissions'].includes(key)?false:academicNavigationAllowed(context,key);
  const searchedGroups=visibleGroups.map(g=>({...g,items:g.items.filter(([,label])=>matchesNavigation(query,g.label,label))})).filter(g=>g.items.length);
  const searchedPrimary=groups.map(([title,items])=>[title,items.filter(([key,label])=>visibleAcademic(key)&&matchesNavigation(query,title,label))]).filter(([,items])=>items.length);
  const activeGroup=visibleGroups.find(g=>g.items.some(([key])=>key===kind))?.id;
  useEffect(()=>{
    if(operationsContext!==undefined||!instituteId||!membership)return;
    let live=true;setLoadedContext(null);
    api.get(`/institutes/${instituteId}/operations/context`).then(r=>{if(live)setLoadedContext(r.data)}).catch(()=>{if(live)setLoadedContext(null)});
    return()=>{live=false};
  },[instituteId,membership?.id,operationsContext]);
  useEffect(()=>{if(activeGroup)setOpenGroups(groups=>groups.includes(activeGroup)?groups:[...groups,activeGroup]);},[activeGroup]);
  useLayoutEffect(()=>{if(pendingSidebarPosition.current!==null){restoreSidebarPosition(navRef.current,pendingSidebarPosition.current);pendingSidebarPosition.current=null;}},[openGroups,query]);
  function toggleGroup(id){pendingSidebarPosition.current=navRef.current?.scrollTop??null;if(query.trim()){setQuery('');setOpenGroups(groups=>groups.includes(id)?groups:[...groups,id]);}else setOpenGroups(groups=>toggleSidebarGroup(groups,id));}
  useModuleScroll(`${instituteId}:${active}`);
  useSidebarPosition(navRef,`institute:${instituteId}`,active);
  function operationNav(){return <div className="edu-ws-nav-group edu-ws-service-nav"><h2>Institution services</h2>{searchedGroups.map(({id,label,icon:Icon,items})=>{
    const expanded=!!query.trim()||openGroups.includes(id);
    return <div key={id} className="edu-ws-service-group"><button type="button" className="edu-ws-service-toggle" aria-expanded={expanded} aria-controls={`edu-service-${id}`} data-active={activeGroup===id} disabled={busy} onClick={()=>toggleGroup(id)}><Icon size={17}/><span>{label}</span>{expanded?<ChevronDown size={15}/>:<ChevronRight size={15}/>}</button><div id={`edu-service-${id}`} className="edu-ws-service-items" hidden={!expanded}>{items.map(([key,text])=><Link key={key} to={`${root}/operations?module=${key}`} aria-current={kind===key?'page':undefined} aria-disabled={busy||undefined} onClick={e=>{if(busy){e.preventDefault();return;}setMobile(false)}}>{text}</Link>)}</div></div>;
  })}</div>;}
  function href(key) {
    if (key==='hierarchy') return `/hierarchy/${instituteId}`;
    if (key==='learning') return `/learning/${instituteId}`;
    if (['attendance','timetable','fees','examinations','assignments','operations'].includes(key)) return `${root}/${key}`;
    if (key==='admissions'||key==='website') return `${root}/${key}`;
    if (['overview','branches','employees','roles'].includes(key)) return `${root}?view=${key}`;
    return `${root}/academics?tab=${key}`;
  }
  return <div className="edu-ws-shell">
    {mobile&&<button type="button" className="edu-ws-overlay" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
    <aside className={'edu-ws-sidebar'+(mobile?' edu-ws-open':'')} aria-label="Institute navigation">
      <Link to={root} className="edu-ws-brand" onClick={()=>setMobile(false)}><span className="edu-ws-brand-icon"><Building2 size={22}/></span><span>EduManage<small>INSTITUTE WORKSPACE</small></span></Link>
      <NavigationFilter query={query} onChange={setQuery}/><nav aria-label="Workspace modules" className="edu-ws-nav" ref={navRef}>{searchedPrimary.map(([title,items])=><div key={title} className="edu-ws-nav-group"><h2>{title}</h2>{items.filter(([key])=>visibleAcademic(key)).map(([key,label,Icon])=><Link key={key} to={href(key)} aria-current={active===key?'page':undefined} aria-disabled={busy||undefined} onClick={e=>{if(busy){e.preventDefault();return;} if(onNavigate?.(key)){e.preventDefault();}setMobile(false);}}><Icon size={17}/><span>{label}</span></Link>)}</div>)}{searchedGroups.length>0&&operationNav()}{!searchedPrimary.length&&!searchedGroups.length&&<p className="release-nav-empty" role="status">No matching modules.</p>}</nav>
      <div className="edu-ws-sidebar-foot"><span className="edu-ws-avatar">{membership?.institute?.name?.slice(0,2).toUpperCase()||'IN'}</span><div className="edu-ws-institute-name"><strong>{membership?.institute?.name}</strong><small>Institute administrator</small></div></div>
      {memberships.filter(m=>m.role==='INSTITUTE_ADMIN'&&m.status==='ACTIVE').length>1&&<Link className="edu-ws-signout" to="/workspaces"><ArrowLeftRight size={16}/> Switch workspace</Link>}
      <button className="edu-ws-signout" disabled={busy} onClick={async()=>{try{await logout();window.location.assign('/login')}catch{setSignoutError('Sign out failed. Please retry.')}}}><LogOut size={16}/> Sign out</button>{signoutError&&<p role="alert" className="edu-ws-signout-error">{signoutError}</p>}
    </aside>
    <div className="edu-ws-content"><header className="edu-ws-top"><button className="edu-ws-mobile-toggle" aria-label="Toggle navigation" aria-expanded={mobile} onClick={()=>setMobile(v=>!v)}>{mobile?<X size={21}/>:<Menu size={21}/>}</button><span>Workspace</span><ChevronRight size={14}/><strong>{membership?.institute?.name}</strong><span className="release-current-module">{[...groups.flatMap(([,items])=>items),...visibleGroups.flatMap(g=>g.items.map(([key,label])=>[`operations:${key}`,label]))].find(([key])=>key===active)?.[1]||'Workspace'}</span><span className="edu-ws-top-role">Institute Admin</span><NotificationCenter key={instituteId} instituteId={instituteId}/></header><main className="edu-ws-main" data-module-scroll>{children}</main></div>
  </div>;
}
export function SetupOverview({ instituteId, metrics, onNavigate }) {
  const [context,setContext]=useState(null);
  useEffect(()=>{let live=true;setContext(null);api.get(`/institutes/${instituteId}/operations/context`).then(r=>{if(live)setContext(r.data)}).catch(()=>{});return()=>{live=false}},[instituteId]);
  const mode=effectiveAcademicMode(context);
  const {memberships}=useAuth();
  const specialized=isSpecializedMembership(memberships.find(m=>m.instituteId===instituteId));
  const root=`/institute-admin/${instituteId}`;
  const sections=[
    {title:'01 · Academic foundation',description:'Start here to define the academic year and organize learning.',items:[['academic-sessions','Academic sessions','Define the start and end of your academic year.',CalendarDays],['categories','Categories','Organize relevant academic and operational records.',FolderTree],['subjects','Subjects',mode==='SCHOOL'?'Create subjects for your classes.':mode==='COACHING'?'Create subjects for your courses.':'Manage curriculum subjects.',BookOpen]]},
    {title:'02 · Choose your academic workflow',description:'Use classes and sections for school teaching, or courses and batches for program-based teaching.',items:[['classes','Classes & sections','Create classes in a session, then configure sections.',GraduationCap],['courses','Courses & batches','Create a course, then schedule batches.',LibraryBig],['learning','Learning content','Build curriculum and add videos, PDFs and notes.',BookOpen]]},
    {title:'03 · People & enrollment',description:'Configure staff access before enrolling students.',items:[['employees','Teachers & staff','Create employee accounts and assign responsibilities.',Users],['roles','Roles & permissions','Define the actions each employee can perform.',ShieldCheck],['admissions','Admissions','Review applications and allocate students.',ClipboardList]]}
  ];
  if(mode==='COLLEGE'){sections[1]={title:'02 · College academic workflow',description:'Configure departments, degrees, semesters and curriculum.',items:[['operations:departments','Departments','Organize academic departments.',GraduationCap],['operations:degrees','Degrees','Define degree programmes.',LibraryBig],['operations:semesters','Semesters','Schedule programme semesters.',CalendarDays],['operations:semester-subjects','Semester curriculum','Assign subjects and credits.',BookOpen]]};}else if(mode==='SCHOOL'){sections[1]={...sections[1],title:'02 · School academic workflow',description:'Organize classes, sections and their curriculum.',items:sections[1].items.filter(([key])=>key==='classes')};}else if(mode==='COACHING'){sections[1]={...sections[1],title:'02 · Coaching academic workflow',description:'Configure courses, batches and learning content.',items:sections[1].items.filter(([key])=>key!=='classes')};}else if(mode!=='HYBRID')sections[1]={title:'02 · Academic configuration',description:'Confirm institution type and academic mode with your platform administrator.',items:[]};
  if(specialized){sections.splice(0,sections.length,{title:'Academic hierarchy',description:'Manage your institution-specific hierarchy, instructors, admissions and learning activities.',items:[['hierarchy','Academic workspace','Open the specialized academic workspace.',FolderTree]]}, {title:'People & access',description:'Manage employee identities and permissions.',items:[['employees','Teachers & staff','Create employee accounts.',Users],['roles','Roles & permissions','Manage authorized responsibilities.',ShieldCheck]]});}
  return <div className="edu-ws-overview">
    <section className="edu-ws-metrics" aria-label="Institution metrics">{[['branches','Active branches',Building2],['employees','Active employees',Users],['roles','Active roles',ShieldCheck]].map(([key,label,Icon])=><button key={key} className="edu-ws-metric" onClick={()=>onNavigate(key)}><span className="edu-ws-metric-icon"><Icon size={20}/></span><span className="edu-ws-metric-label">{label}</span><strong>{metrics[key]??'—'}</strong><span className="edu-ws-metric-link">Manage <ChevronRight size={14}/></span></button>)}</section>
    <section className="edu-ws-setup"><div className="edu-ws-section-head"><div><h2>Set up your institution</h2><p>Follow the workflows below in order. Each action opens the relevant management page.</p></div><span className="edu-ws-tag">Setup guide</span></div>{sections.map(section=><div className="edu-ws-setup-group" key={section.title}><h3>{section.title}</h3><p>{section.description}</p><div className="edu-ws-setup-grid">{section.items.map(([key,title,description,Icon])=><Link key={key} to={key==='hierarchy'?`/hierarchy/${instituteId}`:key.startsWith('operations:')?`${root}/operations?module=${key.slice(11)}`:key==='learning'?`/learning/${instituteId}`:key==='admissions'?`${root}/admissions`:['employees','roles'].includes(key)?`${root}?view=${key}`:`${root}/academics?tab=${key}`} onClick={e=>{if(['employees','roles'].includes(key)){e.preventDefault();onNavigate(key)}}} className="edu-ws-task"><span className="edu-ws-task-icon"><Icon size={19}/></span><span><strong>{title}</strong><small>{description}</small></span><ChevronRight size={15}/></Link>)}</div></div>)}</section>
  </div>;
}
