import {useModuleScroll} from '../app/routing/RouteScroll';
import {NotificationCenter} from '../features/notifications/components/NotificationCenter';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Building2,UserRound,LogOut,Menu,RefreshCw,ArrowLeft} from 'lucide-react';
import {api} from '../api/client';
import {useAuth} from '../app/providers/AuthContext';
import './portal-shell.css';
import {NavigationFilter,matchesNavigation,useEscapeClose} from './NavigationFilter';

export function PortalImage({instituteId,kind,recordId,available,revision=0,admin=false,alt='',className='',fallback}){
  const [image,setImage]=useState(null),[failed,setFailed]=useState(false);
  const path=available&&instituteId&&recordId?`/institutes/${instituteId}/media/${admin?'':'portal/'}${kind}/${recordId}/image`:null;
  const key=path?`${path}:${revision}`:null;
  useEffect(()=>{let live=true,url;const controller=new AbortController();setImage(null);setFailed(false);
    if(path)api.get(path,{responseType:'blob',timeout:130000,signal:controller.signal}).then(({data})=>{if(!live)return;if(!['image/jpeg','image/png'].includes(data.type)){setFailed(true);return;}url=URL.createObjectURL(data);setImage({key,url});}).catch(()=>{if(live)setFailed(true)});
    return()=>{live=false;controller.abort();if(url)URL.revokeObjectURL(url)};
  },[path,key]);
  return <span className={`ep-image ${className}`} title={failed?"Image unavailable. Refresh to retry.":undefined}>{image?.key===key&&image?.url?<img src={image.url} alt={alt} onError={()=>{setImage(null);setFailed(true)}}/>:fallback||<UserRound size={22} aria-hidden="true"/>}</span>;
}
export function PortalShell({membership,roleLabel,institute,photo,revision,nav,active,onTab,onRefresh,children}){
  const {logout}=useAuth();const [menu,setMenu]=useState(false),[error,setError]=useState('');
  const [query,setQuery]=useState('');
  useEscapeClose(menu,()=>setMenu(false));
  useModuleScroll(`${membership.instituteId}:${active}`);
  const filteredNav=nav.filter(item=>matchesNavigation(query,item.label));
  const name=institute?.name||membership.institute?.name||'Institution';
  const logo=<PortalImage instituteId={membership.instituteId} kind="institute" recordId={membership.instituteId} available={institute?.hasImage} revision={revision} alt={`${name} logo`} fallback={<Building2 size={22}/>}/>;
  return <div className="ep-shell"><aside className="ep-side"><div className="ep-brand">{logo}<div><strong>{name}</strong><small>EduManage · {roleLabel}</small></div><button className="ep-menu" aria-label="Toggle navigation" aria-expanded={menu} onClick={()=>setMenu(v=>!v)}><Menu size={21}/></button></div><div className={`ep-nav-area ${menu?'is-open':''}`}><span className="ep-nav-label">WORKSPACE</span><NavigationFilter query={query} onChange={setQuery}/><nav aria-label={`${roleLabel} navigation`}>{filteredNav.map(({id,label,Icon,to})=>to?<Link key={id} to={to} onClick={()=>setMenu(false)}><Icon size={18}/>{label}</Link>:<button key={id} aria-current={active===id?'page':undefined} onClick={()=>{onTab(id);setMenu(false)}}><Icon size={18}/>{label}</button>)}{!filteredNav.length&&<p className="release-nav-empty" role="status">No matching modules.</p>}</nav><div className="ep-side-footer"><Link to="/workspaces?choose=1"><ArrowLeft size={17}/> My workspaces</Link><button onClick={async()=>{try{await logout();window.location.assign('/login')}catch{setError('Unable to sign out. Please retry.')}}}><LogOut size={17}/> Sign out</button></div></div></aside><div className="ep-main"><header className="ep-header"><div><small>{roleLabel}</small><strong>{nav.find(n=>n.id===active)?.label||'Workspace'}</strong></div><div className="ep-header-actions"><NotificationCenter key={membership.instituteId} instituteId={membership.instituteId}/><button className="ep-icon-button" onClick={onRefresh} aria-label="Refresh workspace"><RefreshCw size={17}/></button>{photo}</div></header><main className="ep-content" data-module-scroll>{error&&<p className="ep-error" role="alert">{error}</p>}{children}</main></div></div>;
}
