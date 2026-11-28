import {useSearchParams} from 'react-router-dom';
// URL persistence supports refresh and browser navigation; never grants permissions.
export function resolveWorkspaceTab(requested,allowed,fallback='overview'){return allowed.includes(requested)?requested:fallback;}
export function useWorkspaceTab(allowed,fallback='overview'){const [params,setParams]=useSearchParams();const tab=resolveWorkspaceTab(params.get('view'),allowed,fallback);return [tab,next=>{if(!allowed.includes(next))return;setParams(old=>{const p=new URLSearchParams(old);if(next===fallback)p.delete('view');else p.set('view',next);return p;});}];}
