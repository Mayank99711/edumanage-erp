import {useModuleScroll} from '../../app/routing/RouteScroll';
import {NotificationCenter} from '../../features/notifications/components/NotificationCenter';
import {useState,useEffect,useRef,useId,useMemo} from 'react';
import {GraduationCap,Menu,X,LogOut,ChevronRight,Search,Plus,RefreshCw,Inbox,LayoutDashboard} from 'lucide-react';
import './workspace.css';
import {NavigationFilter,matchesNavigation,useEscapeClose} from '../../layouts/NavigationFilter';
export function Workspace({title,user,items,active,onChange,onLogout,children,instituteId}){const [open,setOpen]=useState(false);const [query,setQuery]=useState('');useEscapeClose(open,()=>setOpen(false));useModuleScroll(`${instituteId||title}:${active}`);const filteredItems=items.filter(item=>matchesNavigation(query,item.label));return <div className="erp-shell"><button className="erp-mobile-overlay" hidden={!open} onClick={()=>setOpen(false)} aria-label="Close navigation"/><aside className={'erp-sidebar '+(open?'is-open':'')}><div className="erp-brand"><GraduationCap/><div>EduManage<small>EDUCATION WORKSPACE</small></div></div><div className="erp-nav-label">WORKSPACE</div><NavigationFilter query={query} onChange={setQuery}/><nav aria-label="Workspace modules">{filteredItems.map(({id,label,icon:Icon=LayoutDashboard})=><button key={id} aria-current={active===id?'page':undefined} onClick={()=>{onChange(id);setOpen(false)}}><Icon size={18}/><span>{label}</span></button>)}{!filteredItems.length&&<p className="release-nav-empty" role="status">No matching modules.</p>}</nav><div className="erp-sidebar-bottom"><span>{user?.fullName}</span><small>{title}</small><button onClick={onLogout}><LogOut size={17}/> Sign out</button></div></aside><div className="erp-body"><header className="erp-header"><button className="erp-menu" onClick={()=>setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open}>{open?<X/>:<Menu/>}</button><span>{title}</span><ChevronRight size={15}/><strong>{items.find(x=>x.id===active)?.label}</strong>{(instituteId||user?.platformRole==='SUPER_ADMIN')&&<NotificationCenter key={instituteId||'platform'} instituteId={instituteId} platform={!instituteId}/>}<span className="erp-avatar">{user?.fullName?.slice(0,2).toUpperCase()}</span></header><main className="erp-content" data-module-scroll>{children}</main></div></div>}
export function PageHeader({title,description,onCreate,onRefresh}){return <div className="erp-page-header"><div><small>MANAGEMENT CONSOLE</small><h1>{title}</h1><p>{description}</p></div><div className="erp-actions">{onRefresh&&<button className="erp-secondary" onClick={onRefresh}><RefreshCw size={16}/> Refresh</button>}{onCreate&&<button className="erp-primary" onClick={onCreate}><Plus size={17}/> New record</button>}</div></div>}
export function EmptyState({title='No records yet',description='Records will appear here when available.'}){return <div className="erp-empty"><Inbox size={34}/><h3>{title}</h3><p>{description}</p></div>}
export function DataTable({rows,columns,pageSize=25}) {
  const [query,setQuery]=useState('');
  const [page,setPage]=useState(1);
  const filtered=useMemo(()=>{
    const term=query.trim().toLowerCase();
    return term?rows.filter(row=>JSON.stringify(row).toLowerCase().includes(term)):rows;
  },[rows,query]);
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
  const current=Math.min(page,pages);
  const offset=(current-1)*pageSize;
  const visible=filtered.slice(offset,offset+pageSize);
  useEffect(()=>{setPage(p=>Math.min(p,pages));},[pages]);
  return <section className="erp-panel release-table">
    <div className="erp-toolbar"><label><Search size={17} aria-hidden="true"/><input aria-label="Search loaded records" placeholder="Search loaded records..." value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/></label>
      <span role="status" aria-live="polite">{filtered.length} of {rows.length} loaded records</span></div>
    {visible.length?<><div className="erp-table-wrap" role="region" aria-label="Record table" tabIndex={0}><table><thead><tr>{columns.map(c=><th key={c.label} scope="col">{c.label}</th>)}</tr></thead><tbody>{visible.map(r=><tr key={r.id}>{columns.map(c=><td key={c.label}>{c.render(r)}</td>)}</tr>)}</tbody></table></div>
      {pages>1&&<div className="release-table-footer"><span>Showing {offset+1}–{offset+visible.length} of {filtered.length} loaded matches</span><nav aria-label="Loaded record pages"><button type="button" className="erp-secondary" disabled={current===1} onClick={()=>setPage(current-1)}>Previous</button><span>Page {current} of {pages}</span><button type="button" className="erp-secondary" disabled={current===pages} onClick={()=>setPage(current+1)}>Next</button></nav></div>}</>:<EmptyState title={query?'No matching records':undefined} description={query?'Try another search term.':undefined}/>}
  </section>;
}

export function FormDialog({title,onClose,busy=false,children,description="Complete the details below.",className=""}){const ref=useRef(null),id=useId();useEffect(()=>{const dialog=ref.current,previous=document.activeElement;dialog.showModal();const overflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{dialog.close();document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus({preventScroll:true});};},[]);return <dialog ref={ref} className={"erp-dialog "+className} aria-labelledby={id} onCancel={e=>{e.preventDefault();if(!busy)onClose();}}><header className="erp-dialog-header"><div><h2 id={id}>{title}</h2><p>{description}</p></div><button type="button" className="erp-secondary" aria-label="Close form" disabled={busy} onClick={onClose}><X size={18}/></button></header>{children}</dialog>}
