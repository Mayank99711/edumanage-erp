import "../styles/hierarchy.css";
import { useMemo, useState } from "react";

export function HierarchyTree({nodes,selected,onSelect}){
 const [expanded,setExpanded]=useState({});const index=useMemo(()=>{const ids=new Set(nodes.map(n=>n.id)),children=new Map();for(const n of nodes){const parent=ids.has(n.parentId)?n.parentId:null;if(!children.has(parent))children.set(parent,[]);children.get(parent).push(n);}return children;},[nodes]);
 function group(parent,depth=0){if(depth>8)return null;return (index.get(parent)||[]).map(n=>{const children=index.get(n.id)||[],open=expanded[n.id]??depth<1;return <li key={n.id}><div className={'hier-tree-row'+(selected===n.id?' selected':'')}><button type="button" className="hier-expand" aria-label={open?'Collapse':'Expand'} aria-expanded={children.length?open:undefined} disabled={!children.length} onClick={()=>setExpanded(v=>({...v,[n.id]:!open}))}>{children.length?(open?'−':'+'):'·'}</button>{onSelect?<button type="button" className="hier-node-select" onClick={()=>onSelect(n)}><span>{n.name}</span><small>{n.kind}{n.active===false?' · Archived':''}</small></button>:<span className="hier-node-select"><span>{n.name}</span><small>{n.kind}</small></span>}</div>{children.length>0&&open&&<ul>{group(n.id,depth+1)}</ul>}</li>});}
 return <ul className="hier-tree">{group(null)}</ul>;
}
