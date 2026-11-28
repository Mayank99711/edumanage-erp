import { FormDialog } from "../../../components/shared/Workspace";
import { fields } from "../model/admin-config.js";

export function AdminEditorDialog({ branches, change, form, formError, permissionSearch, permissions, roles, save, saving, setForm, setPage, setPermissionSearch, setSearch, setTab, tab, toggle }) {
  return (
    <FormDialog title={`${form.id ? "Edit" : "Create"} ${{employees:"employee",roles:"role",branches:"branch"}[tab]}`} description={{employees:"Enter employment and contact information. Account activation is a separate step.",roles:"Define a role and select only the permissions needed for its responsibilities.",branches:"Add the location and contact information for this branch."}[tab]} busy={saving} onClose={()=>setForm(null)} className="edu-ws-dialog">
          <form onSubmit={save} className="erp-form">
            <div className="edu-ws-form-body">
              {formError && <p role="alert" className="edu-ws-form-error">{formError}</p>}

              <div className="edu-ws-wide edu-ws-form-grid">
                {fields[tab].map(([key, label, type]) => (
                  <label key={key} className={"edu-ws-field "+(["description","address"].includes(key)?"edu-ws-wide":"")}>
                    <span>{label} {(["name","code","fullName","employeeCode","department","designation","joiningDate"].includes(key)||(tab==="employees"&&key==="email"))?<b>*</b>:<small>Optional</small>}</span>
                    <input
                      type={type || (key === "email" ? "email" : key === "phone" ? "tel" : "text")}
                      placeholder={type === "date" ? undefined : ({fullName:"e.g. Ananya Sharma",email:"name@example.com",employeeCode:"e.g. EMP-001",department:"e.g. Academics",designation:"e.g. Mathematics Teacher",phone:"e.g. +91 98765 43210",name:tab==="roles"?"e.g. Academic Coordinator":"e.g. Main Campus",code:tab==="roles"?"e.g. ACADEMIC_COORD":"e.g. MAIN",description:"Describe this role",address:"Street address",city:"e.g. Noida",state:"e.g. Uttar Pradesh",postalCode:"e.g. 201301"})[key]}
                      value={form.values[key] || ""}
                      disabled={saving || (tab === "employees" && !!form.id &&
                        ["fullName", "email", "employeeCode"].includes(key))}
                      required={["name", "code", "fullName", "employeeCode",
                        "department", "designation", "joiningDate"].includes(key) ||
                        (tab === "employees" && key === "email")}
                      onChange={e => change(key, e.target.value)}
                      className="mt-1 w-full rounded-lg border px-3 py-2" />
                  </label>
                ))}
              </div>

              {tab === "employees" && (
                <div className="edu-ws-wide mt-2 space-y-3">
                  <label className="edu-ws-field">
                    <span>Branch <small>Optional</small></span>
                    <select value={form.values.branchId || ""}
                      onChange={e => change("branchId", e.target.value)}
                      className="mt-1 w-full rounded-lg border p-2">
                      <option value="">No branch assigned</option>
                      {branches.map(b => <option key={b.id} value={b.id}>
                        {b.name}
                      </option>)}
                    </select>
                  </label>

                  <h4 className="text-base font-semibold">Assigned roles ({form.values.roleIds.length})</h4>
                  {!roles.length && <div className="edu-empty-inline"><p>No active roles are configured. Create a role before authorizing employee access.</p><button type="button" className="edu-link" onClick={()=>{setForm(null);setTab("roles");setSearch("");setPage(1);}}>Manage roles</button></div>}
                  {roles.map(role => (
                    <label key={role.id} className="flex gap-2 py-1">
                      <input type="checkbox"
                        checked={form.values.roleIds.includes(role.id)}
                        onChange={() => toggle("roleIds", role.id)} />
                      {role.name}
                    </label>
                  ))}
                </div>
              )}

              {tab === "roles" && (
                <div className="edu-ws-wide mt-2 space-y-3">
                  <h4 className="text-base font-semibold">Permissions ({form.values.permissionIds.length} selected)</h4>
                  <input aria-label="Search permissions" placeholder="Search module or action" value={permissionSearch} onChange={e=>setPermissionSearch(e.target.value)} />
                  <div className="edu-permission-matrix">
                    {[...new Set(permissions.map(p=>p.module))].filter(module=>permissions.some(p=>p.module===module && `${p.module} ${p.action}`.toLowerCase().includes(permissionSearch.toLowerCase()))).map(module=>{
                      const group=permissions.filter(p=>p.module===module);
                      return <div className="edu-permission-row" key={module}>
                        <strong>{module.replaceAll("_"," ")}</strong>
                        <div className="edu-permission-actions">{group.map(p=><label key={p.id}><input type="checkbox" checked={form.values.permissionIds.includes(p.id)} onChange={()=>toggle("permissionIds",p.id)}/>{p.action.replaceAll("_"," ")}</label>)}</div>
                      </div>;
                    })}
                  </div>
                  {!permissions.length && <p role="alert">No permissions configured. Contact the platform administrator.</p>}
                </div>
              )}

              {tab !== "employees" && (
                <label className="mt-5 flex gap-2">
                  <input type="checkbox"
                    checked={form.values.active}
                    onChange={e => change("active", e.target.checked)} />
                  Active
                </label>
              )}
            </div>

            <footer className="edu-ws-form-footer"><small>* Required fields</small>
              <button type="button" disabled={saving}
                onClick={() => setForm(null)}
                className="edu-ws-secondary">Cancel</button>
              <button disabled={saving}
                className="edu-ws-primary">
                {saving ? "Saving..." : form.id ? "Save changes" : `Create ${{employees:"employee",roles:"role",branches:"branch"}[tab]}`}
              </button>
            </footer>
          </form>
        </FormDialog>
  );
}
