import { useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { api } from "../../../api/client";
import { EmptyState } from "../../../components/shared/Workspace";
import { actionLabel, columns, createLabels, descriptions, emptyLabels, getActions, hasStatus, msg, specs, statusOf, statusTone } from "../model/operation-config.js";
import { RecordDetails } from "./RecordDetails";
import { Editor } from "./OperationEditor";

export function Register({kind,base,instituteName,createDisabled=false}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[page,setPage]=useState(1),[revision,setRevision]=useState(0),[dialog,setDialog]=useState(null),[success,setSuccess]=useState('');
 useEffect(()=>{let live=true;setData(null);setError('');api.get(`${base}/${kind}`,{params:{page}}).then(r=>{if(live)setData(r.data)}).catch(e=>{if(live)setError(msg(e))});return()=>{live=false}},[kind,base,page,revision]);
 const saved=()=>{setSuccess(dialog?.action?'Record updated successfully.':kind==='titles'?'Book added to the catalogue.':'Record created successfully.');setDialog(null);if(!dialog?.action)setPage(1);setRevision(v=>v+1)};
 const statusColumn=hasStatus(kind),fields=columns[kind];
 return <><div className="erp-page-header ops-register-header"><div><h1>{specs[kind].label}</h1><p>{descriptions[kind]}</p></div><div className="erp-actions"><button type="button" className="erp-secondary" onClick={()=>{setSuccess('');setRevision(v=>v+1)}}><RefreshCw size={16}/> Refresh</button><button type="button" className="erp-primary" disabled={createDisabled} onClick={()=>{setSuccess('');setDialog({})}}><Plus size={17}/> {createLabels[kind]}</button></div></div>
 {success&&<p role="status" className="ops-success">{success}</p>}
 {error?<p role="alert" className="ops-error">{error}</p>:!data?<section className="ops-panel"><p role="status">Loading records…</p></section>:<section className="ops-panel">
 <div className="ops-table-heading"><strong>{specs[kind].label}</strong><span>{data.total} {data.total===1?'record':'records'}</span></div>
 {data.items.length?<div className="ops-table-wrap"><table><thead><tr>{fields.map(c=><th key={c.heading} scope="col">{c.heading}</th>)}{statusColumn&&<th scope="col">Status</th>}<th scope="col">Actions</th></tr></thead><tbody>{data.items.map(r=><tr key={r.id}>{fields.map((c,i)=><td key={c.heading} className={i===0?'ops-cell-primary':'ops-cell'}>{c.read(r)??'—'}</td>)}{statusColumn&&<td><span className="ops-status" data-tone={statusTone(statusOf(kind,r))}>{statusOf(kind,r)}</span></td>}<td><div className="ops-actions"><button className="erp-secondary" onClick={()=>setDialog({record:r,view:true})}>View</button>{getActions(kind,r).map(action=><button key={action} className="erp-secondary" onClick={()=>{setSuccess('');setDialog({record:r,action})}}>{action==='EDIT'?'Edit':action==='DELETE'?'Delete':actionLabel[action]}</button>)}</div></td></tr>)}</tbody></table></div>:<div className="ops-empty"><EmptyState title={kind==='titles'?'No books in the catalogue':emptyLabels[kind]} description={kind==='titles'?'Add your first book to start building the library.':descriptions[kind]}/><button type="button" className="erp-primary" disabled={createDisabled} onClick={()=>{setSuccess('');setDialog({})}}><Plus size={17}/> {createLabels[kind]}</button></div>}
 <footer className="ops-footer"><span>Page {page} of {Math.max(1,Math.ceil(data.total/25))}</span><button className="erp-secondary" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="erp-secondary" disabled={page*25>=data.total} onClick={()=>setPage(p=>p+1)}>Next</button></footer></section>}{dialog&&(dialog.view?<RecordDetails kind={kind} record={dialog.record} instituteName={instituteName} onClose={()=>setDialog(null)}/>:<Editor base={base} kind={kind} {...dialog} onClose={()=>setDialog(null)} onSaved={saved}/>)}</>
}
