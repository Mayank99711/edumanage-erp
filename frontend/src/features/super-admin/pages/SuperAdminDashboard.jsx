import {useWorkspaceTab} from '../../../hooks/useWorkspaceTab';
import {Workspace,PageHeader,DataTable,FormDialog} from '../../../components/shared/Workspace';
import {LayoutDashboard,Layers,FolderTree,Building2,Users,ShieldCheck} from 'lucide-react';
import {useEffect,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {api} from '../../../api/client';
import {useAuth} from '../../../app/providers/AuthContext';
const tabs=['overview','types','categories','institutions','admins','audit'];
const labels={overview:'Overview',types:'Institution types',categories:'Categories',institutions:'Institutions',admins:'Institute admins',audit:'Audit logs'};
function displayValue(value) {
  if (value === null || value === undefined) return "-";
  if (typeof value === "string" || typeof value === "number") return value;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value?.name === "string") return value.name;
  if (typeof value?.fullName === "string") return value.fullName;
  return "-";
}

export function SuperAdminDashboard(){
 const {user,logout}=useAuth(),navigate=useNavigate();const [tab,setTab]=useWorkspaceTab(tabs);const [data,setData]=useState(null),[types,setTypes]=useState([]),[cats,setCats]=useState([]),[institutes,setInstitutes]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[edit,setEdit]=useState(null),[version,setVersion]=useState(0),[typeId,setTypeId]=useState(''),[showForm,setShowForm]=useState(false),[sub,setSub]=useState(false),[categoryView,setCategoryView]=useState('all'),[rootId,setRootId]=useState(''),[childId,setChildId]=useState('');
 useEffect(()=>{let live=true;setData(null);setError('');Promise.all([api.get('/platform/'+tab),api.get('/platform/types'),api.get('/platform/categories'),api.get('/platform/institutions')]).then(([a,b,c,d])=>{if(live){setData(a.data);setTypes(b.data);setCats(c.data);setInstitutes(d.data);}}).catch(e=>{if(live)setError(e.response?.data?.error?.message||'Unable to load data');});return()=>{live=false;};},[tab,version]);
 function openCategory(isSub){setEdit(null);setTypeId('');setError('');setSub(isSub);setShowForm(true);}
 function closeForm(){if(busy)return;setShowForm(false);setEdit(null);setTypeId('');setError('');}
 function change(t){setData(null);setTab(t);setShowForm(false);setEdit(null);setTypeId('');}
 async function submit(e){e.preventDefault();if(busy)return;const form=e.currentTarget,f=Object.fromEntries(new FormData(form));setBusy(true);setError('');try{let body={...f};if(tab==='admins'&&edit)body={fullName:f.fullName,status:f.status};if(tab!=='admins'&&!edit)body.slug=f.name.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').slice(0,100).replace(/^-|-$/g,'')||'record-'+crypto.randomUUID().slice(0,8);if(edit&&tab!=='admins')body.slug=edit.slug;if(tab==='types'||tab==='categories')body.active=f.active==='on';if(tab==='categories'){body.typeId=edit?.typeId||f.typeId;body.parentId=edit?edit.parentId:(sub?f.parentId:null);body.displayOrder=Number(f.displayOrder);}if(tab==='institutions')body.categoryId=childId||rootId||null;await (edit?api.patch('/platform/'+tab+'/'+edit.id,body):api.post('/platform/'+tab,body));form.reset();setShowForm(false);setEdit(null);setTypeId('');setVersion(v=>v+1);}catch(e){setError(e.response?.data?.error?.message||'Save failed');}finally{setBusy(false);}}
 async function publish(row){setBusy(true);try{await api.patch('/platform/institutions/'+row.id+'/publish',{published:!row.published});setVersion(v=>v+1);}catch(e){setError(e.response?.data?.error?.message||'Update failed');}finally{setBusy(false);}}
 const field=(name,label,kind='text')=><label className="block text-sm font-medium">{label}<input className="mt-1 w-full rounded-lg border p-2" name={name} type={kind} defaultValue={edit?.[name]??''} required={name!=='description'||tab==='institutions'} minLength={kind==='password'?12:undefined} autoComplete={kind==='password'?'new-password':undefined}/></label>;
 return <Workspace title="Super Admin" user={user} items={tabs.map((id,i)=>({id,label:labels[id],icon:[LayoutDashboard,Layers,FolderTree,Building2,Users,ShieldCheck][i]}))} active={tab} onChange={change} onLogout={async()=>{try{await logout();navigate('/login')}catch{setError('Logout failed')}}}><div style={{marginBottom:12}}><Link className="erp-secondary" to="/super-admin/subscriptions">Subscriptions</Link></div><PageHeader title={labels[tab]} description="Manage platform records and configuration." onRefresh={()=>setVersion(v=>v+1)} onCreate={['types','institutions','admins'].includes(tab)?()=>{setEdit(null);setTypeId('');setRootId('');setChildId('');setError('');setShowForm(true)}:undefined}/>{tab==='categories'&&<div className="erp-actions erp-category-actions"><button className="erp-primary" onClick={()=>openCategory(false)}>+ Create category</button><button className="erp-secondary" onClick={()=>openCategory(true)}>+ Create subcategory</button><select aria-label="Filter category level" value={categoryView} onChange={e=>setCategoryView(e.target.value)}><option value="all">All categories</option><option value="root">Categories</option><option value="sub">Subcategories</option></select></div>}{error&&!showForm&&<p role="alert" className="text-red-700">{error}</p>}{tab==='overview'&&data&&!Array.isArray(data)&&<div className="erp-kpis">{Object.entries(data).map(([k,v])=><div key={k} className="erp-kpi"><LayoutDashboard size={20}/><p>{k.replace(/([A-Z])/g," $1")}</p><strong className="text-3xl">{displayValue(v)}</strong></div>)}</div>}{showForm&&['types','categories','institutions','admins'].includes(tab)&&<FormDialog title={(edit?'Edit ':'Create ')+(tab==='categories'?(sub?'subcategory':'category'):tab==='institutions'?'institution':labels[tab])} onClose={closeForm} busy={busy}><form key={tab+(edit?.id||'new')} onSubmit={submit} className="erp-form"><div className="erp-form-body">{tab==='admins'?<>
<label className="block text-sm font-medium">
  Full name
  <input
    name="fullName"
    required
    maxLength={200}
    defaultValue={edit?.user?.fullName||''}
    className="mt-1 w-full rounded-lg border p-2"
  />
</label>

{edit?<>
  <label className="block text-sm font-medium">
    Registered email
    <input
      value={edit.user?.email||''}
      readOnly
      className="mt-1 w-full rounded-lg border bg-slate-100 p-2"
    />
  </label>

  <label className="block text-sm font-medium">
    Institution
    <input
      value={institutes.find(i=>i.id===edit.instituteId)?.name||'Unavailable'}
      readOnly
      className="mt-1 w-full rounded-lg border bg-slate-100 p-2"
    />
  </label>

  <label className="block text-sm font-medium">
    Membership status
    <select
      name="status"
      defaultValue={edit.status}
      required
      className="mt-1 w-full rounded-lg border p-2"
    >
      <option value="ACTIVE">Active</option>
      <option value="SUSPENDED">Suspended</option>
    </select>
  </label>

  <p className="text-xs text-slate-500">
    Suspending membership removes access to this institution.
  </p>
</>:<>
  {field('email','Email','email')}
  {field('password','Initial password (12+ characters)','password')}
  <label>Institution
    <select required name="instituteId" className="block w-full border p-2">
      <option value="">Select</option>
      {institutes.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}
    </select>
  </label>
</>}
</>:<>{field('name',tab==='categories'?(sub?'Subcategory name':'Category name'):'Name')}<small className="erp-form-note">URL identifier is generated automatically.</small>{tab!=='types'&&<label>Institution type<select name="typeId" disabled={!!edit} required value={typeId} onChange={e=>{setTypeId(e.target.value);setRootId('');setChildId('')}} className="block w-full border p-2"><option value="">Select</option>{types.filter(t=>t.active||t.id===edit?.typeId).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}{tab==='categories'&&<>{sub&&<label key={typeId}>Select category<select name="parentId" required disabled={!!edit} defaultValue={edit?.parentId||''} className="block w-full border p-2"><option value="">Select category</option>{cats.filter(c=>c.typeId===typeId&&(!c.parentId||c.id===edit?.parentId)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}{field('description','Description')}<label>Display order<input name="displayOrder" type="number" min="0" defaultValue={edit?.displayOrder??0} className="block w-full border p-2"/></label></>}{tab==='institutions'&&<><label>Category<select value={rootId} disabled={!typeId} onChange={e=>{setRootId(e.target.value);setChildId('')}} className="block w-full border p-2"><option value="">Select category (optional)</option>{cats.filter(c=>c.typeId===typeId&&c.active&&!c.parentId).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Subcategory<select value={childId} disabled={!rootId||!cats.some(c=>c.typeId===typeId&&c.active&&c.parentId===rootId)} onChange={e=>setChildId(e.target.value)} className="block w-full border p-2"><option value="">{rootId&&!cats.some(c=>c.typeId===typeId&&c.active&&c.parentId===rootId)?'No subcategories available':'Select subcategory (optional)'}</option>{cats.filter(c=>c.typeId===typeId&&c.active&&c.parentId===rootId).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>{field('location','Location')}{field('description','Description')}</>}{tab!=='institutions'&&<label><input type="checkbox" name="active" defaultChecked={edit?.active??true}/> Active</label>}</>}{error&&<p role="alert" className="erp-dialog-error">{error}</p>}</div><footer className="erp-dialog-footer"><button type="button" className="erp-secondary" disabled={busy} onClick={closeForm}>Cancel</button><button disabled={busy} className="erp-primary">{busy?'Saving...':edit?'Update':tab==='categories'?(sub?'Save subcategory':'Save category'):'Save'}</button></footer></form></FormDialog>}{tab!=='overview'&&Array.isArray(data)&&<DataTable key={tab} rows={tab==='categories'?data.filter(r=>categoryView==='all'||(categoryView==='sub'?!!r.parentId:!r.parentId)):data} columns={[...(tab==='categories'?[{label:'Level',render:r=>r.parentId?'Subcategory':'Category'},{label:'Category',render:r=>r.parentId?(cats.find(c=>c.id===r.parentId)?.name||'Unavailable'):'-'},{label:'Institution type',render:r=>types.find(t=>t.id===r.typeId)?.name||'-'}]:[]),{label:tab==='categories'?'Category / Subcategory Name':'Name / event',render:r=><strong>{displayValue(r.name||r.user?.fullName||r.action)}</strong>},{label:tab==='categories'?'URL Slug':'Details',render:r=>r.slug||r.user?.email||r.createdAt},{label:'Status',render:r=>typeof r.active==='boolean'?<span className={'erp-status '+(r.active?'active':'')}>{r.active?'Active':'Inactive'}</span>:typeof r.published==='boolean'?<span className={'erp-status '+(r.published?'active':'')}>{r.published?'Published':'Draft'}</span>:r.status||'-'},...(tab==='audit'?[]:[{label:'Actions',render:r=>['types','categories','admins'].includes(tab)?<button className="erp-secondary" onClick={()=>{setEdit(r);setSub(!!r.parentId);setTypeId(r.typeId||'');setShowForm(true)}}>Edit</button>:tab==='institutions'?<button className="erp-secondary" disabled={busy} onClick={()=>publish(r)}>{r.published?'Unpublish':'Publish'}</button>:'-'}]) ]}/>}{!data&&!error&&<p>Loading...</p>}</Workspace>;
}
