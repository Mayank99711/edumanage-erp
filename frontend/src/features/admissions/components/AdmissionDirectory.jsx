import { Link } from "react-router-dom";
import { ClipboardList, Search, ChevronLeft, ChevronRight, RefreshCw, AlertCircle, Loader2 } from "lucide-react";
import { inputClass, readable, secondaryClass } from "../model/admission-display.js";
import { Status } from "./AdmissionFields";

export function AdmissionDirectory({ changeTab, currentLabel, error, items, loading, membership, meta, metrics, navigation, notice, openDetail, page, saving, search, setManual, setPage, setParentDetail, setRevision, setSearch, setStatus, status, tab }) {
  return (
    <div className="edu-ws-admissions">
        <nav className="edu-ws-subnav" aria-label="Admissions navigation">
          {navigation.map(({id,label,icon:Icon})=><button type="button" key={id} aria-current={tab===id?'page':undefined} disabled={saving} onClick={()=>changeTab(id)}><Icon size={17}/>{label}</button>)}
        </nav>
        <div className="edu-ws-page-head">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              Academic operations
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              {currentLabel}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              {tab === "admissions" ? "Receive online applications or enter walk-in admissions." : tab === "students" ? "Manage enrolled students, academic placement and account access." : "Manage parent accounts and linked students."}
            </p>
          </div>

          <div className="edu-ws-page-actions"><button className="edu-ws-secondary" onClick={() => setRevision(v => v + 1)}><RefreshCw size={16}/> Refresh</button>{tab==="admissions"&&<button className="edu-ws-primary" onClick={()=>setManual(true)}>+ New admission</button>}{tab==="students"&&<button className="edu-ws-primary" onClick={()=>changeTab("admissions")}>Manage admissions</button>}{tab==="parents"&&<button className="edu-ws-primary" onClick={()=>changeTab("students")}>Link a guardian</button>}</div>
        </div>

        {notice&&<p role="status" className="edu-admission-success">{notice}</p>}
        {tab === "admissions" && (
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {["Total applications", "Pending review",
              "Under review", "Approved"].map((label, index) => (
              <div key={label}
                className="edu-admission-metric">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">{label}</span>
                  <ClipboardList size={18} className="text-blue-600" />
                </div>
                <div className="edu-admission-number">
                  {metrics?.[index] ?? "-"}
                </div>
              </div>
            ))}
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="edu-admission-toolbar">
            <h2 className="font-semibold">All {currentLabel}</h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="edu-admission-search">
                <Search size={16}
                  className="absolute left-3 top-3 text-slate-400" />
                <input
                  aria-label="Search records"
                  className={`${inputClass} pl-9`}
                  placeholder="Search records..."
                  value={search}
                  onChange={e => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              {tab !== "parents" && (
                <select className={inputClass + " !w-auto"}
                  aria-label="Filter by status"
                  value={status}
                  onChange={e => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}>
                  <option value="">All statuses</option>
                  {(tab === "admissions"
                    ? ["PENDING", "UNDER_REVIEW",
                       "ADDITIONAL_INFORMATION_REQUIRED",
                       "APPROVED", "REJECTED", "WITHDRAWN"]
                    : ["ACTIVE", "SUSPENDED",
                       "COMPLETED", "WITHDRAWN"]
                  ).map(value => (
                    <option key={value} value={value}>
                      {readable(value)}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {error && (
            <div role="alert" className="m-4 flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} /> {error}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center gap-2 p-16 text-slate-500">
              <Loader2 className="animate-spin" size={20} />
              Loading records...
            </div>
          ) : !items.length ? (
            <div className="edu-ws-empty edu-admission-empty">
              <span className="edu-ws-empty-icon"><ClipboardList size={24}/></span>
              <h3>{error?"Unable to load records":search||status?"No matching records":tab==="admissions"?"No applications yet":tab==="students"?"No enrolled students yet":"No guardians linked yet"}</h3>
              <p className="mt-2 text-sm text-slate-500">
                {tab === "students" ? "Students appear after an admission is approved and enrollment is created. Check your filters or open Admissions." : tab === "parents" ? "Parents appear after a guardian is created and linked to an enrolled student. Open Students to manage guardian access." : "Create a manual application or receive an online application through your institution website."}
              </p>
              {error?<button className="edu-ws-secondary" onClick={()=>setRevision(v=>v+1)}>Retry</button>:search||status?<button className="edu-ws-secondary" onClick={()=>{setSearch("");setStatus("");setPage(1);}}>Clear filters</button>:<div className="edu-ws-page-actions">{tab==="admissions"?<><button className="edu-ws-primary" onClick={()=>setManual(true)}>Create first application</button>{membership.institute?.slug&&<Link className="edu-ws-secondary" to={`/institute/${membership.institute.slug}/admissions/apply`}>Open online admission</Link>}</>:<button className="edu-ws-primary" onClick={()=>changeTab(tab==="students"?"admissions":"students")}>{tab==="students"?"Go to admissions":"Find a student"}</button>}</div>}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    {["Name", "Reference / Email", tab==="parents"?"Linked students":"Academic program",
                      "Status", "Action"].map(label => (
                      <th key={label} className="px-5 py-4 font-semibold">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 font-medium">
                        {item.applicantName ||
                          item.student?.fullName || item.fullName}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {item.applicationNo || item.studentCode ||
                          item.user?.email}
                      </td>
                      <td className="px-5 py-4">
                        {tab==="parents" ? `${item.students?.filter(link=>link.active).length||0} linked` : item.academicClass?.name || item.course?.name || item.collegeSemester?.degree?.name || "-"}
                      </td>
                      <td className="px-5 py-4">
                        <Status value={item.status || item.user?.status} />
                      </td>
                      <td className="px-5 py-4">
                        {tab !== "parents" ? (
                          <button disabled={saving}
                            className="font-semibold text-blue-600 hover:text-blue-800"
                            onClick={() => openDetail(item)}>
                            View details
                          </button>
                        ) : (
                          <button className="font-semibold text-blue-600" onClick={()=>setParentDetail(item)}>View profile</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <footer className="flex items-center justify-between border-t border-slate-100 p-4 text-sm text-slate-500">
            <span>{meta.total ?? 0} records</span>
            <div className="flex items-center gap-2">
              <button className={secondaryClass}
                aria-label="Previous page"
                disabled={page <= 1 || loading}
                onClick={() => setPage(v => v - 1)}>
                <ChevronLeft size={16} />
              </button>
              <span>Page {page} of {Math.max(1, meta.totalPages || 1)}</span>
              <button className={secondaryClass}
                aria-label="Next page"
                disabled={page >= (meta.totalPages || 1) || loading}
                onClick={() => setPage(v => v + 1)}>
                <ChevronRight size={16} />
              </button>
            </div>
          </footer>
        </section>
      </div>
  );
}
