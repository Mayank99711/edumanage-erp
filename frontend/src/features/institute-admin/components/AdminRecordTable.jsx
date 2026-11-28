import { ImageManager } from "../../../components/shared/ImageManager";
import { ShieldCheck, Pencil, Power, Search, Mail } from "lucide-react";

export function AdminRecordTable({ deactivate, displayed, instituteId, openForm, page, saving, search, setAccessDialog, setPage, setSearch, tab, totalPages }) {
  return (
    <section className="edu-ws-table">
              <div className="edu-ws-table-toolbar">
                <label className="edu-ws-search"><Search size={16}/><input aria-label={`Search ${tab}`} value={search}
                  onChange={e => { setSearch(e.target.value); setPage(1); }}
                  placeholder={`Search ${tab}...`}
                  /></label><span className="edu-ws-count">{displayed.length} records on this page</span>
              </div>

              <div className="overflow-x-auto">
                <table>
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      {["Name", "Code", "Details", "Status", "Actions"].map(h =>
                        <th key={h} className="p-4">{h}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {displayed.map(item => (
                      <tr key={item.id} className="border-t">
                        <td className="p-4 font-medium">
                          {item.name || item.membership?.user?.fullName}
                        </td>
                        <td className="p-4">{item.code || item.employeeCode}</td>
                        <td className="p-4">
                          {tab === "branches" ? item.city || "-" :
                            tab === "roles" ? `${item.permissions.length} permissions` :
                            item.designation}
                        </td>
                        <td className="p-4">
                          <span className={"edu-ws-status "+(item.active&&(tab!=="employees"||item.membership.status==="ACTIVE")?"active":"")}>{item.active ? tab === "employees" ? item.membership.status : "Active" : "Inactive"}</span>
                        </td>
                        <td className="p-4">
                          <div className="employee-row-actions">
                            {tab === "employees" && item.active && item.membership?.status === "PENDING" && item.membership?.user?.status === "PENDING" && (
                              <button type="button" className="employee-action employee-action-primary" onClick={()=>setAccessDialog({kind:"invite",item})}><Mail size={15}/> Activate account</button>
                            )}
                            {tab === "employees" && item.active && item.membership?.status === "PENDING" && item.membership?.user?.status === "ACTIVE" && (
                              <button type="button" className="employee-action employee-action-primary" onClick={()=>setAccessDialog({kind:"authorize",item})}><ShieldCheck size={15}/> Authorize access</button>
                            )}
                            {tab === "employees" && <ImageManager instituteId={instituteId} kind="employee" recordId={item.id} label="Photo" disabled={saving}/>}
                            {(tab !== "employees" || item.active) &&
                              <button type="button" className="employee-action" title="Edit record" aria-label="Edit"
                                onClick={() => openForm(item)}>
                                <Pencil size={17} />
                              </button>}
                            {item.active && <button type="button" className="employee-action employee-action-danger" title="Deactivate record" aria-label="Deactivate"
                              onClick={() => deactivate(item)}>
                              <Power size={17} />
                            </button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {!displayed.length &&
                  <div className="p-12 text-center text-slate-500">
                    {search ? "No matching records." : tab === "roles" ? "No roles yet. Add a role and choose its permissions." : tab === "employees" ? "No employees yet. Add an employee to begin." : "No branches yet. Add your first branch."}
                  </div>}
              </div>

              {tab === "branches" && (
                <div className="flex items-center justify-between border-t p-4">
                  <button disabled={page <= 1}
                    onClick={() => setPage(p => p - 1)}>Previous</button>
                  <span>Page {page} of {Math.max(1, totalPages)}</span>
                  <button disabled={page >= totalPages}
                    onClick={() => setPage(p => p + 1)}>Next</button>
                </div>
              )}
            </section>
  );
}
