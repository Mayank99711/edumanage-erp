import {useEffect} from 'react';
import {Search, X} from 'lucide-react';
export function matchesNavigation(query,...labels){const term=query.trim().toLowerCase();return !term||labels.some(label=>String(label||'').toLowerCase().includes(term));}
export function useEscapeClose(open,close){useEffect(()=>{if(!open)return;const key=e=>{if(e.key==='Escape'){e.preventDefault();close();}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[open,close]);}
export function NavigationFilter({query,onChange}){return <div className="release-nav-search"><Search size={16} aria-hidden="true"/><input type="search" aria-label="Find a workspace module" placeholder="Find a module" value={query} onChange={e=>onChange(e.target.value)}/>{query&&<button type="button" aria-label="Clear module search" onClick={()=>onChange('')}><X size={14}/></button>}</div>;}
