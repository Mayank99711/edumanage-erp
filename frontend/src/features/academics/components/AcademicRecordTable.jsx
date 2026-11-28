import { ImageManager } from "../../../components/shared/ImageManager";
import { Plus, Search, FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { guidance, singular, typeLabels } from "../model/academic-config.js";

export function AcademicRecordTable({ config, error, instituteId, items, loading, openForm, openMapping, page, pages, refresh, saving, search, setConfirmation, setModalError, setPage, setSearch, setStatus, status, tab, total }) {
  return (
    <section className="edu-ws-table">
          <div className="edu-ws-table-toolbar">
            <label className="edu-ws-search"><Search size={16}/><input aria-label="Search by name or code" value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or code"
              /></label>

            <select aria-label="Filter by status" value={status}
              onChange={e => {
                setStatus(e.target.value);
                setPage(1);
              }}
              >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select><span className="edu-ws-count">{loading ? "Loading…" : `${total} matching records`}</span>
          </div>

          <div className="overflow-x-auto">
            <table >
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  {(tab === "categories" ? ["Category name", "Applicable module", "Level", "Code", "Status", "Actions"] : ["Name", "Code", "Status", "Actions"]).map(h =>
                    <th key={h} className="p-4">{h}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={tab === "categories" ? 6 : 4} className="p-8 text-center">
                    Loading records...
                  </td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan={tab === "categories" ? 6 : 4} className="p-8 text-center">
                    <div className="edu-ws-empty"><span className="edu-ws-empty-icon"><FolderOpen size={23}/></span><h3>{search||status!=="all"?"No matching records":`No ${config.title.toLowerCase()} yet`}</h3><p>{error?"Records could not be loaded. Retry the request.":search||status!=="all"?"Try another search or reset the filters.":guidance[tab]}</p>{error?<button className="edu-ws-secondary" onClick={refresh}>Retry</button>:search||status!=="all"?<button className="edu-ws-secondary" onClick={()=>{setSearch("");setStatus("all");setPage(1);}}>Clear filters</button>:<button className="edu-ws-primary" disabled={saving} onClick={()=>openForm()}><Plus size={16}/> Create {singular[tab]}</button>}</div>
                  </td></tr>
                ) : items.map(record => (
                  <tr key={record.id} className="border-t">
                    <td className="p-4 font-medium">{record.name}</td>
                    {tab === "categories" && <><td>{typeLabels[record.type] || record.type}</td><td><span className="edu-ws-level">{record.parentId ? "Subcategory" : "Category"}</span>{record.parent?.name&&<small className="edu-category-parent">Under {record.parent.name}</small>}</td></>}
                    <td className="edu-ws-code">{record.code}</td>
                    <td className="p-4">
                      <span className={"edu-ws-status "+(record.active&&!record.closed?"active":"")}>{record.closed ? "Closed" : record.active ? "Active" : "Inactive"}</span>
                    </td>
                    <td className="p-4">
                      {record.active && (
                        <div className="edu-ws-row-actions">
                          <button disabled={saving}
                            onClick={() => openForm(record)}
                            className="text-blue-700">Edit</button>
                          {tab === "courses" && <Link to={`/learning/${instituteId}/${record.id}`} className="text-blue-700">Course content</Link>}
                          {tab === "courses" && <ImageManager instituteId={instituteId} kind="course" recordId={record.id} label="Cover image" disabled={saving}/>}
                          {["classes", "courses"].includes(tab) && (
                            <button disabled={saving}
                              onClick={() => openMapping(record)}
                              className="text-blue-700">Subjects</button>
                          )}
                          <button disabled={saving}
                            onClick={() => {setModalError("");setConfirmation(record);}}
                            className="danger">
                            {tab === "academic-sessions"
                              ? "Close" : "Deactivate"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="edu-ws-pager">
            <button disabled={page <= 1 || loading}
              onClick={() => setPage(p => p - 1)}
              className="edu-ws-secondary">
              Previous
            </button>
            <span className="text-sm">Page {page} of {pages}</span>
            <button disabled={page >= pages || loading}
              onClick={() => setPage(p => p + 1)}
              className="edu-ws-secondary">
              Next
            </button>
          </footer>
        </section>
  );
}
