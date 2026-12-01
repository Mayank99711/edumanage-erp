import { ImageManager } from "../../../components/shared/ImageManager";
import { Plus, Search, FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { guidance, singular, typeLabels } from "../model/academic-config.js";
import { sectionClassLabel, sectionContext, sectionCapacity } from "../model/section-display.js";
import "../styles/sections.css";

function SectionCells({ record }) {
  const context = sectionContext(record);
  const { enrolled, capacity, overCapacity } = sectionCapacity(record);
  return <>
    <td data-label="Class"><strong>{context.className}</strong>{context.classCode && <small className="edu-section-meta">{context.classCode}</small>}</td>
    <td data-label="Academic session">{context.sessionName}{record.academicClass?.session?.closed && <small className="edu-section-meta">Closed session</small>}</td>
    <td data-label="Section" className="edu-section-name">{record.name}</td>
    <td data-label="Code" className="edu-ws-code">{record.code}</td>
    <td data-label="Enrollment / capacity">
      <span className={overCapacity ? "edu-section-over" : ""}>{enrolled ?? "—"} / {capacity ?? "—"}</span>
      <small className="edu-section-meta">{overCapacity ? "Over capacity" : capacity === null ? "No capacity set" : "Active enrollments"}</small>
    </td>
  </>;
}

export function AcademicRecordTable({ sectionFilters, resetFilters, config, error, instituteId, items, loading, openForm, openMapping, page, pages, refresh, restricted, saving, search, setConfirmation, setModalError, setPage, setSearch, setStatus, status, tab, total }) {
  const sections = tab === "sections";
  const hasFilters = Boolean(search || status !== "all" || sectionFilters?.classId || sectionFilters?.sessionId);
  const headings = sections ? ["Class", "Academic session", "Section", "Code", "Enrollment / capacity", "Status", "Actions"]
    : tab === "categories" ? ["Category name", "Applicable module", "Level", "Code", "Status", "Actions"] : ["Name", "Code", "Status", "Actions"];
  return (
    <>
    {sections && <div className="edu-section-summary">
      <div><span>Matching sections</span><strong>{loading || error ? "—" : total}</strong><small>Across the selected filters</small></div>
      <div><span>Active classes</span><strong>{sectionFilters.loading || sectionFilters.error ? "—" : sectionFilters.activeClasses}</strong><small>In open academic sessions{sectionFilters.sessionId ? " · selected session" : ""}</small></div>
    </div>}
    <section className={`edu-ws-table${sections ? " edu-section-table" : ""}`}>
          <div className="edu-ws-table-toolbar">
            <label className="edu-ws-search"><Search size={16}/><input aria-label={sections ? "Search section or class" : "Search by name or code"} value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={sections ? "Search section or class…" : "Search name or code"}
              /></label>

            {sections && <>
              <select aria-label="Filter by academic session" value={sectionFilters.sessionId}
                disabled={sectionFilters.loading || !!sectionFilters.error}
                onChange={e => sectionFilters.onSessionChange(e.target.value)}>
                <option value="">All academic sessions</option>
                {sectionFilters.sessions.map(session => <option key={session.id} value={session.id}>{session.name}{session.closed ? " (Closed)" : !session.active ? " (Inactive)" : ""}</option>)}
              </select>
              <select aria-label="Filter by class" value={sectionFilters.classId}
                disabled={sectionFilters.loading || !!sectionFilters.error}
                onChange={e => sectionFilters.onClassChange(e.target.value)}>
                <option value="">All classes</option>
                {sectionFilters.classes.map(record => <option key={record.id} value={record.id}>{sectionClassLabel(record)}{record.active ? "" : " (Inactive)"}</option>)}
              </select>
            </>}
            <select aria-label="Filter by status" value={status}
              onChange={e => {
                setStatus(e.target.value);
                setPage(1);
              }}
              >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            {sections && hasFilters && <button type="button" className="edu-ws-secondary" onClick={resetFilters}>Clear filters</button>}
            <span className="edu-ws-count" aria-live="polite">{loading ? "Loading…" : `${total} matching ${sections ? "sections" : "records"}`}</span>
          </div>

          {sections && sectionFilters.error && <p className="edu-section-filter-error" role="alert">Class and session filters could not be loaded. <button type="button" className="edu-ws-text-link" onClick={refresh}>Retry</button></p>}
          <div className="overflow-x-auto">
            <table aria-label={sections ? "Class-wise sections" : config.title}>
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  {headings.map(h =>
                    <th key={h} scope="col" className="p-4">{h}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={headings.length} className="p-8 text-center">
                    Loading records...
                  </td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan={headings.length} className="p-8 text-center">
                    <div className="edu-ws-empty"><span className="edu-ws-empty-icon"><FolderOpen size={23}/></span><h3>{hasFilters?"No matching records":`No ${config.title.toLowerCase()} yet`}</h3><p>{error?"Records could not be loaded. Retry the request.":hasFilters?"Try another search or reset the filters.":guidance[tab]}</p>{error?<button className="edu-ws-secondary" onClick={refresh}>Retry</button>:hasFilters?<button className="edu-ws-secondary" onClick={resetFilters}>Clear filters</button>:<button className="edu-ws-primary" disabled={saving} onClick={()=>openForm()}><Plus size={16}/> Create {singular[tab]}</button>}</div>
                  </td></tr>
                ) : items.map(record => (
                  <tr key={record.id} className={`border-t${sections ? " edu-section-row" : ""}`}>
                    {sections ? <SectionCells record={record}/> : <>
                    <td className="p-4 font-medium">{record.name}</td>
                    {tab === "categories" && <><td>{typeLabels[record.type] || record.type}</td><td><span className="edu-ws-level">{record.parentId ? "Subcategory" : "Category"}</span>{record.parent?.name&&<small className="edu-category-parent">Under {record.parent.name}</small>}</td></>}
                    <td className="edu-ws-code">{record.code}</td></>}
                    <td className="p-4" data-label="Status">
                      <span className={"edu-ws-status "+(record.active&&!record.closed?"active":"")}>{record.closed ? "Closed" : record.active ? "Active" : "Inactive"}</span>
                    </td>
                    <td className="p-4" data-label="Actions">
                      {record.active ? (
                        <div className="edu-ws-row-actions">
                          <button disabled={saving}
                            onClick={() => openForm(record)}
                            aria-label={sections ? `Edit ${sectionContext(record).className}, ${record.name}, ${sectionContext(record).sessionName}` : undefined}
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
                            aria-label={sections ? `Deactivate ${sectionContext(record).className}, ${record.name}, ${sectionContext(record).sessionName}` : undefined}
                            className="danger">
                            {tab === "academic-sessions"
                              ? "Close" : "Deactivate"}
                          </button>
                        </div>
                      ) : tab !== "academic-sessions" && !record.closed ? (
                        <div className="edu-ws-row-actions">
                          <button type="button" disabled={saving || restricted}
                            onClick={() => {setModalError("");setConfirmation(record);}}
                            aria-label={sections ? `Activate ${sectionContext(record).className}, ${record.name}, ${sectionContext(record).sessionName}` : `Activate ${record.name}`}
                            className="text-blue-700">Activate</button>
                        </div>
                      ) : <span className="edu-section-meta">No active actions</span>}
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
    </>
  );
}
